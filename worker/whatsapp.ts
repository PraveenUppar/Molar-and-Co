import type { Env } from './env'
import { askForStaff, saveIncoming, saveOutgoing } from './db'
import { nextReply } from './reply'

export const whatsappReady = (env: Env) => Boolean(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_ID)

async function post(env: Env, body: object) {
  const base = env.WHATSAPP_BASE_URL || 'https://graph.facebook.com'
  const res = await fetch(`${base}/${env.WHATSAPP_API_VERSION}/${env.WHATSAPP_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.WHATSAPP_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...body }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`WhatsApp refused a message (${res.status}): ${(await res.text()).slice(0, 400)}`)
}

export const sendText = (env: Env, to: string, text: string) => post(env, { to, type: 'text', text: { body: text.slice(0, 4000) } })

/** Outside 24 hours of the patient's last message, WhatsApp only allows templates Meta has approved (docs/setup.md). */
export const sendTemplate = (env: Env, to: string, name: string, values: string[]) =>
  post(env, { to, type: 'template', template: { name, language: { code: 'en' }, components: [{ type: 'body', parameters: values.map((text) => ({ type: 'text', text })) }] } })

/** Meta calls this once, when the webhook address is saved. */
export function verify(env: Env, url: URL) {
  const q = url.searchParams
  const ok = env.WHATSAPP_VERIFY_TOKEN && q.get('hub.mode') === 'subscribe' && q.get('hub.verify_token') === env.WHATSAPP_VERIFY_TOKEN
  return ok ? new Response(q.get('hub.challenge') ?? '') : new Response('Wrong verify token', { status: 403 })
}

async function signedByMeta(env: Env, body: ArrayBuffer, header: string | null) {
  const hex = header?.match(/^sha256=([0-9a-f]{64})$/i)?.[1]
  if (!hex || !env.WHATSAPP_APP_SECRET) return false
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.WHATSAPP_APP_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'])
  return crypto.subtle.verify('HMAC', key, Uint8Array.from(hex.match(/../g)!, (h) => parseInt(h, 16)), body)
}

type Incoming = { id: string; from: string; type: string; text?: { body: string }; button?: { text: string }; interactive?: { button_reply?: { title: string }; list_reply?: { title: string } } }
type Payload = { entry?: { changes?: { value?: { metadata?: { phone_number_id?: string }; contacts?: { wa_id: string; profile?: { name?: string } }[]; messages?: Incoming[] } }[] }[] }

export async function receive(env: Env, ctx: ExecutionContext, req: Request) {
  const body = await req.arrayBuffer()
  if (!(await signedByMeta(env, body, req.headers.get('x-hub-signature-256')))) return new Response('Bad signature', { status: 401 })
  let payload: Payload
  try { payload = JSON.parse(new TextDecoder().decode(body)) } catch { return new Response('Bad request', { status: 400 }) }

  for (const { value } of payload.entry?.flatMap((e) => e.changes ?? []) ?? []) {
    if (value?.metadata?.phone_number_id !== env.WHATSAPP_PHONE_ID) continue
    for (const m of value?.messages ?? []) {
      const text = m.text?.body ?? m.button?.text ?? m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title
      if (!text && ['reaction', 'system', 'unsupported'].includes(m.type)) continue
      const chat = `wa:${m.from}`
      const name = value?.contacts?.find((c) => c.wa_id === m.from)?.profile?.name
      // Saved before we say 200: if this fails, Meta sends the message again.
      const fresh = await saveIncoming(env, { id: m.id, chat, text: (text ?? `[${m.type}]`).slice(0, 2000), name, phone: m.from })
      if (fresh) ctx.waitUntil(answer(env, m, chat, Boolean(text)).catch((e) => failed(env, chat, e)))
    }
  }
  return new Response('ok')
}

async function answer(env: Env, m: Incoming, chat: string, readable: boolean) {
  // Blue ticks and "typing…" while the reply is written. Not worth failing over.
  const seen = post(env, { status: 'read', message_id: m.id, typing_indicator: { type: 'text' } }).catch((e) => console.warn(String(e)))
  if (!readable) {
    await seen
    const text = 'I can only read text messages. I have asked our clinic team to look at this, and they will reply here.'
    await askForStaff(env, chat, `Sent a ${m.type}, which this dashboard cannot show. Please call them or ask what it says.`)
    await saveOutgoing(env, chat, 'assistant', text)
    return sendText(env, m.from, text)
  }
  // People often send one thought in several messages: wait a moment and answer them together.
  await new Promise((r) => setTimeout(r, 1500))
  const text = await nextReply(env, chat, m.id)
  await seen
  if (text) await sendText(env, m.from, text)
}

async function failed(env: Env, chat: string, e: unknown) {
  console.error('A WhatsApp reply failed:', e instanceof Error ? e.message : e)
  await askForStaff(env, chat, 'The assistant could not send a reply. Please answer this patient.')
}
