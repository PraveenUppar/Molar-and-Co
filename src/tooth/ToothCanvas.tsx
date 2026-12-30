import { useEffect, useRef } from 'react'
import type { MotionValue } from 'motion/react'

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

// Asked for as soon as this file runs, before React draws anything. Not sooner: fetched alongside
// the page's own code, it made the first words appear later. The staff dashboard never needs it.
const loading = location.pathname.startsWith('/staff') ? null : import('./scene')
loading?.catch(() => {}) // a failure is reported below, where it is used

type Props = { progress: MotionValue<number>; first: MotionValue<number>; second: MotionValue<number>; onReady: () => void }

/**
 * The 3D tooth. Its code loads after the page, and it only draws while it is on screen.
 * Its first frame matches the stills in public/images (tooth-wide, tooth-phone): change the
 * starting pose, light or shape and those need rendering again.
 */
export default function ToothCanvas({ progress, first, second, onReady }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let stop = () => {}
    let gone = false

    loading?.then(({ createTooth }) => {
      if (gone) return
      const tooth = createTooth(canvas, window.innerWidth < 768 ? 0.044 : 0.034)
      let frame = 0, visible = true, shown = false, turn = 0, before = performance.now(), smoothed = progress.get()

      const draw = (now: number) => {
        frame = visible ? requestAnimationFrame(draw) : 0
        const passed = Math.min(50, now - before)
        before = now
        if (!calm) turn += passed * 0.0007
        smoothed = calm ? progress.get() : mix(smoothed, progress.get(), 1 - Math.exp(-passed / 90))
        const wide = canvas.clientWidth >= 1024
        const s2 = ease(0.12, 0.42, smoothed), s3 = ease(0.58, 0.88, smoothed)
        tooth.resize(canvas.clientWidth, canvas.clientHeight)
        tooth.draw({
          // Turns half way round per scan, and always stops with both roots showing
          rotation: 0.55 + Math.sin(turn) * 0.28 + s2 * (Math.PI - 0.4) + s3 * (Math.PI + 0.3),
          tilt: mix(0.3, 0.08, s2) + 0.06 * s3,
          scale: wide ? 0.98 : 0.56,
          // On wide screens the tooth makes room for the words: right for the second scene, left for the third
          x: wide ? 1.3 * s2 - 2.6 * s3 : 0,
          y: wide ? 0.42 : 0.74,
          first: first.get(), second: second.get(),
        })
        if (!shown) { shown = true; onReady() }
      }
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting
        if (visible && !frame) { before = performance.now(); frame = requestAnimationFrame(draw) }
      })
      io.observe(canvas)
      frame = requestAnimationFrame(draw)
      stop = () => { cancelAnimationFrame(frame); visible = false; io.disconnect(); tooth.dispose() }
    }).catch((e) => console.warn('The 3D tooth could not start:', e)) // the words and colours still work without it

    return () => { gone = true; stop() }
  }, [progress, first, second, onReady])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
}
