import type { Appointment, Status } from '../src/content'
import { dentist, treatment } from '../src/content'
import { addDays, prettyDate, prettyTime, today } from '../src/lib/dates'
import { getChat, history, saveOutgoing, type Chat } from './db'
import type { Env } from './env'
import { sendTemplate, sendText, whatsappReady } from './whatsapp'

const HOUR = 3_600_000
const SESSION = 12 * HOUR
const enc = new TextEncoder()

async function sign(env: Env, value: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode('staff-session:' + env.STAFF_PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(value)))].map((b) => b.toString(16).padStart(2, '0')).join('')
}
/** Compares two signatures of equal length without giving away where they differ. */
const same = (a: string, b: string) => a.length === b.length && crypto.subtle.timingSafeEqual(enc.encode(a), enc.encode(b))

const cookie = (value: string, seconds: number) => `staff=${value}; Path=/api/staff; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict`

export async function login(env: Env, password: unknown) {
  if (!env.STAFF_PASSWORD) return Response.json({ error: 'No staff password is set yet. See docs/setup.md.' }, { status: 503 })
  if (!same(await sign(env, String(password)), await sign(env, env.STAFF_PASSWORD))) return Response.json({ error: 'That password is not right.' }, { status: 401 })
  const until = String(Date.now() + SESSION)
  return Response.json({ ok: true }, { headers: { 'set-cookie': cookie(`${until}.${await sign(env, until)}`, SESSION / 1000) } })
}
export const logout = () => Response.json({ ok: true }, { headers: { 'set-cookie': cookie('', 0) } })

export async function signedIn(env: Env, req: Request) {
  const [until, mark] = req.headers.get('cookie')?.match(/(?:^|;\s*)staff=([^;]+)/)?.[1].split('.') ?? []
  return Boolean(env.STAFF_PASSWORD && until && mark && Number(until) > Date.now() && same(mark, await sign(env, until)))
}

/** Everything the dashboard shows, in one request. */
export async function overview(env: Env) {
  const now = today()
  const month = now.slice(0, 7)
  const start = Date.parse(`${month}-01T00:00:00+05:30`)
  const [appointments, chats, enquiries, stats] = await env.DB.batch([
    env.DB.prepare('SELECT * FROM appointments WHERE date >= ? ORDER BY date, time LIMIT 500').bind(addDays(now, -30)),
    env.DB.prepare(`SELECT c.*, (SELECT text FROM messages WHERE chat = c.id ORDER BY at DESC, rowid DESC LIMIT 1) last_text
      FROM chats c ORDER BY needs_staff IS NULL, last_in_at DESC LIMIT 100`),
    env.DB.prepare('SELECT COUNT(*) n FROM chats WHERE created_at >= ?').bind(start),
    env.DB.prepare(`SELECT COUNT(*) requests, COALESCE(SUM(status = 'confirmed'), 0) confirmed, COALESCE(SUM(status = 'cancelled'), 0) cancelled, COALESCE(SUM(source = 'assistant'), 0) byAssistant FROM appointments WHERE created_at >= ?`).bind(start),
  ])
  const rating = await env.DB.prepare('SELECT AVG(rating) average, COUNT(rating) count FROM appointments WHERE date LIKE ?').bind(month + '%').first()
  return Response.json({
    today: now, whatsapp: whatsappReady(env), ai: Boolean(env.ANTHROPIC_API_KEY),
    appointments: appointments.results, chats: chats.results,
    month: { enquiries: (enquiries.results[0] as { n: number }).n, ...(stats.results[0] as object), rating },
  })
}

export async function readChat(env: Env, id: string) {
  const chat = await getChat(env, id)
  return chat ? Response.json({ chat, messages: await history(env, id, 200) }) : Response.json({ error: 'That chat was not found.' }, { status: 404 })
}

const withinDay = (c: Chat | null) => Boolean(c && Date.now() - c.last_in_at < 24 * HOUR)

/** Confirms, declines or cancels a visit, then tells the patient on WhatsApp if it can. */
export async function setStatus(env: Env, id: number, status: Status) {
  if (!['confirmed', 'declined', 'cancelled'].includes(status)) return Response.json({ error: 'Unknown status.' }, { status: 400 })
  const a = await env.DB.prepare(`UPDATE appointments SET status = ?1 WHERE id = ?2 AND status IN ('requested', 'confirmed') AND status <> ?1 RETURNING *`).bind(status, id).first<Appointment>()
  if (!a) return Response.json({ error: 'This appointment has already been changed. Refresh the page.' }, { status: 409 })

  const when = [prettyDate(a.date), prettyTime(a.time)]
  const what = treatment(a.treatment)?.name.toLowerCase() ?? 'visit'
  const text = status === 'confirmed'
    ? `Hello ${a.name}, your ${what} on ${when[0]} at ${when[1]} with ${dentist(a.dentist)?.name} is confirmed. See you then.`
    : `Hello ${a.name}, we could not keep your ${what} on ${when[0]} at ${when[1]}. Please reply with another day that suits you.`
  let told = false
  if (whatsappReady(env)) {
    const to = a.chat?.startsWith('wa:') ? a.chat.slice(3) : '91' + a.phone
    const chat = await getChat(env, `wa:${to}`)
    try {
      if (withinDay(chat)) await sendText(env, to, text)
      else await sendTemplate(env, to, status === 'confirmed' ? 'visit_confirmed' : 'visit_not_possible', [a.name, what, ...when])
      if (chat) await saveOutgoing(env, chat.id, 'assistant', text)
      told = true
    } catch (e) { console.error(e instanceof Error ? e.message : e) }
  }
  return Response.json({ appointment: a, told })
}

/** Staff answer on WhatsApp. The assistant then stays quiet in this chat for 12 hours, or until it is handed back. */
export async function staffReply(env: Env, id: string, text: string) {
  const chat = await getChat(env, id)
  if (!chat || !text.trim()) return Response.json({ error: 'Nothing to send.' }, { status: 400 })
  if (!id.startsWith('wa:')) return Response.json({ error: 'This visitor used the website chat. Please call them.' }, { status: 400 })
  if (!whatsappReady(env)) return Response.json({ error: 'WhatsApp is not connected yet. See docs/setup.md.' }, { status: 503 })
  if (!withinDay(chat)) return Response.json({ error: 'WhatsApp only allows replies within 24 hours of the patient writing. Please call them.' }, { status: 409 })
  try { await sendText(env, id.slice(3), text.trim()) } catch (e) {
    console.error(e instanceof Error ? e.message : e)
    return Response.json({ error: 'WhatsApp did not accept the message. Please try again.' }, { status: 502 })
  }
  await saveOutgoing(env, id, 'staff', text.trim())
  await env.DB.prepare('UPDATE chats SET needs_staff = NULL, staff_until = ? WHERE id = ?').bind(Date.now() + 12 * HOUR, id).run()
  return Response.json({ ok: true })
}

export async function handBack(env: Env, id: string) {
  await env.DB.prepare('UPDATE chats SET needs_staff = NULL, staff_until = 0 WHERE id = ?').bind(id).run()
  return Response.json({ ok: true })
}
