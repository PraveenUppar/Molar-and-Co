import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { clinic, dentist, treatment, type Appointment, type Status } from '@/content'
import { api, ApiError } from '@/lib/api'
import { prettyDate, prettyTime } from '@/lib/dates'
import { cn } from '@/lib/utils'

type ChatRow = { id: string; name: string | null; phone: string | null; needs_staff: string | null; staff_until: number; last_in_at: number; last_text: string | null }
type Message = { id: string; role: 'patient' | 'assistant' | 'staff'; text: string; at: number }
type Overview = {
  today: string; whatsapp: boolean; ai: boolean; appointments: Appointment[]; chats: ChatRow[]
  month: { enquiries: number; requests: number; confirmed: number; cancelled: number; byAssistant: number; rating: { average: number | null; count: number } | null }
}
type Tab = 'visits' | 'chats' | 'month'
const clock = (at: number) => new Date(at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

export default function Staff() {
  const [data, setData] = useState<Overview | null>(null)
  const [out, setOut] = useState(false)
  const [notice, setNotice] = useState('')
  const [tab, setTab] = useState<Tab>('visits')
  const [open, setOpen] = useState<string | null>(null)

  const load = useCallback(async () => {
    try { setData(await api<Overview>('/api/staff/overview')); setOut(false) } catch (e) {
      if (e instanceof ApiError && e.status === 401) { setOut(true); setData(null) } else setNotice((e as Error).message)
    }
  }, [])
  useEffect(() => {
    const first = setTimeout(load, 0)
    const timer = setInterval(() => { if (!document.hidden) void load() }, 20_000)
    return () => { clearTimeout(first); clearInterval(timer) }
  }, [load])

  if (out) return <Login onIn={load} />
  if (!data) return <p className="p-10">{notice || 'Loading…'}</p>

  const waiting = data.appointments.filter((a) => a.status === 'requested' && a.date >= data.today).length
  const needs = data.chats.filter((c) => c.needs_staff).length
  const tabs: [Tab, string][] = [['visits', `Appointments${waiting ? ` (${waiting} new)` : ''}`], ['chats', `Chats${needs ? ` (${needs} waiting)` : ''}`], ['month', 'This month']]

  async function decide(a: Appointment, status: Status) {
    if (status !== 'confirmed' && !confirm(`${status === 'declined' ? 'Decline' : 'Cancel'} the visit for ${a.name}? This frees the slot.`)) return
    try {
      const { told } = await api<{ told: boolean }>('/api/staff/appointment', { id: a.id, status })
      setNotice(told ? `${a.name} has been told on WhatsApp.` : `Saved, but ${a.name} has not been told. Please call ${a.phone}.`)
    } catch (e) { setNotice((e as Error).message) }
    void load()
  }

  return (
    <div className="min-h-dvh bg-pearl pb-16">
      <header className="bg-ink text-white">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-1 py-3">
          <h1 className="text-2xl">{clinic.name} staff</h1>
          <button type="button" className="min-h-11 cursor-pointer underline underline-offset-4" onClick={async () => { await api('/api/staff/logout', {}); void load() }}>Sign out</button>
        </div>
        <nav aria-label="Dashboard" className="wrap flex gap-1 overflow-x-auto">
          {tabs.map(([id, label]) => <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)} className="min-h-12 cursor-pointer rounded-t-lg px-4 font-semibold whitespace-nowrap hover:bg-white/10 aria-[current]:bg-pearl aria-[current]:text-ink">{label}</button>)}
        </nav>
      </header>
      <main className="wrap pt-6">
        {notice && <p role="status" className="mb-5 flex items-center justify-between gap-4 rounded-md bg-coral-pale px-4 py-2">{notice}<button type="button" className="min-h-11 cursor-pointer font-semibold underline" onClick={() => setNotice('')}>Close</button></p>}
        {(!data.whatsapp || !data.ai) && <p className="mb-5 text-base text-muted-foreground">{!data.whatsapp && 'WhatsApp is not connected, so patients are not messaged. '}{!data.ai && 'The AI key is not set, so the assistant uses its built-in answers.'}</p>}
        {tab === 'visits' && <Visits data={data} onDecide={decide} />}
        {tab === 'chats' && <Chats data={data} open={open} onOpen={setOpen} onChange={load} />}
        {tab === 'month' && <Month data={data} />}
      </main>
    </div>
  )
}

function Login({ onIn }: { onIn: () => void }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  async function go(e: FormEvent) {
    e.preventDefault()
    try { await api('/api/staff/login', { password }); onIn() } catch (err) { setError((err as Error).message) }
  }
  return (
    <main className="grid min-h-dvh place-items-center bg-plum p-5">
      <form onSubmit={go} className="w-full max-w-sm rounded-2xl bg-white p-8">
        <h1 className="text-3xl">{clinic.name} staff</h1>
        <label className="mt-6 block font-semibold">Password<input type="password" autoComplete="current-password" required className="field" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <p role="alert" className="mt-3 text-destructive">{error}</p>}
        <button type="submit" className="btn mt-5 w-full">Sign in</button>
      </form>
    </main>
  )
}

const small = 'min-h-11 cursor-pointer rounded-md px-5 text-base font-semibold'

function Visits({ data, onDecide }: { data: Overview; onDecide: (a: Appointment, s: Status) => void }) {
  const [past, setPast] = useState(false)
  const shown = data.appointments.filter((a) => (past ? a.date < data.today : a.date >= data.today && ['requested', 'confirmed'].includes(a.status)))
  const days = [...new Set(shown.map((a) => a.date))]
  if (past) days.reverse()
  return (
    <>
      <button type="button" className={cn(small, 'border-2 border-ink')} onClick={() => setPast(!past)}>{past ? 'Show upcoming' : 'Show last 30 days'}</button>
      {!days.length && <p className="mt-8 text-xl">{past ? 'No visits in the last 30 days.' : 'No upcoming appointments yet. Requests from the website and WhatsApp appear here.'}</p>}
      {days.map((d) => (
        <section key={d} className="mt-8">
          <h2 className="text-2xl">{d === data.today ? 'Today, ' : ''}{prettyDate(d)}</h2>
          <ul className="mt-3 grid gap-2">
            {shown.filter((a) => a.date === d).map((a) => (
              <li key={a.id} className={cn('grid gap-x-6 gap-y-3 rounded-2xl bg-white p-4 lg:grid-cols-[6rem_1fr_auto] lg:items-center', a.status === 'requested' && 'outline-2 outline-plum')}>
                <p className="display text-xl font-semibold whitespace-nowrap">{prettyTime(a.time)}</p>
                <div>
                  <p><strong>{a.name}</strong>, <a className="underline underline-offset-4" href={`tel:+91${a.phone}`}>{a.phone}</a></p>
                  <p className="text-base">{treatment(a.treatment)?.name} with {dentist(a.dentist)?.name}. From the {a.source}.</p>
                  {a.note && <p className="text-base break-words text-muted-foreground">{a.note}</p>}
                  {a.rating && <p className="text-base">Rated {a.rating} of 5{a.comment ? `: ${a.comment}` : ''}</p>}
                </div>
                {past || a.status === 'declined' || a.status === 'cancelled' ? <p className="text-base">{a.status}</p> : a.status === 'requested' ? (
                  <div className="flex gap-2">
                    <button type="button" className={cn(small, 'bg-plum text-white hover:bg-ink')} onClick={() => onDecide(a, 'confirmed')}>Confirm</button>
                    <button type="button" className={cn(small, 'border-2 border-ink')} onClick={() => onDecide(a, 'declined')}>Decline</button>
                  </div>
                ) : <p className="flex items-center gap-4 text-base font-semibold">Confirmed <button type="button" className="min-h-11 cursor-pointer font-normal underline underline-offset-4" onClick={() => onDecide(a, 'cancelled')}>Cancel visit</button></p>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

function Chats({ data, open, onOpen, onChange }: { data: Overview; open: string | null; onOpen: (id: string | null) => void; onChange: () => void }) {
  if (!data.chats.length) return <p className="text-xl">No chats yet. Messages from WhatsApp and the website appear here.</p>
  const chat = data.chats.find((c) => c.id === open)
  return (
    <div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
      <ul className={cn('grid content-start gap-2', chat && 'hidden lg:grid')}>
        {data.chats.map((c) => (
          <li key={c.id}>
            <button type="button" aria-pressed={c.id === open} onClick={() => onOpen(c.id)} className="w-full cursor-pointer rounded-2xl bg-white p-4 text-left aria-pressed:outline-2 aria-pressed:outline-plum">
              <span className="flex justify-between gap-3"><strong className="truncate">{c.name ?? (c.phone || 'Website visitor')}</strong><span className="shrink-0 text-base text-muted-foreground">{clock(c.last_in_at)}</span></span>
              <span className="line-clamp-1 text-base">{c.last_text}</span>
              {c.needs_staff && <span className="mt-1 block text-base font-semibold text-destructive">{c.needs_staff}</span>}
            </button>
          </li>
        ))}
      </ul>
      {chat ? <Thread key={chat.id} chat={chat} onBack={() => onOpen(null)} onChange={onChange} /> : <p className="hidden pt-4 text-xl lg:block">Choose a chat to read it.</p>}
    </div>
  )
}

function Thread({ chat, onBack, onChange }: { chat: ChatRow; onBack: () => void; onChange: () => void }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [now] = useState(() => Date.now())
  const end = useRef<HTMLDivElement>(null)
  const onWhatsApp = chat.id.startsWith('wa:')
  const quiet = chat.staff_until > now

  const load = useCallback(async () => {
    try { setMessages((await api<{ messages: Message[] }>(`/api/staff/chat?id=${encodeURIComponent(chat.id)}`)).messages) } catch (e) { setError((e as Error).message) }
  }, [chat.id])
  // Reads the thread again whenever the patient has written
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t) }, [load, chat.last_in_at, chat.last_text])
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [messages])

  async function act(url: string, body: object) {
    setError('')
    try { await api(url, body); setText(''); await load(); onChange() } catch (e) { setError((e as Error).message) }
  }
  return (
    <section className="rounded-2xl bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><button type="button" className="min-h-11 cursor-pointer underline lg:hidden" onClick={onBack}>All chats</button><h2 className="text-2xl">{chat.name ?? (chat.phone || 'Website visitor')}</h2>{chat.phone && <a className="underline underline-offset-4" href={`tel:+${chat.phone.length === 10 ? '91' : ''}${chat.phone}`}>{chat.phone}</a>}</div>
        {(quiet || chat.needs_staff) && <button type="button" className={cn(small, 'border-2 border-ink')} onClick={() => act('/api/staff/handback', { chat: chat.id })}>{quiet ? 'Let the assistant reply again' : 'Mark as done'}</button>}
      </div>
      <div className="mt-5 grid max-h-[55vh] gap-2 overflow-y-auto">
        {messages.map((m) => (
          <div key={m.id} className={cn('w-fit max-w-[85%] rounded-md px-4 py-2', m.role === 'patient' ? 'bg-coral-pale' : 'justify-self-end bg-pearl')}>
            <p className="break-words whitespace-pre-line">{m.text}</p>
            <p className="text-sm text-muted-foreground">{m.role === 'patient' ? '' : `${m.role}, `}{clock(m.at)}</p>
          </div>
        ))}
        <div ref={end} />
      </div>
      {error && <p role="alert" className="mt-3 text-destructive">{error}</p>}
      {onWhatsApp ? (
        <form className="mt-4 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); void act('/api/staff/reply', { chat: chat.id, text }) }}>
          <textarea aria-label="Reply on WhatsApp" placeholder="Reply on WhatsApp" required rows={2} maxLength={4000} className="field mt-0 h-auto min-w-52 flex-1 py-3" value={text} onChange={(e) => setText(e.target.value)} />
          <button type="submit" className="btn">Send</button>
          <p className="w-full text-base text-muted-foreground">When you reply, the assistant stays quiet in this chat for 12 hours.</p>
        </form>
      ) : <p className="mt-4 text-base text-muted-foreground">This visitor used the website chat, so you cannot reply here.{chat.phone ? ' Please call them.' : ' They left no number.'}</p>}
    </section>
  )
}

function Month({ data: { month: m } }: { data: Overview }) {
  const rows: [string, string | number][] = [
    ['People who wrote to the assistant', m.enquiries], ['Appointment requests', m.requests], ['Of these, taken by the assistant', m.byAssistant],
    ['Confirmed', m.confirmed], ['Cancelled', m.cancelled], ['Average rating', m.rating?.count ? `${m.rating.average!.toFixed(1)} of 5, from ${m.rating.count}` : 'No ratings yet'],
  ]
  return (
    <dl className="max-w-2xl rounded-2xl bg-white px-5">
      {rows.map(([k, v]) => <div key={k} className="flex items-baseline justify-between gap-6 border-b py-4 last:border-0"><dt>{k}</dt><dd className="text-right display text-2xl font-semibold tabular-nums">{v}</dd></div>)}
    </dl>
  )
}
