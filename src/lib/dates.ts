// The clinic runs on India time, wherever the visitor or the server is.
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false })

/** Today in India as yyyy-mm-dd */
export const today = (now = new Date()) => day.format(now)
/** Minutes after midnight in India */
export function minutesNow(now = new Date()) {
  const [h, m] = clock.format(now).split(':').map(Number)
  return (h % 24) * 60 + m
}
const utc = (date: string) => new Date(date + 'T00:00:00Z')
export const weekday = (date: string) => utc(date).getUTCDay()
export const addDays = (date: string, n: number) => new Date(utc(date).getTime() + n * 86_400_000).toISOString().slice(0, 10)
export const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(utc(s).getTime()) && utc(s).toISOString().startsWith(s)
export const prettyDate = (date: string) => utc(date).toLocaleDateString('en-IN', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' })

/** "14:30" to "2:30 pm" */
export function prettyTime(time: string) {
  const [h, m] = time.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}
export const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
