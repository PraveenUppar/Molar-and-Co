import { useRef } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import Photo from '@/components/Photo'
import { rupees, treatments } from '@/content'
import type { Visit } from '@/App'

/** Every treatment as an object on a stand, with its price. Swipe, or use the arrows. */
export default function Treatments({ onBook }: { onBook: (visit: Visit) => void }) {
  const strip = useRef<HTMLUListElement>(null)
  const slide = (way: number) => strip.current?.scrollBy({ left: way * (strip.current.firstElementChild?.clientWidth ?? 300) * 1.06, behavior: 'smooth' })
  const arrow = 'grid size-14 cursor-pointer place-items-center rounded-full border border-ink transition-colors hover:bg-ink hover:text-white'
  return (
    <section id="treatments" className="scroll-mt-10 overflow-hidden py-24 lg:py-36">
      <div className="wrap flex flex-wrap items-end justify-between gap-8">
        <div>
          <h2 className="title max-w-[16ch]">Eight things we do, with the price on each</h2>
          <p className="mt-5 max-w-[46ch] text-xl text-muted-foreground">These are starting prices. You get the exact figure in writing before we begin.</p>
        </div>
        <div className="hidden gap-3 sm:flex">
          <button type="button" aria-label="Previous treatments" onClick={() => slide(-1)} className={arrow}><ArrowLeft /></button>
          <button type="button" aria-label="Next treatments" onClick={() => slide(1)} className={arrow}><ArrowRight /></button>
        </div>
      </div>
      <ul ref={strip} tabIndex={0} aria-label="Treatments and prices" className="mt-12 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:scroll-px-10 sm:gap-6 sm:px-10 lg:scroll-px-16 lg:px-16 min-[90rem]:scroll-px-[calc(50vw-41rem)] min-[90rem]:px-[calc(50vw-41rem)]">
        {treatments.map((t) => (
          <li key={t.id} className="flex w-[80vw] max-w-[23rem] shrink-0 snap-start flex-col">
            <Photo name={`object-${t.id}`} alt="" sizes="(min-width: 40rem) 23rem, 80vw" className="aspect-[4/5] w-full rounded-[2rem] object-cover" />
            <h3 className="mt-6 text-2xl">{t.name}</h3>
            <p className="mt-2 flex-1">{t.what}</p>
            <div className="mt-4 flex items-end justify-between gap-4 border-t pt-4">
              <p className="leading-tight"><span className="text-2xl font-semibold tabular-nums">{rupees(t.from)}</span><span className="block text-base text-muted-foreground">{t.visits}</span></p>
              <button type="button" aria-label={`Book: ${t.name}`} onClick={() => onBook({ treatment: t.id, note: '' })} className="btn h-12 px-6">Book</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
