import { useEffect, useRef, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { SendHorizontal } from 'lucide-react'
import { clinic } from '@/content'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'

type Line = { from: 'me' | 'clinic'; text: string }
const starters = ['How much is a root canal?', 'Book a cleaning tomorrow evening', 'ಭಾನುವಾರ ತೆರೆದಿರುತ್ತೀರಾ?', 'क्लिनिक कब खुलता है?']

/** One id per browser tab, so a reload keeps the same conversation with the server. */
function chatId() {
  let id = sessionStorage.getItem('chat')
  if (!id) sessionStorage.setItem('chat', (id = crypto.randomUUID()))
  return id
}
const withLinks = (text: string) => text.split(/(https:\/\/\S+)/).map((part, i) => (i % 2 ? <a key={i} href={part} target="_blank" rel="noreferrer" className="break-all underline underline-offset-2">{part.includes('maps') ? 'Open the map' : part}</a> : part))

export default function Chat() {
  const [lines, setLines] = useState<Line[]>([{ from: 'clinic', text: `Hello, this is the ${clinic.name} assistant. What would you like to know?` }])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' }) }, [lines, busy])

  async function send(text: string) {
    if (!text.trim() || busy) return
    setDraft('')
    setBusy(true)
    setLines((l) => [...l, { from: 'me', text }])
    let answer: string
    try {
      answer = (await api<{ reply: string | null }>('/api/chat', { chat: chatId(), text })).reply ?? 'Our team is looking after this chat now. They will get back to you.'
    } catch (e) { answer = (e as Error).message }
    setLines((l) => [...l, { from: 'clinic', text: answer }])
    setBusy(false)
  }

  return (
    <div className="flex h-[36rem] flex-col overflow-hidden rounded-[2rem] bg-white text-ink">
      <div ref={box} data-lenis-prevent role="log" aria-label="Chat with the clinic" className="flex flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain p-4 sm:p-6">
        {lines.map((l, i) => (
          <motion.p key={i} initial={i ? { opacity: 0, y: 8 } : false} animate={{ opacity: 1, y: 0 }}
            className={cn('w-fit max-w-[85%] rounded-2xl px-4 py-2.5 leading-snug whitespace-pre-line', l.from === 'me' ? 'self-end bg-plum text-white' : 'bg-pearl')}>
            {withLinks(l.text)}
          </motion.p>
        ))}
        {busy && <p className="w-fit rounded-2xl bg-pearl px-4 py-2.5 text-muted-foreground">typing…</p>}
        {lines.length === 1 && (
          <div className="mt-auto flex flex-wrap gap-2 pt-4">
            {starters.map((s) => <button key={s} type="button" className="chip" onClick={() => send(s)}>{s}</button>)}
          </div>
        )}
      </div>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); void send(draft) }} className="flex gap-2 border-t p-3">
        <input aria-label="Your message" placeholder="Type your question" maxLength={1000} value={draft} onChange={(e) => setDraft(e.target.value)} className="h-12 min-w-0 flex-1 rounded-full bg-pearl px-5 text-lg placeholder:text-muted-foreground" />
        <button type="submit" aria-label="Send" disabled={busy || !draft.trim()} className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-coral text-ink disabled:opacity-40"><SendHorizontal className="size-5" /></button>
      </form>
    </div>
  )
}
