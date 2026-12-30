// The built-in assistant. It needs no AI key and answers when Claude is off,
// out of credit or slow: fixed answers, plus a step-by-step booking in English.
import { clinic, dentist, dentists, fee, hours, treatment, treatments, type TreatmentId } from '../src/content'
import { addDays, prettyDate, prettyTime, toTime, today, weekday } from '../src/lib/dates'
import { askForStaff, type Chat } from './db'
import { BookingError, cleanPhone, freeSlots, nextOpenDays, request, upcoming } from './booking'
import type { Env } from './env'

type Flow = { treatment?: TreatmentId; date?: string; time?: string; name?: string; asked?: 'name' | 'phone' }

const words: [TreatmentId, RegExp][] = [
  ['rootcanal', /root ?canal|\brct\b/], ['wisdom', /wisdom|extract|remov|pull/], ['braces', /brace|align|crooked|straighten/], ['implant', /implant|missing (tooth|teeth)/],
  ['whitening', /whiten|bleach/], ['cleaning', /clean|scaling|polish/], ['filling', /filling|cavity|decay/], ['checkup', /check.?up|consult|not sure/],
]
export const findTreatment = (s: string) => words.find(([, re]) => re.test(s))?.[0]

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

export function findDate(s: string, now = today()) {
  if (/day after tomorrow/.test(s)) return addDays(now, 2)
  if (/tomorrow|tmrw|\btmr\b/.test(s)) return addDays(now, 1)
  if (/\btoday\b|tonight/.test(s)) return now
  const named = DAYS.findIndex((d) => new RegExp(`\\b${d}\\b|\\b${d.slice(0, 3)}\\b`).test(s))
  if (named >= 0) return addDays(now, (named - weekday(now) + 7) % 7 || 7)
  const m = s.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s*(?:of\s*)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/) ?? s.match(/\b(\d{1,2})[/-](\d{1,2})\b/)
  if (!m) return
  const month = MONTHS.indexOf(m[2]) + 1 || Number(m[2])
  const on = (year: number) => `${year}-${String(month).padStart(2, '0')}-${m[1].padStart(2, '0')}`
  const year = Number(now.slice(0, 4))
  return on(year) < now ? on(year + 1) : on(year)
}

export function findTime(s: string) {
  const m = s.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)\b/) ?? s.match(/\b(\d{1,2})[:.](\d{2})\b/) ?? s.match(/^\s*(?:at\s*)?(\d{1,2})\s*$/)
  if (!m) return
  let h = Number(m[1])
  if (m[3] === 'pm' && h < 12) h += 12
  else if (!m[3] && h < 9) h += 12 // "5" means 5 pm: the clinic opens at 10
  return h < 24 ? toTime(h * 60 + Number(m[2] ?? 0)) : undefined
}

/** A handful of times spread over the day, or over the part the patient asked for. */
function pick(times: string[], s: string) {
  const part = /morning/.test(s) ? times.filter((t) => t < '12:00') : /evening|after work/.test(s) ? times.filter((t) => t >= '16:30') : /afternoon/.test(s) ? times.filter((t) => t >= '12:00' && t < '16:30') : times
  const from = part.length ? part : times
  const step = Math.max(1, Math.ceil(from.length / 5))
  return from.filter((_, i) => i % step === 0)
}

/** Staff can write back on WhatsApp but not in the website chat, so visitors there are given a number to call. */
const handover = (chat: Chat) => (chat.id.startsWith('wa:') ? 'I have passed this to our clinic team. They will reply to you here.' : `Our clinic team needs to help with this. Please call or WhatsApp us on ${clinic.phone}.`)
const kannada = 'ನಾವು ಸೋಮವಾರದಿಂದ ಶನಿವಾರದವರೆಗೆ ಬೆಳಿಗ್ಗೆ 10 ರಿಂದ ಸಂಜೆ 7 ರವರೆಗೆ ತೆರೆದಿರುತ್ತೇವೆ. ಭಾನುವಾರ ರಜೆ.'
const kannadaStaff = { wa: 'ನಿಮ್ಮ ಸಂದೇಶವನ್ನು ನಮ್ಮ ಸಿಬ್ಬಂದಿಗೆ ತಲುಪಿಸಿದ್ದೇವೆ, ಅವರು ಇಲ್ಲಿಯೇ ಉತ್ತರಿಸುತ್ತಾರೆ.', web: `ಹೆಚ್ಚಿನ ಮಾಹಿತಿಗೆ ಕರೆ ಮಾಡಿ: ${clinic.phone}` }
const hindi = 'हम सोमवार से शनिवार सुबह 10 से शाम 7 बजे तक खुले हैं। रविवार को बंद रहता है।'
const hindiStaff = { wa: 'आपका संदेश हमारी टीम को भेज दिया है, वे यहीं जवाब देंगे।', web: `ज़्यादा जानकारी के लिए कॉल करें: ${clinic.phone}` }

export async function scriptedReply(env: Env, chat: Chat, text: string): Promise<string> {
  const s = text.toLowerCase().trim()
  const place = chat.id.startsWith('wa:') ? 'wa' : 'web'
  const STAFF = handover(chat)
  const say = async (flow: Flow | null, reply: string) => {
    await env.DB.prepare('UPDATE chats SET flow = ? WHERE id = ?').bind(flow && JSON.stringify(flow), chat.id).run()
    return reply
  }
  const staff = async (why: string, reply = STAFF) => { await askForStaff(env, chat.id, why); return say(null, reply) }

  if (/breath|swallow|won.?t stop|not stop|swelling|swollen|accident/.test(s))
    return staff('Possible emergency: please call this patient', `If you have trouble breathing or swallowing, heavy bleeding or fast-growing swelling, call 108 or go to the nearest hospital now. Otherwise call us on ${clinic.phone}. I have alerted our team.`)
  if (/[\u0C80-\u0CFF]/.test(s)) return staff('Wrote in Kannada', `${kannada} ${kannadaStaff[place]}`)
  if (/[\u0900-\u097F]/.test(s)) return staff('Wrote in Hindi', `${hindi} ${hindiStaff[place]}`)
  if (/^(stop|cancel|never ?mind|start over)$/.test(s) && chat.flow) return say(null, 'No problem, I have stopped that booking. What else can I help with?')
  if (/cancel|resched|change my|move my|postpone/.test(s)) {
    const [a] = await upcoming(env, chat.id)
    return staff('Wants to change or cancel an appointment', a ? `You have ${treatment(a.treatment)?.name.toLowerCase()} on ${prettyDate(a.date)} at ${prettyTime(a.time)}. ${place === 'wa' ? 'I have asked our team to change it, and they will reply here.' : `To change it, please call or WhatsApp us on ${clinic.phone}.`}` : STAFF)
  }
  if (/human|person|staff|talk to|speak to|call me|complain/.test(s)) return staff('Asked for a person')

  const flow: Flow | null = chat.flow ? JSON.parse(chat.flow) : null
  if (flow?.asked === 'name' && !/\?/.test(s)) return book({ ...flow, name: text.trim().slice(0, 80), asked: undefined })
  if (flow?.asked === 'phone') return book(flow, cleanPhone(text) ?? 'bad')
  if (/book|appointment|visit|come in|see (a|the) (dentist|doctor)/.test(s) && !/need an app/.test(s)) return book({ treatment: findTreatment(s), date: findDate(s), time: findTime(s) })
  if (/medicine|tablet|painkiller|antibiotic|is it (normal|serious|infect)|should i|pain|hurt|ache|bleed/.test(s))
    return staff(`Medical question: ${text.slice(0, 200)}`, `A dentist should answer that. ${STAFF} If you'd like to be seen, a check-up is ${fee(treatments[0])}. Reply "book a check-up" and I'll find a time.`)
  if (/where|address|location|direction|reach|\bmap\b|parking/.test(s)) return say(flow, `${clinic.address}. ${clinic.landmark}. ${clinic.parking}. Map: ${clinic.map}`)
  if (/doctor|dentist|\bdr\b/.test(s)) return say(flow, dentists.map((d) => `${d.name}: ${d.role}, ${d.days.map((n) => DAYS[n].slice(0, 3)).map((d) => d[0].toUpperCase() + d.slice(1)).join(' ')}`).join('\n'))
  if (/open|close|timing|hours|what time|sunday/.test(s) && !flow) return say(flow, `We are open ${hours.label}`)

  const t = findTreatment(s)
  const asksFee = /cost|price|fee|charge|how much/.test(s)
  // A question in the middle of a booking is answered first, then the booking carries on.
  if (flow?.treatment && t && asksFee) return say(flow, `${treatment(t)!.name} starts at ${fee(treatment(t)!)}. Shall we go on with your ${treatment(flow.treatment)!.name.toLowerCase()} booking? Tell me the ${flow.date ? 'time' : 'day'} you would like, or say "stop".`)
  if (flow) return book({ ...flow, treatment: flow.treatment ?? t, date: findDate(s) ?? flow.date, time: findTime(s) ?? flow.time })
  if (t) { const x = treatment(t)!; return say(null, `${x.name} starts at ${fee(x)}. ${x.what} It takes ${x.visits}. Would you like to book? Reply "book ${x.name.toLowerCase()}".`) }
  if (asksFee || /treatment|service/.test(s)) return say(null, treatments.map((x) => `${x.name}: from ${fee(x)}`).join('\n'))
  if (/^(hi|hello|hey|namaste|namaskara|good (morning|evening|afternoon))\b/.test(s)) return say(null, `Hello, this is the ${clinic.name} assistant. Ask me about fees, timings or directions, or say "book an appointment".`)
  if (/thank|^ok(ay)?$|^great$/.test(s)) return say(null, 'You are welcome. Message us any time.')
  return staff(`Question the assistant could not answer: ${text.slice(0, 200)}`)

  /** Asks for the next missing detail, or saves the request when nothing is missing. */
  async function book(f: Flow, phone = cleanPhone(chat.phone)): Promise<string> {
    if (!f.treatment) return say(f, `Happy to help. What is the visit for? ${treatments.map((x) => x.name).join(', ')}. If you are not sure, say "check-up".`)
    const name = treatment(f.treatment)!.name.toLowerCase()
    if (!f.date) return say(f, `Which day would suit you for the ${name}? We are open Monday to Saturday.`)
    try {
      const slots = (await freeSlots(env, f.treatment, f.date)).map((x) => x.time)
      if (!slots.length) {
        const other = await nextOpenDays(env, f.treatment, f.date)
        return say({ ...f, date: undefined, time: undefined }, `We have nothing free for ${name} on ${prettyDate(f.date)}. The next days with free times are ${other.map(prettyDate).join(', ')}. Which one suits you?`)
      }
      if (!f.time || !slots.includes(f.time)) return say({ ...f, time: undefined }, `${f.time ? `${prettyTime(f.time)} is not free. ` : ''}On ${prettyDate(f.date)} we have ${pick(slots, s).map(prettyTime).join(', ')}. Which time would you like?`)
      if (!f.name) return say({ ...f, asked: 'name' }, `${prettyTime(f.time)} is free. What name should I book it under?`)
      if (!phone || phone === 'bad') return say({ ...f, asked: 'phone' }, phone ? 'That number does not look right. Please send a 10-digit mobile number.' : `Thank you, ${f.name}. What is your 10-digit mobile number?`)
      const a = await request(env, { chat: chat.id, name: f.name, phone, treatment: f.treatment, date: f.date, time: f.time, source: 'assistant' })
      return say(null, `Thank you, ${a.name}. We have your request for ${name} on ${prettyDate(a.date)} at ${prettyTime(a.time)} with ${dentist(a.dentist)?.name}. Our clinic team will confirm it shortly.`)
    } catch (e) {
      if (!(e instanceof BookingError)) throw e
      return say({ ...f, date: undefined, time: undefined, asked: undefined }, `${e.message} Which day would you like?`)
    }
  }
}
