import { processSteps } from '../../data/marketing'
import { Container, SectionHeader, stagger } from './site'

// A real sequence, so the steps are numbered.
export default function HowWeWork() {
  return (
    <section id="process" aria-labelledby="process-title" className="scroll-mt-16 border-t border-line bg-paper-deep">
      <Container className="py-16 sm:py-24">
        <SectionHeader
          title={<span id="process-title">How a project runs</span>}
          lede="We start with how your business works, not with a product to sell you."
        />
        <ol className="mt-14 grid grid-cols-1 gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {processSteps.map((step, i) => (
            <li key={step.step} data-reveal style={stagger({ col: i % 3 })}>
              <div aria-hidden className="rule-draw mb-5 h-0.5 bg-ink" />
              <div className="rise" style={stagger({ i: 1 })}>
                <p className="type-narrow text-[2.5rem] font-[600] leading-none text-vblue">{i + 1}</p>
                <h3 className="mt-4 text-lg font-semibold text-ink">{step.step}</h3>
                <p className="mt-1.5 max-w-[38ch] text-muted">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  )
}
