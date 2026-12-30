import { useEffect, useState } from 'react'
import { clinic, rupees, treatments } from '@/content'

/** Pinned to the bottom on phones. Hidden over the opening photos, the chat and the form. */
export default function MobileBar() {
  const [hidden, setHidden] = useState(true)
  useEffect(() => {
    const seen = new Map<Element, boolean>()
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target, e.isIntersecting))
      setHidden([...seen.values()].some(Boolean))
    })
    for (const id of ['top', 'assistant', 'book']) {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    }
    return () => io.disconnect()
  }, [])

  if (hidden) return null
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t bg-card px-5 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] md:hidden">
      <a href={`https://wa.me/${clinic.whatsapp}`} target="_blank" rel="noreferrer" className="flex h-12 items-center font-semibold underline underline-offset-4">WhatsApp</a>
      <a href="#book" className="btn h-12 px-5">Check-up, {rupees(treatments[0].from)}</a>
    </div>
  )
}
