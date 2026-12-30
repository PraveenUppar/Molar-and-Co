import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { clinic, dentist, hours, treatment, treatments, type DentistId, type TreatmentId } from '@/content'
import type { Visit } from '@/App'
import { api, ApiError } from '@/lib/api'
import { addDays, prettyDate, prettyTime, today, weekday } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

type Slot = { time: string; dentist: DentistId }
type Saved = { id: number; date: string; time: string; dentist: DentistId }

export default function Booking({ visit, onVisit }: { visit: Visit; onVisit: (v: Visit) => void }) {
  const t = treatment(visit.treatment)!
  const [first] = useState(today)
  // The next twelve working days, with the ones nobody can do this treatment on greyed out
  const days = useMemo(() => Array.from({ length: 20 }, (_, i) => addDays(first, i)).filter((d) => !hours.closedDays.includes(weekday(d))).slice(0, 12), [first])
  const possible = (d: string) => t.by.some((who) => dentist(who)!.days.includes(weekday(d)))

  const [picked, setPicked] = useState('')
  const date = picked && possible(picked) ? picked : (days.slice(1).find(possible) ?? days[0])
  const [loaded, setLoaded] = useState<{ key: string; slots: Slot[]; error?: string } | null>(null)
  const [refresh, setRefresh] = useState(0)
  const [time, setTime] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState<Saved | null>(null)

  const key = `${t.id} ${date} ${refresh}`
  useEffect(() => {
    let current = true
    api<Slot[]>(`/api/slots?treatment=${t.id}&date=${date}`)
      .then((slots) => { if (current) setLoaded({ key, slots }) })
      .catch((e: Error) => { if (current) setLoaded({ key, slots: [], error: e.message }) })
    return () => { current = false }
  }, [key, t.id, date])
  const ready = loaded?.key === key ? loaded : null
  const slot = ready?.slots.find((s) => s.time === time)

  async function send(e: FormEvent) {
    e.preventDefault()
    if (!slot) return setError('Please choose a time.')
    setBusy(true)
    setError('')
    try {
      setSaved(await api<Saved>('/api/appointments', { treatment: t.id, date, time, name, phone, note: visit.note }))
    } catch (err) {
      setError((err as Error).message)
      if (err instanceof ApiError && err.status === 409) setRefresh((n) => n + 1) // someone may have taken the slot
    }
    setBusy(false)
  }

  const box = 'min-h-12 cursor-pointer rounded-2xl border border-border bg-white px-1 py-2 text-center leading-tight hover:border-plum aria-pressed:border-plum aria-pressed:bg-plum aria-pressed:text-white disabled:cursor-default disabled:border-transparent disabled:bg-transparent disabled:text-muted-foreground disabled:line-through'

  return (
    <section id="book" className="scroll-mt-10 bg-silver py-24 lg:py-36">
      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-10 xl:grid-cols-[minmax(0,30rem)_1fr] xl:gap-20">
        <div>
          <h2 className="title">Pick your half hour</h2>
          <p className="mt-5 text-xl">Only free slots are shown. Yours is held the moment you send this, and the desk confirms it.</p>
          <p className="mt-4 text-xl">Need a later date? <a className="font-semibold underline decoration-2 underline-offset-4" href={`https://wa.me/${clinic.whatsapp}`} target="_blank" rel="noreferrer">Ask on WhatsApp</a></p>
        </div>

        {saved ? (
          <div role="status" className="self-start rounded-[2rem] bg-card p-6 sm:p-10">
            <h3 className="text-4xl">Your slot is held, {name.trim()}</h3>
            <p className="mt-4 text-xl">{t.name} on {prettyDate(saved.date)} at {prettyTime(saved.time)} with {dentist(saved.dentist)?.name}.</p>
            <p className="mt-2 text-xl">We will message or call {phone} to confirm.</p>
            <button type="button" className="btn mt-8" onClick={() => { setSaved(null); setTime(''); setRefresh((n) => n + 1); onVisit({ ...visit, note: '' }) }}>Book another visit</button>
          </div>
        ) : (
          <form onSubmit={send} className="grid gap-7 rounded-[2rem] bg-card p-5 sm:p-10">
            <label className="font-semibold">What is it for?
              <select className="field" value={t.id} onChange={(e) => onVisit({ ...visit, treatment: e.target.value as TreatmentId })}>
                {treatments.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </label>
            <fieldset>
              <legend className="font-semibold">Day</legend>
              <div className="mt-1.5 grid grid-cols-4 gap-2 max-[22rem]:grid-cols-3 sm:grid-cols-6">
                {days.map((d) => {
                  const [wd, rest] = prettyDate(d).replace(',', '').split(/ (.*)/)
                  return <button key={d} type="button" className={box} aria-pressed={d === date} disabled={!possible(d)} onClick={() => setPicked(d)}><span className="block text-base">{wd}</span><span className="text-base font-semibold whitespace-nowrap">{rest}</span></button>
                })}
              </div>
            </fieldset>
            <fieldset>
              <legend className="font-semibold">Time</legend>
              <div className={cn('mt-1.5 grid min-h-28 grid-cols-3 content-start gap-2 sm:grid-cols-6', !ready && 'opacity-50')}>
                {ready?.slots.map((s) => <button key={s.time} type="button" className={cn(box, 'text-base font-semibold')} aria-pressed={s.time === time} onClick={() => { setTime(s.time); setError('') }}>{prettyTime(s.time)}</button>)}
                {ready && !ready.slots.length && <p className="col-span-full">{ready.error ?? 'Nothing is free on this day. Please try another.'}</p>}
              </div>
              {slot && <p className="mt-2">With {dentist(slot.dentist)?.name}</p>}
            </fieldset>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="font-semibold">Your name<input className="field" required maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>
              <label className="font-semibold">Mobile number<input className="field" required type="tel" inputMode="tel" autoComplete="tel" maxLength={16} value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
              <label className="font-semibold sm:col-span-2">Anything we should know? <span className="font-normal text-muted-foreground">(optional)</span><textarea className="field h-auto py-3" rows={2} maxLength={500} value={visit.note} onChange={(e) => onVisit({ ...visit, note: e.target.value })} /></label>
            </div>
            {error && <p role="alert" className="font-semibold text-destructive">{error}</p>}
            <div>
              <Button type="submit" disabled={busy} className="btn h-14 w-full text-lg">{busy ? 'Sending…' : 'Request this appointment'}</Button>
              <p className="mt-3 text-base text-muted-foreground">We use your number only for this visit, by call or WhatsApp. This is a sample clinic, so nobody will be waiting for you.</p>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}
