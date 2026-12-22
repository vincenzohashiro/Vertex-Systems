import { nextStep } from '../../data/divisions'
import { inquiryPath } from '../../data/marketing'
import VenomButton from './reel/VenomButton'
import { Container, stagger } from './site'

/** The closing call to action at the end of Home and About. */
export default function NextStep() {
  return (
    <section aria-labelledby="next-title" className="on-ink relative overflow-hidden bg-band text-white">
      <div aria-hidden className="hero-glow pointer-events-none absolute inset-0" />
      <Container className="relative grid grid-cols-1 gap-10 py-16 sm:py-24 lg:grid-cols-12 lg:items-end">
        <div data-reveal className="rise lg:col-span-7">
          <h2 id="next-title" className="type-wide text-[2.4rem] font-[780] uppercase leading-[0.98] sm:text-[3.4rem]">
            {nextStep.title}
          </h2>
          <div className="mt-6 max-w-[56ch] space-y-3 text-[1.0625rem] leading-relaxed text-slate-300">
            {nextStep.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
        <div data-reveal style={stagger({ i: 2 })} className="rise lg:col-span-4 lg:col-start-9 lg:text-right">
          <p className="type-wide text-lg font-[760] uppercase tracking-[0.08em] text-sky">{nextStep.motto}</p>
          <div className="mt-5 grid grid-cols-1 sm:inline-flex">
            <VenomButton to={inquiryPath()}>Inquire Now</VenomButton>
          </div>
        </div>
      </Container>
    </section>
  )
}
