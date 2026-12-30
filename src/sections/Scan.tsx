import { useCallback, useRef, useState, type ReactNode } from 'react'
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'motion/react'
import { fee, treatment, type TreatmentId } from '@/content'
import { cn } from '@/lib/utils'
import ToothCanvas, { WIDE } from '@/tooth/ToothCanvas'
import type { Visit } from '@/App'

/** One full-screen scene. The scan line uncovers it from the top down. */
function Scene({ shown, active, className, children }: { shown?: MotionValue<string>; active: boolean; className: string; children: ReactNode }) {
  return <motion.div inert={!active} style={shown ? { clipPath: shown } : undefined} className={cn('absolute inset-0', className)}>{children}</motion.div>
}

function Line({ at }: { at: MotionValue<number> }) {
  const top = useTransform(at, (v) => `${v * 100}%`)
  const opacity = useTransform(at, [0, 0.02, 0.98, 1], [0, 1, 1, 0])
  return <motion.div aria-hidden="true" style={{ top, opacity }} className="absolute inset-x-0 h-[3px] bg-coral shadow-[0_0_28px_6px_var(--coral)]" />
}

/** The opening: scroll to pass a scanner down a tooth. Outside, then the nerve, then an implant. */
export default function Scan({ onBook }: { onBook: (visit: Visit) => void }) {
  const section = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })
  const first = useTransform(scrollYProgress, [0, 0.12, 0.42, 1], [0, 0, 1, 1])
  const second = useTransform(scrollYProgress, [0, 0.58, 0.88, 1], [0, 0, 1, 1])
  const clip = (v: number) => `inset(0 0 ${((1 - v) * 100).toFixed(2)}% 0)`
  const clip1 = useTransform(first, clip), clip2 = useTransform(second, clip)
  const [scene, setScene] = useState(0)
  const [live, setLive] = useState(false)
  const onReady = useCallback(() => setLive(true), [])
  useMotionValueEvent(scrollYProgress, 'change', (p) => setScene(p < 0.27 ? 0 : p < 0.73 ? 1 : 2))

  const words = 'wrap absolute inset-x-0 bottom-0 pb-10 wide:bottom-auto wide:top-1/2 wide:-translate-y-1/2 wide:pb-0 flat:top-[58%]'
  const price = (id: TreatmentId) => { const t = treatment(id)!; return `${t.name} from ${fee(t)}` }

  return (
    <section id="top" ref={section} className="relative h-[480svh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <Scene active={scene === 0} className="bg-lilac">
          <h1 className="absolute inset-x-5 top-[11svh] small:top-[13svh] small:text-[20vw] text-[23vw] leading-[0.9] sm:inset-x-10 sm:text-[19vw] wide:inset-x-16 wide:top-[37%] wide:flex wide:-translate-y-1/2 wide:justify-between wide:text-[8.6vw]">
            <span className="block">Molar</span> <span className="absolute top-[45svh] small:top-[41svh] right-0 block wide:static">&amp; Co</span>
          </h1>
          {/* Holds the place of the 3D tooth until that has loaded, in exactly the same pose and size */}
          {!live && (
            <picture>
              <source media={WIDE} srcSet="/images/tooth-wide.webp" />
              <img src="/images/tooth-phone.webp" alt="" fetchPriority="high" className="pointer-events-none absolute top-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2" />
            </picture>
          )}
          <div className="wrap absolute inset-x-0 bottom-0 flex flex-col gap-5 pb-22 small:gap-3 small:pb-18 sm:pb-16 wide:flex-row wide:items-end wide:justify-between wide:pb-14">
            <p className="max-w-[30ch] text-xl leading-snug small:text-base wide:text-2xl flat:max-w-[25ch] flat:text-base">Dentists in Jayanagar who show you the problem before they fix it.</p>
            <div className="flex items-center gap-5 whitespace-nowrap">
              <a href="#book" className="btn px-6 sm:px-8">Book a visit</a>
              <p className="text-lg max-[22rem]:hidden">Scroll to look inside</p>
            </div>
          </div>
        </Scene>

        <Scene shown={clip1} active={scene === 1} className="bg-plum text-white">
          <div className={words}>
            <div className="wide:max-w-[42%]">
              <h2 className="title">That red thing is the nerve</h2>
              <p className="mt-5 max-w-[38ch] text-xl text-white/85 small:mt-3 small:text-base flat:mt-2 flat:text-base">Once decay reaches it, the tooth starts aching on its own. A root canal takes the nerve out and lets you keep the tooth.</p>
              <button type="button" onClick={() => onBook({ treatment: 'rootcanal', note: '' })} className="btn btn-coral mt-7 max-[22rem]:px-5 small:mt-4 small:h-12 small:text-base flat:mt-3 flat:h-11 flat:text-base">{price('rootcanal')}</button>
            </div>
          </div>
        </Scene>

        <Scene shown={clip2} active={scene === 2} className="bg-silver">
          <div className={words}>
            <div className="wide:ml-auto wide:max-w-[42%]">
              <h2 className="title">And this is a new one</h2>
              <p className="mt-5 max-w-[38ch] text-xl small:mt-3 small:text-base flat:mt-2 flat:text-base">When a tooth can't be saved, a titanium screw becomes its root and a new crown sits on top. You brush it like the others.</p>
              <button type="button" onClick={() => onBook({ treatment: 'implant', note: '' })} className="btn mt-7 max-[22rem]:px-5 small:mt-4 small:h-12 small:text-base flat:mt-3 flat:h-11 flat:text-base">{price('implant')}</button>
            </div>
          </div>
        </Scene>

        <ToothCanvas progress={scrollYProgress} first={first} second={second} onReady={onReady} />
        <Line at={first} />
        <Line at={second} />
      </div>
    </section>
  )
}
