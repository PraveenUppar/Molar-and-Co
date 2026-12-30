import { lazy, Suspense, useState } from 'react'
import { MotionConfig } from 'motion/react'
import SmoothScroll from '@/components/SmoothScroll'
import type { TreatmentId } from '@/content'
import { scrollTo } from '@/lib/scroll'
import Header from '@/sections/Header'
import Scan from '@/sections/Scan'
import Treatments from '@/sections/Treatments'
import People from '@/sections/People'
import Space from '@/sections/Space'
import Assistant from '@/sections/Assistant'
import Booking from '@/sections/Booking'
import FindUs from '@/sections/Visit'
import Footer from '@/sections/Footer'
import MobileBar from '@/sections/MobileBar'

// The staff dashboard is loaded only when it is opened, so patients never download it.
const Staff = lazy(() => import('@/staff/Staff'))

/** What a visitor has asked for so far: filled by a dentist's button or the fee list, sent by the form. */
export type Visit = { treatment: TreatmentId; note: string }

export default function App() {
  return location.pathname.startsWith('/staff')
    ? <Suspense fallback={<div className="min-h-dvh bg-mist" />}><Staff /></Suspense>
    : <Site />
}

function Site() {
  const [visit, setVisit] = useState<Visit>({ treatment: 'checkup', note: '' })
  function book(v: Visit) {
    setVisit(v)
    const form = document.getElementById('book')
    if (form) scrollTo(form)
  }
  return (
    <MotionConfig reducedMotion="user">
      <SmoothScroll />
      <a href="#book" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-white focus:p-3">Skip to booking</a>
      <Header />
      <main>
        <Scan onBook={book} />
        <Treatments onBook={book} />
        <People onBook={book} />
        <Space />
        <Assistant />
        <Booking visit={visit} onVisit={setVisit} />
        <FindUs />
      </main>
      <Footer />
      <MobileBar />
    </MotionConfig>
  )
}
