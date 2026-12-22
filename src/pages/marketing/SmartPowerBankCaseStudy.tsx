import CtaButton from '../../components/marketing/CtaButton'
import DeviceSimulator from '../../components/marketing/DeviceSimulator'
import { BackLink, Container, SectionHeader, stagger, StatusLight } from '../../components/marketing/site'
import { inquiryPath, powerBank } from '../../data/marketing'

const milestoneState = {
  done: { label: 'Done', dot: 'bg-vblue border-vblue' },
  current: { label: 'In progress', dot: 'bg-signal border-signal' },
  next: { label: 'Coming up', dot: 'bg-paper border-line' },
} as const

export default function SmartPowerBankCaseStudy() {
  const facts = [
    { term: 'Client', value: powerBank.client },
    { term: 'Status', value: <StatusLight>{powerBank.status}</StatusLight> },
    { term: 'Delivery', value: powerBank.delivery },
    { term: 'We build', value: powerBank.ourPart },
  ]

  return (
    <>
      {/* Intro */}
      <section aria-labelledby="pb-title" className="border-b border-line">
        <Container className="pb-16 pt-12">
          <BackLink to="/">All work</BackLink>
          <h1 id="pb-title" className="type-wide mt-8 max-w-[12ch] text-[clamp(2.75rem,7vw,5.5rem)] font-[780] leading-[0.95]">
            {powerBank.title}
          </h1>
          <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
            <p className="max-w-[56ch] text-[1.1875rem] leading-relaxed text-muted lg:col-span-7">{powerBank.summary}</p>
            <dl className="lg:col-span-4 lg:col-start-9">
              {facts.map((fact) => (
                <div key={fact.term} className="grid grid-cols-[6rem_1fr] gap-3 border-t border-line py-3 text-[0.9375rem]">
                  <dt className="text-muted">{fact.term}</dt>
                  <dd className="text-ink">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Container>
      </section>

      {/* Try it */}
      <section aria-labelledby="pb-try" className="on-ink bg-band text-white">
        <Container className="py-14 sm:py-20">
          <SectionHeader
            onInk
            title={<span id="pb-try">Try the logic</span>}
            lede="This runs the same rules as the device firmware, in your browser. Move the batteries, change the limit, or simulate a fall."
          />
          <div className="mt-12">
            <DeviceSimulator />
          </div>
        </Container>
      </section>

      {/* Features */}
      <section aria-labelledby="pb-features">
        <Container className="py-16 sm:py-24">
          <SectionHeader title={<span id="pb-features">What it does</span>} lede="Eight features, agreed with the client up front." />
          <dl className="mt-12 grid grid-cols-1 gap-x-10 md:grid-cols-2">
            {powerBank.features.map((feature, i) => (
              <div key={feature.name} data-reveal style={stagger({ i: i % 2 })} className="rise border-t border-line py-6">
                <dt className="text-lg font-semibold text-ink">{feature.name}</dt>
                <dd className="mt-1.5 max-w-[52ch] leading-relaxed text-muted">{feature.description}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {/* How it's connected */}
      <section aria-labelledby="pb-chain" className="border-t border-line bg-paper-deep">
        <Container className="py-16 sm:py-24">
          <SectionHeader
            title={<span id="pb-chain">From a fall to a text message</span>}
            lede="Every layer of this is ours: the circuit, the code on the chip, the radio link, the app and the alert."
          />
          <ol data-reveal className="relative mt-14 grid grid-cols-1 lg:grid-cols-5">
            <div aria-hidden className="rule-draw absolute left-[5px] top-[5px] hidden h-px w-[80%] bg-vblue lg:block" />
            {powerBank.chain.map((step, i) => (
              <li key={step.layer} style={stagger({ i: i * 2 })} className={`relative pl-8 lg:pl-0 lg:pr-6 ${i < powerBank.chain.length - 1 ? 'pb-7 lg:pb-0' : ''}`}>
                {i < powerBank.chain.length - 1 && (
                  <span aria-hidden className="rule-draw-y absolute bottom-[-5px] left-[5px] top-[16px] w-px bg-vblue lg:hidden" />
                )}
                <span aria-hidden className="rise absolute left-0 top-[5px] z-10 block h-[11px] w-[11px] rounded-full bg-vblue lg:static lg:mb-5" />
                <p className="rise font-semibold text-ink">{step.layer}</p>
                <p className="rise mt-1 max-w-[30ch] text-sm leading-snug text-muted">{step.detail}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Detection + hardware */}
      <section aria-labelledby="pb-detect" className="border-t border-line">
        <Container className="grid grid-cols-1 gap-16 py-16 sm:py-24 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <SectionHeader title={<span id="pb-detect">Telling a fall from a bump</span>} />
            <div data-reveal className="rise mt-6 max-w-[58ch] space-y-4 text-[1.0625rem] leading-relaxed text-muted">
              <p>
                A bag dropped on a table and a person falling both make a spike on the motion sensor. What differs is
                what happens next. The first version of the firmware looks for a spike above 3 g followed by five
                seconds of near-stillness, and ignores it if the movement carries on.
              </p>
              <p>
                For the final version we record real motion from the assembled device (walking, drops, falls) and train
                a small model on it. The model is exported to C and runs on the ESP32 itself, so detection works with no
                internet connection. If the model doesn’t beat the rules on the recordings, the rules stay.
              </p>
            </div>
          </div>
          <div className="lg:col-span-4 lg:col-start-9">
            <h2 className="type-wide text-[1.5rem] font-[740] text-ink">Inside the device</h2>
            <ul data-reveal className="mt-6">
              {powerBank.hardware.map((part, i) => (
                <li key={part} style={stagger({ i })} className="rise border-t border-line py-3 text-ink last:border-b">
                  {part}
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* Progress */}
      <section aria-labelledby="pb-progress" className="border-t border-line bg-paper-deep">
        <Container className="py-16 sm:py-24">
          <SectionHeader
            title={<span id="pb-progress">Where it stands</span>}
            lede="Delivered in milestones, each with proof the client can check: videos of every part passing its test, then a working build."
          />
          <ol className="mt-12">
            {powerBank.milestones.map((m) => {
              const state = milestoneState[m.state]
              return (
                <li key={m.title} data-reveal className="rise grid grid-cols-[1.25rem_5rem_1fr] gap-x-4 border-t border-line py-6 sm:grid-cols-[1.25rem_7rem_1fr_8rem]">
                  <span aria-hidden className={`mt-1.5 block h-[11px] w-[11px] rounded-full border-2 ${state.dot}`} />
                  <span className="type-narrow text-lg font-[600] text-ink">{m.date}</span>
                  <div>
                    <p className="font-semibold text-ink">{m.title}</p>
                    <p className="mt-1 max-w-[60ch] text-muted">{m.detail}</p>
                  </div>
                  <span className="col-start-3 mt-2 text-sm text-muted sm:col-start-auto sm:mt-0 sm:text-right">{state.label}</span>
                </li>
              )
            })}
          </ol>
        </Container>
      </section>

      {/* CTA */}
      <section className="border-t border-line">
        <Container className="flex flex-col items-start justify-between gap-8 py-14 sm:py-20 lg:flex-row lg:items-end">
          <div>
            <h2 className="type-wide text-[2.1rem] font-[760] leading-[1.02] sm:text-[2.6rem]">Have a device in mind?</h2>
            <p className="mt-3 max-w-[52ch] text-[1.0625rem] text-muted">
              We take hardware ideas from a parts list to a working device with its own app.
            </p>
          </div>
          <CtaButton to={inquiryPath('Vertex Technologies')}>
            Discuss your project
          </CtaButton>
        </Container>
      </section>
    </>
  )
}
