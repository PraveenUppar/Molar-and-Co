// Runs the real Worker on this computer, with stand-ins for Claude and WhatsApp,
// and walks through what patients and staff do. Usage: npm run test:live
import assert from 'node:assert/strict'
import { spawn, execSync } from 'node:child_process'
import { createHmac } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import http from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'

const PORT = 8799, FAKE = 9901, SITE = `http://localhost:${PORT}`
const secrets = { STAFF_PASSWORD: 'test-staff', ANTHROPIC_API_KEY: 'test-key', ANTHROPIC_BASE_URL: `http://127.0.0.1:${FAKE}`, WHATSAPP_BASE_URL: `http://127.0.0.1:${FAKE}`, WHATSAPP_PHONE_ID: '111', WHATSAPP_TOKEN: 'test-token', WHATSAPP_APP_SECRET: 'test-secret', WHATSAPP_VERIFY_TOKEN: 'test-verify' }
const sent = [], asked = []
let slot // chosen by the test, booked by the stand-in for Claude

const fake = http.createServer(async (req, res) => {
  let raw = ''
  for await (const c of req) raw += c
  const body = JSON.parse(raw || '{}')
  const json = (o, status = 200) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)) }
  if (req.url.includes('/v27.0/')) { sent.push(body); return json({ messages: [{ id: 'x' }] }) }
  asked.push(body)
  const last = body.messages.at(-1)
  const said = JSON.stringify(last.content)
  const reply = (content, stop_reason) => json({ id: 'msg_1', type: 'message', role: 'assistant', model: body.model, content, stop_reason, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } })
  const use = (name, input) => reply([{ type: 'tool_use', id: 'toolu_' + asked.length, name, input }], 'tool_use')
  if (said.includes('BREAK')) return json({ type: 'error', error: { type: 'invalid_request_error', message: 'no credit' } }, 400)
  if (said.includes('tool_result')) return said.includes('Saved: #') ? reply([{ type: 'text', text: 'AI: your request is saved.' }], 'end_turn') : use('request_appointment', { treatment: 'cleaning', date: slot.date, time: slot.time, name: 'Ravi', phone: '9845012345', note: '' })
  if (said.includes('book me')) return use('check_slots', { treatment: 'cleaning', date: slot.date })
  reply([{ type: 'text', text: 'AI: hello.' }], 'end_turn')
}).listen(FAKE)

const store = mkdtempSync(path.join(tmpdir(), 'molar-test-'))
const args = ['wrangler', 'dev', '--port', String(PORT), '--persist-to', `"${store}"`, '--env-file', 'test/empty.env', ...Object.entries(secrets).flatMap(([k, v]) => ['--var', `${k}:${v}`])]
const dev = spawn('npx ' + args.join(' '), { shell: true, stdio: 'pipe' })
let log = ''
dev.stdout.on('data', (d) => { log += d })
dev.stderr.on('data', (d) => { log += d })

const get = (url, headers) => fetch(SITE + url, { headers, redirect: 'manual' })
const post = (url, body, headers) => fetch(SITE + url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const until = async (what, fn, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(150)) { const v = await fn(); if (v) return v } throw new Error(`Timed out: ${what}`) }
let n = 0
const whatsapp = (text, { from = '919845012345', id = `wamid.${++n}`, secret = secrets.WHATSAPP_APP_SECRET, type = 'text' } = {}) => {
  const raw = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: '111' }, contacts: [{ wa_id: from, profile: { name: 'Ravi K' } }], messages: [{ id, from, type, ...(type === 'text' ? { text: { body: text } } : {}) }] } }] }] })
  return fetch(SITE + '/webhook/whatsapp', { method: 'POST', headers: { 'content-type': 'application/json', 'x-hub-signature-256': 'sha256=' + createHmac('sha256', secret).update(raw).digest('hex') }, body: raw })
}
const texts = (to = '919845012345') => sent.filter((m) => m.to === to && m.type === 'text').map((m) => m.text.body)
const day = (i) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(Date.now() + i * 86_400_000)
const free = async (t, date) => (await get(`/api/slots?treatment=${t}&date=${date}`)).json()

const steps = {
  'slots are offered, and never on a Sunday': async () => {
    for (let i = 1; i <= 7; i++) {
      const date = day(i), slots = await free('cleaning', date)
      assert.equal(slots.length > 0, new Date(date + 'T00:00Z').getUTCDay() !== 0, date)
      assert.ok(!slots.some((s) => s.time >= '13:30' && s.time < '14:30'), 'lunch is kept free')
      if (slots.length && !slot) slot = { date, time: slots[0].time }
    }
    assert.equal((await get('/api/slots?treatment=cleaning&date=2020-01-01')).status, 409)
  },
  'the form books a slot once, even when two people press together': async () => {
    const [{ time }] = (await free('cleaning', slot.date)).slice(-1)
    const book = (name, phone) => post('/api/appointments', { treatment: 'cleaning', date: slot.date, time, name, phone, note: 'Tooth 26' })
    const codes = (await Promise.all([book('Asha', '98450 11111'), book('Bala', '+91 98450 22222')])).map((r) => r.status).sort()
    assert.deepEqual(codes, [200, 409])
    assert.equal((await post('/api/appointments', { treatment: 'cleaning', date: slot.date, time: '10:07', name: 'A', phone: '9845011111' })).status, 409)
    assert.equal((await post('/api/appointments', { treatment: 'cleaning', date: slot.date, time: slot.time, name: 'A', phone: '123' })).status, 409)
  },
  'WhatsApp setup check and forged messages': async () => {
    assert.equal(await (await get('/webhook/whatsapp?hub.mode=subscribe&hub.verify_token=test-verify&hub.challenge=77')).text(), '77')
    assert.equal((await get('/webhook/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=77')).status, 403)
    assert.equal((await whatsapp('hi', { secret: 'forged' })).status, 401)
  },
  'Claude books over WhatsApp, and a repeated delivery is ignored': async () => {
    await Promise.all([whatsapp('book me a cleaning', { id: 'same' }), whatsapp('book me a cleaning', { id: 'same' })])
    await until('booking reply', () => texts().includes('AI: your request is saved.'))
    await wait(500)
    assert.equal(texts().length, 1)
    const q = asked[0]
    assert.equal(q.messages[0].role, 'user')
    assert.ok(q.system[0].cache_control && !q.system[0].text.includes(day(0)), 'the fixed part has no date in it')
    assert.ok(!(await free('cleaning', slot.date)).some((s) => s.time === slot.time && s.dentist === 'ananya'))
  },
  'two quick messages get one answer': async () => {
    const before = texts().length
    await whatsapp('hello'); await whatsapp('are you there')
    await wait(3500)
    assert.equal(texts().length, before + 1)
  },
  'when Claude fails, the built-in answers take over': async () => {
    await whatsapp('BREAK how much is a root canal?', { from: '919845099999' })
    await until('fallback', () => texts('919845099999').some((t) => t.includes('₹4,500')))
  },
  'a whole booking through the built-in answers, with a question in the middle': async () => {
    const from = '919845077777'
    const say = async (text, expect) => { const n = texts(from).length; await whatsapp('BREAK ' + text, { from }); await until(`reply to "${text}"`, () => texts(from).length > n); assert.match(texts(from).at(-1), expect) }
    const later = (await free('braces', day(3))).length ? 3 : (await free('braces', day(5))).length ? 5 : 6
    const [y, m, d] = day(later).split('-').map(Number)
    await say(`book braces on ${d}/${m}`, /we have/)
    await say('how much is a root canal?', /4,500.*braces booking/)
    const { time } = (await free('braces', `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`))[0]
    await say(time, /What name/)
    await say('Meena', /request for braces/)
  },
  'a photo is passed to staff': async () => {
    await whatsapp('', { type: 'image', from: '919845088888' })
    await until('photo reply', () => texts('919845088888').some((t) => t.includes('only read text')))
  },
  'the dashboard needs the password': async () => {
    assert.equal((await get('/api/staff/overview')).status, 401)
    assert.equal((await get('/api/staff/overview', { cookie: 'staff=9999999999999.00' })).status, 401)
    assert.equal((await post('/api/staff/login', { password: 'wrong' })).status, 401)
    const r = await post('/api/staff/login', { password: 'test-staff' })
    staff = { cookie: r.headers.get('set-cookie').split(';')[0] }
  },
  'staff confirm, and the patient is told': async () => {
    const o = await (await get('/api/staff/overview', staff)).json()
    const ravi = o.appointments.find((a) => a.name === 'Ravi'), web = o.appointments.find((a) => a.source === 'website')
    assert.ok((await (await post('/api/staff/appointment', { id: ravi.id, status: 'confirmed' }, staff)).json()).told)
    assert.ok(texts().at(-1).includes('is confirmed'))
    assert.ok((await (await post('/api/staff/appointment', { id: web.id, status: 'confirmed' }, staff)).json()).told)
    assert.equal(sent.at(-1).template.name, 'visit_confirmed') // never wrote to us, so WhatsApp needs a template
    assert.equal((await post('/api/staff/appointment', { id: web.id, status: 'confirmed' }, staff)).status, 409)
    assert.equal(o.month.byAssistant, 2) // Ravi through Claude, Meena through the built-in answers
  },
  'the assistant stays quiet while staff talk, until handed back': async () => {
    assert.equal((await post('/api/staff/reply', { chat: 'wa:919845012345', text: 'This is Asha from the clinic' }, staff)).status, 200)
    const before = texts().length
    await whatsapp('thanks'); await wait(3000)
    assert.equal(texts().length, before)
    await post('/api/staff/handback', { chat: 'wa:919845012345' }, staff)
    await whatsapp('hello again')
    await until('reply after hand-back', () => texts().length === before + 1)
  },
  'reminders go out once': async () => {
    const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }).format())
    if (slot.date !== day(1) || hour < 10 || hour >= 19) return 'skipped: only runs between 10 am and 7 pm, the day before a working day'
    const run = () => get('/cdn-cgi/handler/scheduled')
    const reminders = () => sent.filter((m) => m.template?.name === 'visit_reminder').length
    await run(); await until('reminders', () => reminders() === 2)
    await run(); await wait(800)
    assert.equal(reminders(), 2)
  },
  'website chat answers and limits floods': async () => {
    const chat = crypto.randomUUID()
    assert.equal((await (await post('/api/chat', { chat, text: 'hi' })).json()).reply, 'AI: hello.')
    assert.equal((await post('/api/chat', { chat: 'wa:919845012345', text: 'hi' })).status, 400)
    const codes = await Promise.all(Array.from({ length: 20 }, () => post('/api/chat', { chat, text: 'hi' }).then((r) => r.status)))
    assert.ok(codes.includes(429))
  },
  'pages load': async () => {
    for (const p of ['/', '/staff']) assert.ok((await (await get(p)).text()).includes('<div id="root"'))
  },
}
let staff
let failed = 0
try {
  await until('server start', () => get('/api/slots?treatment=cleaning&date=' + day(1)).then((r) => r.ok || r.status === 409, () => false), 60_000)
  for (const [name, run] of Object.entries(steps)) {
    try { const note = await run(); console.log(note ? `-  ${name} (${note})` : `ok ${name}`) } catch (e) { failed++; console.log(`FAILED ${name}\n   ${e.message}`) }
  }
} catch (e) { failed++; console.log(e.message, '\n', log.slice(-3000)) }
if (failed) console.log(log.slice(-2500))
fake.close()
if (process.platform === 'win32') { try { execSync(`taskkill /pid ${dev.pid} /T /F`, { stdio: 'ignore' }) } catch { /* already stopped */ } } else dev.kill()
await wait(500)
try { rmSync(store, { recursive: true, force: true }) } catch { /* the system clears its temp folder */ }
process.exit(failed ? 1 : 0)
