import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import CtaButton from '../../components/marketing/CtaButton'
import FeaturedDevice from '../../components/marketing/FeaturedDevice'
import { divisionDot } from '../../components/marketing/HomeSections'
import InquiryForm from '../../components/marketing/InquiryForm'
import AsciiField from '../../components/marketing/reel/AsciiField'
import BeforeAfter from '../../components/marketing/reel/BeforeAfter'
import WorkAccordion from '../../components/marketing/reel/WorkAccordion'
import { Container, SectionHeader, stagger } from '../../components/marketing/site'
import SystemDemonstrations from '../../components/marketing/SystemDemonstrations'
import { divisionByKey, divisions, nextStep, type DivisionKey } from '../../data/divisions'

// One page per division, in the order the brief sets: hero, introduction,
// service categories, problems, how it works, engagement options, FAQ, and
// the inquiry form. Technologies also shows the work and demos.
export default function DivisionPage({ division: key }: { division: DivisionKey }) {
  const division = divisionByKey(key)
  const { page } = division
  const others = divisions.filter((d) => d.key !== key)

  return (
    <>
      {/* 1. Hero */}
      <section aria-labelledby="division-title" className="on-ink relative overflow-hidden bg-band text-white">
        <div aria-hidden className="hero-ascii absolute inset-0 text-[#1d3a6e]">
          <AsciiField />
        </div>
        <div aria-hidden className="hero-glow pointer-events-none absolute inset-0" />
        <Container className="relative pb-16 pt-14 sm:pb-24 sm:pt-20">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-300">
            <span aria-hidden className={`h-2 w-2 rounded-full ${divisionDot[key]}`} />
            {division.number} — {division.name}
          </p>
          <h1 id="division-title" className="type-wide mt-6 max-w-[18ch] text-[clamp(2.4rem,6vw,4.6rem)] font-[790] leading-[0.98]">
            {page.headline}
          </h1>
          <p className="mt-6 max-w-[58ch] text-[1.1875rem] leading-relaxed text-slate-300">{page.lede}</p>
          <div className="mt-9 grid grid-cols-1 gap-3 sm:flex">
            <CtaButton onClick={scrollToForm}>
              Inquire Now
            </CtaButton>
            <CtaButton onClick={() => document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' })} variant="outline" surface="dark">
              See the services
            </CtaButton>
          </div>
        </Container>
      </section>

      {/* 2. Introduction */}
      <section aria-labelledby="division-intro" className="border-b border-line">
        <Container className="grid grid-cols-1 gap-8 py-16 sm:py-24 lg:grid-cols-12 lg:gap-10">
          <div data-reveal className="rise lg:col-span-5">
            <h2 id="division-intro" className="type-wide text-[2.6rem] font-[780] leading-none text-ink sm:text-[3.4rem]">
              {division.verb}
            </h2>
            <p className="mt-4 text-lg font-semibold text-ink">{division.tagline}</p>
          </div>
          <p data-reveal style={stagger({ i: 2 })} className="rise text-[1.125rem] leading-relaxed text-muted lg:col-span-6 lg:col-start-7">
            {page.intro}
          </p>
        </Container>
      </section>

      {/* 3. Service categories */}
      <section id="services" aria-labelledby="services-title" className="scroll-mt-16 bg-paper-deep">
        <Container className="py-16 sm:py-24">
          <SectionHeader title={<span id="services-title">Our services</span>} />
          <div className="mt-12 grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-8 lg:gap-10">
            {page.categories.map((category, col) => (
              <div key={category.name} data-reveal style={stagger({ col })}>
                <div aria-hidden className="relative h-0.5">
                  <div className="rule-draw absolute inset-0 bg-ink" />
                </div>
                <h3 className="rise type-wide pt-6 text-[1.5rem] font-[760] leading-tight text-ink" style={stagger({ i: 1 })}>
                  {category.name}
                </h3>
                <ul className="mt-5">
                  {category.services.map((service, i) => (
                    <li key={service.name} className="rise border-t border-line py-4" style={stagger({ i: i + 2 })}>
                      <h4 className="font-semibold text-ink">{service.name}</h4>
                      <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted">{service.description}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {key === 'technologies' && (
        <section aria-labelledby="compare-title" className="border-b border-line">
          <Container className="py-16 sm:py-24">
            <SectionHeader
              title={<span id="compare-title">What connected systems change</span>}
              lede="The same business, before and after its customers, leads and follow-ups run through one system."
            />
            <div data-reveal className="rise mt-10">
              <BeforeAfter />
            </div>
          </Container>
        </section>
      )}

      {/* 4. Problems we solve */}
      <section aria-labelledby="problems-title" className="border-b border-line">
        <Container className="grid grid-cols-1 gap-10 py-16 sm:py-24 lg:grid-cols-12 lg:gap-10">
          <SectionHeader className="lg:col-span-4" title={<span id="problems-title">Problems we solve</span>} lede="Sound familiar? These are the situations we are asked to fix most." />
          <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:col-span-7 lg:col-start-6">
            {page.problems.map((problem, i) => (
              <li key={problem} data-reveal style={stagger({ i })} className="rise flex gap-3 border-t border-line py-5 text-ink">
                <span aria-hidden className="mt-[0.55em] h-2 w-2 shrink-0 rounded-full bg-signal" />
                {problem}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 5. How it works */}
      <section aria-labelledby="steps-title" className="bg-paper-deep">
        <Container className="py-16 sm:py-24">
          <SectionHeader title={<span id="steps-title">{page.stepsTitle}</span>} />
          <ol className="mt-12 grid grid-cols-1 gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {page.steps.map((step, i) => (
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

      {key === 'technologies' && (
        <>
          <WorkAccordion />
          <SystemDemonstrations />
          <FeaturedDevice />
        </>
      )}

      {/* 6. Engagement options */}
      <section aria-labelledby="engage-title" className="border-b border-line">
        <Container className="py-16 sm:py-24">
          <SectionHeader title={<span id="engage-title">Ways to work with us</span>} />
          <ul className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {page.engagement.map((option, i) => (
              <li key={option.name} data-reveal style={stagger({ col: i })} className="rise rounded-md border border-line bg-surface p-6">
                <h3 className="type-wide text-xl font-[740] text-ink">{option.name}</h3>
                <p className="mt-2 leading-relaxed text-muted">{option.description}</p>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-muted">
            Need more than one division? See{' '}
            {others.map((d, i) => (
              <span key={d.key}>
                <Link to={d.path} className="font-medium text-vblue underline decoration-vblue/40 underline-offset-[5px] hover:decoration-vblue">
                  {d.name}
                </Link>
                {i === 0 ? ' and ' : '.'}
              </span>
            ))}
          </p>
        </Container>
      </section>

      {/* 7. FAQ */}
      <section aria-labelledby="faq-title" className="bg-paper-deep">
        <Container className="grid grid-cols-1 gap-10 py-16 sm:py-24 lg:grid-cols-12 lg:gap-10">
          <SectionHeader className="lg:col-span-4" title={<span id="faq-title">Frequently asked questions</span>} />
          <div className="lg:col-span-7 lg:col-start-6">
            {page.faq.map((item) => (
              <details key={item.q} className="faq group border-b border-line first:border-t">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-semibold text-ink">
                  {item.q}
                  <Plus aria-hidden size={20} className="faq-icon shrink-0 text-vblue" />
                </summary>
                <p className="max-w-[62ch] pb-5 leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      {/* 8. Inquiry form */}
      <section id="inquire" aria-labelledby="inquire-title" className="on-ink scroll-mt-16 bg-band text-white">
        <Container className="grid grid-cols-1 gap-12 py-16 sm:py-24 lg:grid-cols-12 lg:gap-10">
          <div data-reveal className="rise lg:col-span-5">
            <h2 id="inquire-title" className="type-wide text-[2.3rem] font-[780] uppercase leading-[0.98] sm:text-[3rem]">
              {nextStep.title}
            </h2>
            <div className="mt-6 space-y-3 text-[1.0625rem] leading-relaxed text-slate-300">
              {nextStep.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <p className="type-wide mt-8 text-lg font-[760] uppercase tracking-[0.08em] text-sky">{nextStep.motto}</p>
          </div>
          <div data-reveal style={stagger({ i: 2 })} className="rise lg:col-span-7">
            <div className="rounded-md bg-surface p-6 text-ink sm:p-8">
              <InquiryForm key={division.name} service={division.name} />
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}

function scrollToForm() {
  document.getElementById('inquire')?.scrollIntoView({ behavior: 'smooth' })
}
