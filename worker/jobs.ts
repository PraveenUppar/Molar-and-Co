import { treatment, type Appointment } from '../src/content'
import { addDays, minutesNow, prettyDate, prettyTime, today } from '../src/lib/dates'
import type { Env } from './env'
import { sendTemplate, whatsappReady } from './whatsapp'

/** Runs every hour. Sends the day-before reminders and next-day follow-ups, between 10 am and 7 pm only. */
export async function hourly(env: Env) {
  const now = minutesNow()
  if (!whatsappReady(env) || now < 600 || now >= 1140) return
  await sendAll(env, 'reminded', 'visit_reminder', addDays(today(), 1), (a) => [a.name, treatment(a.treatment)?.name.toLowerCase() ?? 'visit', prettyDate(a.date), prettyTime(a.time)])
  await sendAll(env, 'followed', 'visit_followup', addDays(today(), -1), (a) => [a.name, treatment(a.treatment)?.name.toLowerCase() ?? 'visit'])
}

async function sendAll(env: Env, flag: 'reminded' | 'followed', template: string, date: string, values: (a: Appointment) => string[]) {
  // Marked first, so a second run at the same moment can't message anyone twice.
  const { results } = await env.DB.prepare(`UPDATE appointments SET ${flag} = 1 WHERE id IN
    (SELECT id FROM appointments WHERE date = ? AND status = 'confirmed' AND ${flag} = 0 LIMIT 40) RETURNING *`).bind(date).all<Appointment>()
  for (const a of results) {
    try { await sendTemplate(env, a.chat?.startsWith('wa:') ? a.chat.slice(3) : '91' + a.phone, template, values(a)) } catch (e) {
      console.error(`${template} for appointment ${a.id}:`, e instanceof Error ? e.message : e)
      await env.DB.prepare(`UPDATE appointments SET ${flag} = 0 WHERE id = ?`).bind(a.id).run() // tried again next hour
    }
  }
}
