import CtaButton from './CtaButton'
import { useGoToSection } from './navigation'
import { Container } from './site'
import SystemTrace from './SystemTrace'

export default function Hero() {
  const goToSection = useGoToSection()

  return (
    <section aria-labelledby="hero-title" className="border-b border-line">
      <Container className="pb-20 pt-16 sm:pt-24">
        <h1
          id="hero-title"
          className="type-wide max-w-[14ch] text-[clamp(2.75rem,7.4vw,6rem)] font-[780] leading-[0.94] text-ink"
        >
          From the circuit board to the customer’s browser.
        </h1>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <p className="max-w-[54ch] text-[1.1875rem] leading-relaxed text-muted lg:col-span-7">
            Vertex Systems is a two-person studio in the Philippines. We build websites, business software and connected
            devices, and we wire them together, so one team understands the whole system.
          </p>
          <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
            <CtaButton onClick={() => goToSection('contact')}>Start a project</CtaButton>
            <CtaButton onClick={() => goToSection('work')} variant="outline">
              See the work
            </CtaButton>
          </div>
        </div>

        <div className="mt-20">
          <SystemTrace />
        </div>
      </Container>
    </section>
  )
}
