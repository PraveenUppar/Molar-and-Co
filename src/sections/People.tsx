import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import Photo from '@/components/Photo'
import { dentists } from '@/content'
import { cn } from '@/lib/utils'
import type { Visit } from '@/App'

const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** Three names beside one large portrait. Choosing a name changes the portrait. */
export default function People({ onBook }: { onBook: (visit: Visit) => void }) {
  const [open, setOpen] = useState(0)
  return (
    <section id="people" className="scroll-mt-10 bg-pearl py-24 lg:py-36">
      <div className="wrap grid gap-10 lg:grid-cols-2 lg:gap-16 xl:gap-24">
        <div className="relative aspect-[4/5] w-full max-w-[64svh] overflow-hidden rounded-[2rem] bg-silver lg:order-2 lg:ml-auto lg:w-full lg:max-w-[38rem]">
          <AnimatePresence initial={false}>
            <motion.div key={open} initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)' }} exit={{ opacity: 0.999 }} transition={{ duration: 0.7, ease: [0.65, 0, 0.35, 1] }} className="absolute inset-0">
              <Photo name={`person-${dentists[open].id}`} alt={dentists[open].name} sizes="(min-width: 64rem) 38rem, 100vw" className="h-full w-full object-cover" />
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="self-center">
          <h2 className="title">Who holds the mirror</h2>
          <ul className="mt-10">
            {dentists.map((d, i) => {
              const on = open === i
              return (
                <li key={d.id} className="border-t border-ink/25 last:border-b">
                  <button type="button" aria-expanded={on} onClick={() => setOpen(i)} className={cn('display w-full cursor-pointer py-5 text-left text-2xl transition-colors sm:text-3xl', on ? 'text-ink' : 'text-ink/60 hover:text-ink')}>{d.name}</button>
                  <div className={cn('grid transition-[grid-template-rows] duration-500', on ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                    <div inert={!on} className="overflow-hidden">
                      <p className="max-w-[44ch] text-xl">{d.role}. {d.about} Speaks {d.speaks}.</p>
                      <ul aria-label="Days in the clinic" className="mt-4 flex flex-wrap gap-1.5 text-base">
                        {week.map((w, n) => {
                          const here = d.days.includes(n + 1)
                          return <li key={w} className={cn('rounded-full px-3 py-1', here ? 'bg-white font-medium' : 'text-muted-foreground line-through')}>{w}{!here && <span className="sr-only"> away</span>}</li>
                        })}
                      </ul>
                      <button type="button" onClick={() => onBook({ treatment: d.main, note: d.main === 'checkup' ? '' : `Would like to see ${d.name}.` })} className="btn mt-5 mb-7">See free times</button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}
