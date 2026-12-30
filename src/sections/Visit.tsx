import { Accordion } from '@base-ui/react/accordion'
import { Plus } from 'lucide-react'
import Photo from '@/components/Photo'
import { clinic, faqs } from '@/content'

export default function Visit() {
  return (
    <section id="visit" className="scroll-mt-10 py-24 lg:py-36">
      <div className="wrap grid gap-14 lg:grid-cols-2 lg:gap-24">
        <div>
          <Photo name="space-room" alt="A quiet treatment room with one chair" sizes="(min-width: 64rem) 45vw, 100vw" className="aspect-[4/3] w-full max-w-[90svh] rounded-[2rem] lg:max-w-none object-cover" />
          <h2 className="mt-10 text-4xl">Finding us</h2>
          <p className="mt-4 max-w-[34ch] text-xl">{clinic.address}. {clinic.landmark}.</p>
          <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-8 text-xl">
            <dt>Mon to Sat</dt><dd className="font-semibold">10 am to 7 pm</dd>
            <dt>Lunch</dt><dd>1:30 to 2:30 pm</dd>
            <dt>Sunday</dt><dd>Closed</dd>
          </dl>
          <p className="mt-5 text-xl">{clinic.parking}.</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
            <a href={clinic.map} target="_blank" rel="noopener" className="btn">Open the map</a>
            <a href={'tel:' + clinic.phone.replace(/\s/g, '')} className="py-2 text-xl font-medium underline underline-offset-4">{clinic.phone}</a>
          </div>
        </div>
        <div>
          <h2 className="title">Asked at the desk</h2>
          <Accordion.Root defaultValue={[faqs[0].q]} className="mt-8 border-t border-ink/25">
            {faqs.map((f) => (
              <Accordion.Item key={f.q} value={f.q} className="border-b border-ink/25">
                <Accordion.Header>
                  <Accordion.Trigger className="group flex w-full cursor-pointer items-center justify-between gap-4 py-6 text-left text-xl leading-snug lg:text-2xl">
                    {f.q}<Plus className="size-6 shrink-0 transition-transform group-data-[panel-open]:rotate-45" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Panel className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-300 data-[ending-style]:h-0 data-[starting-style]:h-0">
                  <p className="max-w-[48ch] pb-7 text-xl text-muted-foreground">{f.a}</p>
                </Accordion.Panel>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </div>
      </div>
    </section>
  )
}
