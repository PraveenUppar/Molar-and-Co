import { clinic, makers, makersEmail } from '@/content'

export default function Footer() {
  return (
    <footer id="makers" className="overflow-hidden bg-ink pt-20 pb-28 text-white md:pb-10">
      <div className="wrap grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="text-4xl lg:text-5xl">Want this for your clinic?</h2>
          <p className="mt-5 max-w-[42ch] text-xl text-white/80">We build the site around your dentists and prices, and set up the WhatsApp assistant.</p>
        </div>
        <ul className="grid content-start gap-1 text-xl lg:justify-self-end">
          {makers.map((m) => <li key={m.name}>{m.name} <a href={'tel:' + m.phone.replace(/\s/g, '')} className="inline-block py-1.5 font-semibold tabular-nums underline underline-offset-4 hover:text-coral">{m.phone}</a></li>)}
          <li><a href={`mailto:${makersEmail}`} className="inline-block py-1.5 font-semibold break-all underline underline-offset-4 hover:text-coral">{makersEmail}</a></li>
        </ul>
      </div>
      <p aria-hidden="true" className="display mt-16 px-5 text-center text-[13.6vw] leading-none whitespace-nowrap text-coral">{clinic.name}</p>
      <p className="wrap mt-10 text-base text-white/75">{clinic.name} is a made-up clinic. The dentists and prices are examples. The booking and the assistant work.</p>
    </footer>
  )
}
