import { useEffect, useState } from 'react'
import { clinic } from '@/content'
import { cn } from '@/lib/utils'

const nav = [['#treatments', 'Treatments'], ['#people', 'People'], ['#assistant', 'Ask us'], ['#visit', 'Find us']]

export default function Header() {
  // The middle scene of the opening is dark, so the header turns white while it passes
  const [place, setPlace] = useState<'light' | 'dark' | 'page'>('light')
  useEffect(() => {
    const read = () => {
      const top = document.getElementById('top')
      if (!top) return
      const p = (window.scrollY - top.offsetTop) / (top.offsetHeight - window.innerHeight)
      setPlace(window.scrollY > top.offsetTop + top.offsetHeight - 80 ? 'page' : p > 0.135 && p < 0.6 ? 'dark' : 'light')
    }
    read()
    window.addEventListener('scroll', read, { passive: true })
    return () => window.removeEventListener('scroll', read)
  }, [])

  return (
    <>
      <p className="relative z-20 h-14 bg-ink px-5 pt-2 text-center text-base leading-tight text-white sm:h-9">
        Sample website. {clinic.name} is not a real clinic.{' '}
        <a className="font-medium whitespace-nowrap text-coral underline underline-offset-4" href="#makers">Want one like this?</a>
      </p>
      <header className={cn('sticky top-0 z-30 -mb-18 h-18 transition-colors duration-300', place === 'dark' && 'text-white', place === 'page' && 'bg-background')}>
        <div className="wrap flex h-full items-center justify-between">
          <a href="#top" className="display text-xl">{clinic.name}</a>
          <nav aria-label="Main" className="hidden items-center gap-9 md:flex">
            {nav.map(([href, label]) => <a key={href} href={href} className="py-2 underline-offset-8 hover:underline">{label}</a>)}
            <a href="#book" className={cn('btn h-11 px-5 text-base', place === 'dark' && 'btn-coral')}>Book a visit</a>
          </nav>
        </div>
      </header>
    </>
  )
}
