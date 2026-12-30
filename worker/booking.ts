import { dentist, dentists, hours, treatment, type Appointment, type DentistId } from '../src/content'
import { addDays, isDate, minutesNow, toTime, today, weekday } from '../src/lib/dates'
import type { Env } from './env'

const HOLDS = `status IN ('requested', 'confirmed')`
export const DAYS_AHEAD = 60

/** A problem the patient can fix, worded for them. */
export class BookingError extends Error {}

/** Every slot time a dentist works on a date, before looking at bookings. */
export function clinicTimes(who: DentistId, date: string, now = new Date()) {
  const wd = weekday(date)
  if (hours.closedDays.includes(wd) || !dentist(who)?.days.includes(wd)) return []
  const first = date === today(now) ? minutesNow(now) + 60 : 0 // an hour's notice today
  const times: string[] = []
  for (let m = hours.open; m + hours.slot <= hours.close; m += hours.slot)
    if (m >= first && !(m >= hours.lunch[0] && m < hours.lunch[1])) times.push(toTime(m))
  return times
}

export function checkDate(date: unknown): asserts date is string {
  if (!isDate(date)) throw new BookingError('That date is not valid.')
  if (date < today()) throw new BookingError('That date has already passed.')
  if (date > addDays(today(), DAYS_AHEAD)) throw new BookingError(`We book up to ${DAYS_AHEAD} days ahead.`)
}

/** Free times on a date, each with the dentist who would see the patient. */
export async function freeSlots(env: Env, treatmentId: string, date: unknown): Promise<{ time: string; dentist: DentistId }[]> {
  const t = treatment(treatmentId)
  if (!t) throw new BookingError('We do not have that treatment.')
  checkDate(date)
  const { results } = await env.DB.prepare(`SELECT dentist, time FROM appointments WHERE date = ? AND ${HOLDS}`).bind(date).all<{ dentist: string; time: string }>()
  const taken = new Set(results.map((r) => r.dentist + r.time))
  const free = new Map<string, DentistId>()
  for (const who of t.by) for (const time of clinicTimes(who, date)) if (!taken.has(who + time) && !free.has(time)) free.set(time, who)
  return [...free].map(([time, d]) => ({ time, dentist: d })).sort((a, b) => a.time.localeCompare(b.time))
}

/** The next few dates with free times, for when the wanted day is full or closed. */
export async function nextOpenDays(env: Env, treatmentId: string, from: string, count = 3) {
  const days: string[] = []
  for (let i = 1; i <= 10 && days.length < count; i++) {
    const date = addDays(from, i)
    if (date <= addDays(today(), DAYS_AHEAD) && (await freeSlots(env, treatmentId, date)).length) days.push(date)
  }
  return days
}

/** Ten digits for an Indian mobile, or null. */
export function cleanPhone(s: unknown) {
  const d = String(s ?? '').replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '')
  return /^[6-9]\d{9}$/.test(d) ? d : null
}

type Request = { chat: string | null; name: unknown; phone: unknown; treatment: string; date: unknown; time: unknown; note?: unknown; source: Appointment['source'] }
const taken = () => new BookingError('That time is not free. Please choose another.')

export async function request(env: Env, r: Request) {
  const name = String(r.name ?? '').trim().slice(0, 80)
  const phone = cleanPhone(r.phone)
  if (!name) throw new BookingError('Please tell us your name.')
  if (!phone) throw new BookingError('Please give a 10-digit mobile number.')
  const slot = (await freeSlots(env, r.treatment, r.date)).find((s) => s.time === r.time)
  if (!slot) throw taken()
  const open = await env.DB.prepare(`SELECT COUNT(*) n FROM appointments WHERE phone = ? AND date >= ? AND ${HOLDS}`).bind(phone, today()).first<{ n: number }>()
  if ((open?.n ?? 0) >= 4) throw new BookingError('This number already has four bookings. Please call the clinic.')
  const row = await env.DB.prepare(`INSERT INTO appointments (chat, name, phone, treatment, dentist, date, time, note, source, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING *`)
    .bind(r.chat, name, phone, r.treatment, slot.dentist, r.date, r.time, String(r.note ?? '').trim().slice(0, 500), r.source, Date.now()).first<Appointment>()
  if (!row) throw taken()
  if (r.chat) await env.DB.prepare('UPDATE chats SET name = ?, phone = COALESCE(phone, ?) WHERE id = ?').bind(name, phone, r.chat).run()
  return row
}

/** A patient's own upcoming visits. A WhatsApp number is proven, so it also finds bookings made on the website. */
export async function upcoming(env: Env, chat: string) {
  const { results } = await env.DB.prepare(`SELECT * FROM appointments WHERE (chat = ?1 OR phone = ?2) AND date >= ?3 AND ${HOLDS} ORDER BY date, time`)
    .bind(chat, provenPhone(chat), today()).all<Appointment>()
  return results
}
const provenPhone = (chat: string) => (chat.startsWith('wa:') ? cleanPhone(chat.slice(3)) : null) ?? '-'

async function own(env: Env, chat: string, id: number) {
  const found = (await upcoming(env, chat)).find((a) => a.id === id)
  if (!found) throw new BookingError('There is no upcoming appointment with that number in this chat.')
  return found
}

export async function move(env: Env, chat: string, id: number, date: unknown, time: unknown) {
  const a = await own(env, chat, id)
  const slot = (await freeSlots(env, a.treatment, date)).find((s) => s.time === time)
  if (!slot) throw taken()
  try {
    return await env.DB.prepare(`UPDATE appointments SET date = ?, time = ?, dentist = ?, status = 'requested', reminded = 0 WHERE id = ? RETURNING *`)
      .bind(date, time, slot.dentist, id).first<Appointment>()
  } catch { throw taken() } // someone took it a moment ago
}

export async function cancel(env: Env, chat: string, id: number) {
  await own(env, chat, id)
  return env.DB.prepare(`UPDATE appointments SET status = 'cancelled' WHERE id = ? RETURNING *`).bind(id).first<Appointment>()
}

/** Stores a rating for the patient's latest past visit. */
export async function rate(env: Env, chat: string, rating: number, comment: string) {
  const row = await env.DB.prepare(`UPDATE appointments SET rating = ?, comment = ? WHERE id =
    (SELECT id FROM appointments WHERE (chat = ? OR phone = ?) AND status = 'confirmed' AND date < ? ORDER BY date DESC LIMIT 1) RETURNING id`)
    .bind(Math.min(5, Math.max(1, Math.round(rating))), comment.slice(0, 500), chat, provenPhone(chat), today()).first()
  if (!row) throw new BookingError('There is no past visit to rate in this chat.')
}

export const whoWorks = (date: string) => dentists.filter((d) => clinicTimes(d.id, date).length).map((d) => d.name)
