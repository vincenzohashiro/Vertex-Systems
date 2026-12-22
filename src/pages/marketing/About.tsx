import AboutTeam from '../../components/marketing/AboutTeam'
import { divisionDot } from '../../components/marketing/HomeSections'
import NextStep from '../../components/marketing/NextStep'
import { Container, stagger } from '../../components/marketing/site'
import { about, divisions } from '../../data/divisions'
import { industries } from '../../data/marketing'
import { Link } from 'react-router-dom'

export default function About() {
  return (
    <>
      <section aria-labelledby="about-page-title" className="on-ink relative overflow-hidden bg-band text-white">
        <div aria-hidden className="hero-glow pointer-events-none absolute inset-0" />
        <Container className="relative grid grid-cols-1 gap-10 pb-16 pt-14 sm:pb-24 sm:pt-20 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h1 id="about-page-title" className="type-wide text-[clamp(2.5rem,6vw,4.6rem)] font-[790] leading-[0.98]">
              {about.title}
            </h1>
            <p className="mt-6 max-w-[44ch] text-[1.25rem] font-semibold leading-snug">{about.paragraphs[0]}</p>
          </div>
          <div className="space-y-4 text-[1.0625rem] leading-relaxed text-slate-300 lg:col-span-5 lg:col-start-8 lg:pt-3">
            {about.paragraphs.slice(1).map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </Container>
      </section>

      <section aria-label="Mission, vision and philosophy" className="border-b border-line">
        <Container className="grid grid-cols-1 gap-12 py-16 sm:py-24 md:grid-cols-3 md:gap-8 lg:gap-10">
          {[
            { title: 'Our Mission', body: about.mission },
            { title: 'Our Vision', body: about.vision },
            { title: 'Our Philosophy', body: about.philosophy.text, motto: about.philosophy.motto },
          ].map((block, col) => (
            <div key={block.title} data-reveal style={stagger({ col })}>
              <div aria-hidden className="rule-draw h-0.5 bg-ink" />
              <div className="rise pt-6" style={stagger({ i: 1 })}>
                <h2 className="type-wide text-[1.6rem] font-[760] text-ink">{block.title}</h2>
                {block.motto && <p className="type-wide mt-3 font-[760] uppercase tracking-[0.08em] text-vblue">{block.motto}</p>}
                <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">{block.body}</p>
              </div>
            </div>
          ))}
        </Container>
      </section>

      <section aria-labelledby="about-divisions" className="bg-paper-deep">
        <Container className="py-16 sm:py-24">
          <h2 id="about-divisions" className="type-wide text-[2.1rem] font-[760] leading-[1.04] text-ink sm:text-[2.6rem]">
            Three specialized divisions
          </h2>
          <ul className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {divisions.map((d, i) => (
              <li key={d.key} data-reveal style={stagger({ col: i })} className="rise">
                <Link to={d.path} className="group block h-full rounded-md border border-line bg-surface p-6 transition-colors hover:border-vblue">
                  <p className="flex items-center gap-2 text-sm font-semibold text-muted">
                    <span aria-hidden className={`h-2 w-2 rounded-full ${divisionDot[d.key]}`} />
                    {d.number} — {d.name}
                  </p>
                  <p className="type-wide mt-3 text-2xl font-[780] text-ink group-hover:text-vblue">{d.verb}</p>
                  <p className="mt-2 text-muted">{d.tagline}</p>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <AboutTeam />

      <section aria-labelledby="industries-title" className="border-t border-line">
        <Container className="grid grid-cols-1 gap-12 py-16 sm:py-24 lg:grid-cols-12 lg:gap-10">
          <div data-reveal className="rise lg:col-span-4">
            <h2 id="industries-title" className="type-wide text-[2.1rem] font-[760] leading-[1.02] text-ink sm:text-[2.6rem]">
              Who we work with
            </h2>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
              Small and medium-sized enterprises, and established businesses ready to modernize how they operate.
            </p>
          </div>
          <dl className="lg:col-span-7 lg:col-start-6">
            {industries.map((industry, i) => (
              <div key={industry.name} data-reveal style={stagger({ i })} className="rise border-b border-line py-5 first:border-t">
                <dt className="text-lg font-semibold text-ink">{industry.name}</dt>
                <dd className="mt-1 text-muted">{industry.need}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      <NextStep />
    </>
  )
}
