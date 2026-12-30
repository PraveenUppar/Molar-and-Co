import { useEffect } from 'react'
import { gsap } from 'gsap'
import Lenis from 'lenis'
import { setLenis } from '@/lib/scroll'

/** Lenis smooth scrolling on the GSAP ticker. Skipped for reduced motion. */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ lerp: 0.1, anchors: true })
    setLenis(lenis)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
      setLenis(null)
    }
  }, [])
  return null
}
