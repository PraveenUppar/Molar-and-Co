import Chat from '@/components/Chat'
import { clinic } from '@/content'

export default function Assistant() {
  return (
    <section id="assistant" className="scroll-mt-10 bg-plum py-24 text-white lg:py-36">
      <div className="wrap grid grid-cols-[minmax(0,1fr)] items-center gap-12 lg:grid-cols-[1fr_minmax(0,34rem)] lg:gap-24">
        <div>
          <h2 className="title">Toothache at 2 am? Text us.</h2>
          <p className="mt-6 max-w-[42ch] text-xl text-white/85">The assistant on our WhatsApp knows every price and every free slot, in English, <span lang="kn">ಕನ್ನಡ</span> and <span lang="hi">हिन्दी</span>. Medical questions go to a dentist, who gets back to you.</p>
          <a href={`https://wa.me/${clinic.whatsapp}`} target="_blank" rel="noreferrer" className="btn btn-coral mt-8">Open WhatsApp</a>
        </div>
        <div>
          <Chat />
          <p className="mt-4 text-base text-white/80">You are chatting with an AI assistant on a sample site. Please don't share real health details.</p>
        </div>
      </div>
    </section>
  )
}
