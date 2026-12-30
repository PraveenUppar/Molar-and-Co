import { BookingError, freeSlots, request } from './booking'
import { prepare, saveIncoming } from './db'
import type { Env } from './env'
import { hourly } from './jobs'
import { nextReply } from './reply'
import { handBack, login, logout, overview, readChat, setStatus, signedIn, staffReply } from './staff'
import { receive, verify } from './whatsapp'

const no = (error: string, status = 400) => Response.json({ error }, { status })

async function readJson(req: Request): Promise<Record<string, unknown>> {
  // Only our own pages may post here: other sites cannot send JSON without asking first.
  if (!req.headers.get('content-type')?.startsWith('application/json')) return {}
  const text = await req.text()
  if (text.length > 10_000) return {}
  try { const v = JSON.parse(text); return v && typeof v === 'object' ? v : {} } catch { return {} }
}

async function route(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(req.url)
  const at = `${req.method} ${url.pathname}`

  if (at === 'GET /webhook/whatsapp') return verify(env, url)
  await prepare(env)
  if (at === 'POST /webhook/whatsapp') return receive(env, ctx, req)

  // Per visitor and per kind, so chatting never blocks booking.
  const limited = async (kind: string) => !(await env.LIMIT.limit({ key: `${kind}:${req.headers.get('cf-connecting-ip') ?? 'local'}` })).success

  switch (at) {
    case 'GET /api/slots':
      return Response.json(await freeSlots(env, url.searchParams.get('treatment') ?? '', url.searchParams.get('date')))

    case 'POST /api/appointments': {
      if (await limited('book')) return no('That is a lot of requests. Please wait a minute, or call us.', 429)
      const b = await readJson(req)
      const a = await request(env, { chat: null, name: b.name, phone: b.phone, treatment: String(b.treatment), date: b.date, time: b.time, note: b.note, source: 'website' })
      return Response.json({ id: a.id, date: a.date, time: a.time, dentist: a.dentist })
    }

    case 'POST /api/chat': {
      if (await limited('chat')) return no('That is a lot of messages. Please wait a minute.', 429)
      const b = await readJson(req)
      const text = String(b.text ?? '').trim().slice(0, 1000)
      if (!text || !/^[0-9a-f-]{36}$/.test(String(b.chat))) return no('Please type a message.')
      const chat = `web:${b.chat}`
      const id = crypto.randomUUID()
      await saveIncoming(env, { id, chat, text })
      return Response.json({ reply: await nextReply(env, chat, id) })
    }

    case 'POST /api/staff/login':
      if (await limited('login')) return no('Too many tries. Please wait a minute.', 429)
      return login(env, (await readJson(req)).password)
    case 'POST /api/staff/logout':
      return logout()
  }

  if (url.pathname.startsWith('/api/staff/')) {
    if (!(await signedIn(env, req))) return no('Please sign in.', 401)
    if (at === 'GET /api/staff/overview') return overview(env)
    if (at === 'GET /api/staff/chat') return readChat(env, url.searchParams.get('id') ?? '')
    const b = req.method === 'POST' ? await readJson(req) : {}
    if (at === 'POST /api/staff/appointment') return setStatus(env, Number(b.id), b.status as never)
    if (at === 'POST /api/staff/reply') return staffReply(env, String(b.chat), String(b.text ?? ''))
    if (at === 'POST /api/staff/handback') return handBack(env, String(b.chat))
  }
  return no('Not found.', 404)
}

export default {
  async fetch(req, env, ctx) {
    try {
      return await route(req, env, ctx)
    } catch (e) {
      if (e instanceof BookingError) return no(e.message, 409)
      console.error(e)
      return no('Something went wrong on our side. Please try again, or call us.', 500)
    }
  },
  async scheduled(_event, env) {
    await prepare(env)
    await hourly(env)
  },
} satisfies ExportedHandler<Env>
