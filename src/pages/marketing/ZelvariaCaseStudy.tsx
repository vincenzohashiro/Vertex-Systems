import CtaButton from '../../components/marketing/CtaButton'
import { BackLink, Container, SectionHeader, stagger } from '../../components/marketing/site'
import { flagshipProject, inquiryPath } from '../../data/marketing'
import { assetPath } from '../../lib/assetPath'

const paymentFlow = ['Customer', 'Purchase', 'PayMongo', 'Application', 'Database and account state']

export default function ZelvariaCaseStudy() {
  const facts = [
    { term: 'Type', value: 'Our own project' },
    { term: 'Status', value: 'Live' },
    { term: 'Stack', value: 'Supabase, PostgreSQL, PayMongo, Discord, VPS, game host' },
  ]

  return (
    <>
      <section aria-labelledby="zv-title" className="border-b border-line">
        <Container className="pb-16 pt-12">
          <BackLink to="/">All work</BackLink>
          <h1 id="zv-title" className="type-wide mt-8 text-[clamp(2.75rem,7vw,5.5rem)] font-[780] leading-[0.95]">
            {flagshipProject.title}
          </h1>
          <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <p className="max-w-[56ch] text-[1.1875rem] leading-relaxed text-muted">{flagshipProject.tagline}</p>
              <p className="mt-4 max-w-[56ch] text-[1.0625rem] leading-relaxed text-muted">{flagshipProject.description}</p>
              <CtaButton href={flagshipProject.url} className="mt-8">
                Visit the live site
              </CtaButton>
            </div>
            <dl className="lg:col-span-4 lg:col-start-9">
              {facts.map((fact) => (
                <div key={fact.term} className="grid grid-cols-[5rem_1fr] gap-3 border-t border-line py-3 text-[0.9375rem]">
                  <dt className="text-muted">{fact.term}</dt>
                  <dd className="text-ink">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Container>
      </section>

      {flagshipProject.screenshot && (
        <section aria-label="Screenshot" className="on-ink bg-band">
          <Container className="py-16">
            <img
              src={assetPath(flagshipProject.screenshot)}
              alt="Zelvaria home page"
              className="w-full rounded-[4px] border border-white/10"
              loading="lazy"
            />
            <p className="mt-3 text-sm text-slate-400">The public landing page. Everything behind it is below.</p>
          </Container>
        </section>
      )}

      <section aria-labelledby="zv-role">
        <Container className="grid grid-cols-1 gap-12 py-24 lg:grid-cols-12 lg:gap-10">
          <SectionHeader className="lg:col-span-5" title={<span id="zv-role">What we built, and why</span>} />
          <div data-reveal className="rise max-w-[60ch] space-y-4 text-[1.0625rem] leading-relaxed text-muted lg:col-span-7">
            <p>{flagshipProject.role}</p>
            <p>{flagshipProject.whyItMatters}</p>
          </div>
        </Container>
      </section>

      <section aria-labelledby="zv-arch" className="border-t border-line bg-paper-deep">
        <Container className="py-24">
          <SectionHeader
            title={<span id="zv-arch">How a new player gets in</span>}
            lede="From the first visit to a linked game account, each step is handled by the platform."
          />
          <ol className="mt-12">
            {flagshipProject.architecture.map((step, i) => (
              <li key={step} data-reveal className="rise grid grid-cols-[3rem_1fr] items-baseline border-t border-line py-4">
                <span className="type-narrow text-2xl font-[600] text-vblue">{i + 1}</span>
                <span className="text-lg text-ink">{step}</span>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section aria-labelledby="zv-int" className="border-t border-line">
        <Container className="py-24">
          <SectionHeader title={<span id="zv-int">What it connects to</span>} />
          <dl className="mt-12 grid grid-cols-1 gap-x-10 md:grid-cols-2">
            {flagshipProject.integrations.map((node, i) => (
              <div key={node.title} data-reveal style={stagger({ i: i % 2 })} className="rise border-t border-line py-6">
                <dt className="text-lg font-semibold text-ink">{node.title}</dt>
                <dd className="mt-1.5 text-muted">{node.description}</dd>
              </div>
            ))}
          </dl>

          <h3 className="mt-16 text-lg font-semibold text-ink">A purchase, end to end</h3>
          <ol data-reveal className="mt-4 flex flex-wrap gap-x-2 gap-y-2 text-ink">
            {paymentFlow.map((step, i) => (
              <li key={step} style={stagger({ i: i * 2 })} className="rise flex items-center gap-2">
                <span className="rounded-[4px] border border-line bg-surface px-3 py-2 text-sm">{step}</span>
                {i < paymentFlow.length - 1 && (
                  <span aria-hidden className="text-vblue">
                    ›
                  </span>
                )}
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="border-t border-line">
        <Container className="flex flex-col items-start justify-between gap-8 py-20 lg:flex-row lg:items-end">
          <div>
            <h2 className="type-wide text-[2.1rem] font-[760] leading-[1.02] sm:text-[2.6rem]">Need more than a website?</h2>
            <p className="mt-3 max-w-[52ch] text-[1.0625rem] text-muted">
              We build the database, payments and integrations behind it too.
            </p>
          </div>
          <CtaButton to={inquiryPath('Custom software')}>
            Discuss your project
          </CtaButton>
        </Container>
      </section>
    </>
  )
}
