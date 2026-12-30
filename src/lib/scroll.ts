import type Lenis from 'lenis'

let lenis: Lenis | null = null
export const setLenis = (l: Lenis | null) => { lenis = l }

/** Scroll to an element or a page position, through Lenis when it is running. */
export function scrollTo(target: HTMLElement | number) {
  if (lenis) lenis.scrollTo(target, { duration: 1.4 })
  else if (typeof target === 'number') window.scrollTo(0, target)
  else target.scrollIntoView()
}
