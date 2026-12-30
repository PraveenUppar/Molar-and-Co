import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import Photo from '@/components/Photo'

/** The clinic photo opens from a rounded window to the full width of the screen. */
export default function Space() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const clipPath = useTransform(scrollYProgress, [0.12, 0.48], ['inset(9% 14% 9% 14% round 3rem)', 'inset(0% 0% 0% 0% round 0rem)'])
  const scale = useTransform(scrollYProgress, [0, 1], [1.16, 1])
  return (
    <section ref={ref} aria-label="The clinic" className="pt-24 lg:pt-36">
      <div className="wrap flex flex-wrap items-end justify-between gap-6 pb-10">
        <h2 className="title max-w-[13ch]">Quiet rooms, closed doors</h2>
        <p className="max-w-[40ch] text-xl text-muted-foreground">You won't hear anyone else's drill from the waiting room. Instruments are steam-sterilised, and we open the pack in front of you.</p>
      </div>
      <motion.div style={{ clipPath }} className="h-[70svh] overflow-hidden lg:h-[100svh]">
        <motion.div style={{ scale }} className="h-full"><Photo name="space-reception" alt="The reception, with a curved white desk and soft daylight" className="h-full w-full object-cover" /></motion.div>
      </motion.div>
    </section>
  )
}
