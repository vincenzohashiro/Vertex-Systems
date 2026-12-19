import { inquiryFacts } from '../../data/marketing'
import { assetPath } from '../../lib/assetPath'
import InquiryForm from './InquiryForm'
import { Container, stagger } from './site'

export default function ContactForm() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="on-ink scroll-mt-16 bg-band text-white">
      <Container className="grid grid-cols-1 gap-14 py-16 sm:py-24 lg:grid-cols-12 lg:gap-10">
        <div data-reveal className="rise lg:col-span-5">
          {/* The PNG has wide white margins; scaling inside a clipped card trims them. */}
          <div className="mb-10 w-fit overflow-hidden rounded-md bg-white">
            <img
              src={assetPath('/vertex-logo-full.png')}
              alt="Vertex Systems"
              width={1536}
              height={1024}
              className="aspect-[3/2] h-auto w-64 max-w-none scale-[1.45] object-contain"
            />
          </div>
          <h2 id="contact-title" className="type-wide text-[2.4rem] font-[760] leading-[1] sm:text-[3.1rem]">
            Discuss your project.
          </h2>
          <p className="mt-6 max-w-[44ch] text-[1.0625rem] leading-relaxed text-slate-300">
            Tell us what slows your business down, or what you want to build. A few sentences is enough.
          </p>
          <ul className="mt-8 space-y-3">
            {inquiryFacts.map((fact) => (
              <li key={fact} className="flex gap-3 text-slate-300">
                <span aria-hidden className="mt-[0.6em] h-[7px] w-[7px] shrink-0 rounded-full bg-signal" />
                {fact}
              </li>
            ))}
          </ul>
        </div>

        <div data-reveal style={stagger({ i: 2 })} className="rise lg:col-span-6 lg:col-start-7">
          <div className="rounded-md bg-surface p-6 text-ink sm:p-8">
            <InquiryForm />
          </div>
        </div>
      </Container>
    </section>
  )
}
