import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { divisionByKey, divisions, integrated, introduction, whyVertex, type DivisionKey } from '../../data/divisions'
import ExplodedSystem from './reel/ExplodedSystem'
import { Container, SectionHeader, stagger } from './site'

/** Colour marker per division, used wherever divisions are tagged. */
export const divisionDot: Record<DivisionKey, string> = {
  technologies: 'bg-vblue',
  operations: 'bg-emerald-500',
  marketing: 'bg-signal',
}

export function DivisionTag({ division }: { division: DivisionKey }) {
  const d = divisionByKey(division)
  return (
    <Link
      to={d.path}
      className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-sm font-medium text-ink transition-colors hover:border-vblue"
    >
      <span aria-hidden className={`h-2 w-2 rounded-full ${divisionDot[division]}`} />
      {d.short}
    </Link>
  )
}

export function Introduction() {
  return (
    <section aria-labelledby="intro-title" className="border-b border-line">
      <Container className="grid grid-cols-1 gap-8 py-16 sm:py-24 lg:grid-cols-12 lg:gap-10">
        <h2
          id="intro-title"
          data-reveal
          className="rise type-wide text-[2.1rem] font-[760] leading-[1.04] text-ink sm:text-[2.8rem] lg:col-span-6"
        >
          {introduction.title}
        </h2>
        <div data-reveal style={stagger({ i: 2 })} className="rise space-y-4 text-[1.0625rem] leading-relaxed text-muted lg:col-span-5 lg:col-start-8">
          {introduction.paragraphs.map((p, i) => (
            <p key={p} className={i === 1 ? 'font-semibold text-ink' : ''}>
              {p}
            </p>
          ))}
        </div>
      </Container>
    </section>
  )
}

export function Divisions() {
  return (
    <section id="divisions" aria-labelledby="divisions-title" className="scroll-mt-16 bg-paper-deep">
      <Container className="py-16 sm:py-24">
        <SectionHeader title={<span id="divisions-title">Three Divisions</span>} lede="Engage one division, or combine them." />

        <div className="mt-12 grid grid-cols-1 gap-14 md:grid-cols-3 md:gap-8 lg:gap-10">
          {divisions.map((division, col) => (
            <article key={division.key} data-reveal style={stagger({ col })} className="flex flex-col">
              <div aria-hidden className="relative h-0.5">
                <div className="rule-draw absolute inset-0 bg-ink" />
              </div>
              <div className="rise flex flex-1 flex-col pt-6" style={stagger({ i: 1 })}>
                <p className="flex items-center gap-2 text-sm font-semibold text-muted">
                  <span aria-hidden className={`h-2 w-2 rounded-full ${divisionDot[division.key]}`} />
                  {division.number} — {division.name}
                </p>
                <h3 className="type-wide mt-4 text-[2.4rem] font-[780] leading-none text-ink">{division.verb}</h3>
                <p className="mt-4 font-semibold text-ink">{division.tagline}</p>
                <p className="mt-2 leading-relaxed text-muted">{division.summary}</p>

                <ul className="mt-6 flex-1 border-t border-line">
                  {division.services.map((service) => (
                    <li key={service} className="border-b border-line py-2.5 text-[0.9375rem] text-ink">
                      {service}
                    </li>
                  ))}
                </ul>

                <Link
                  to={division.path}
                  className="group mt-7 inline-flex min-h-11 w-fit items-center gap-2 rounded-[4px] border border-ink/25 px-5 font-semibold text-ink transition-colors hover:border-ink hover:bg-surface"
                >
                  {division.explore}
                  <ArrowRight aria-hidden size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </Container>
    </section>
  )
}

export function Integrated() {
  return (
    <>
      <section id="connected" aria-labelledby="connected-title" className="scroll-mt-16 border-b border-line">
        <Container className="grid grid-cols-1 gap-12 py-16 sm:py-24 lg:grid-cols-12 lg:gap-10">
          <div data-reveal className="rise lg:col-span-5">
            <h2 id="connected-title" className="type-wide text-[2.1rem] font-[760] leading-[1.04] text-ink sm:text-[2.8rem]">
              {integrated.title}
            </h2>
            <p className="mt-5 text-[1.0625rem] leading-relaxed text-muted">{integrated.lede[0]}</p>
            <p className="type-wide mt-2 text-[1.5rem] font-[760] text-vblue">{integrated.lede[1]}</p>
          </div>

          <div data-reveal style={stagger({ i: 2 })} className="rise lg:col-span-7">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-ink text-sm text-muted">
                  <th scope="col" className="py-3 pr-4 font-semibold">
                    Business need
                  </th>
                  <th scope="col" className="py-3 font-semibold">
                    Vertex solution
                  </th>
                </tr>
              </thead>
              <tbody>
                {integrated.needs.map((row) => (
                  <tr key={row.need} className="border-b border-line align-top">
                    <th scope="row" className="py-4 pr-4 font-semibold text-ink">
                      {row.need}
                    </th>
                    <td className="py-3.5">
                      {row.solution.length === 3 ? (
                        <span className="inline-flex items-center gap-2 rounded-full bg-action px-3 py-1 text-sm font-semibold text-white">
                          All three divisions
                        </span>
                      ) : (
                        <span className="flex flex-wrap gap-2">
                          {row.solution.map((key) => (
                            <DivisionTag key={key} division={key} />
                          ))}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Container>
      </section>

      <ExplodedSystem id="journey" title={integrated.journeyTitle} lede={integrated.journeyLede} layers={integrated.journey} />
    </>
  )
}

export function WhyVertex() {
  return (
    <section id="why" aria-labelledby="why-title" className="scroll-mt-16">
      <Container className="py-16 sm:py-24">
        <SectionHeader title={<span id="why-title">{whyVertex.title}</span>} lede={whyVertex.lede} />
        <ol className="mt-12 grid grid-cols-1 gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {whyVertex.reasons.map((reason, i) => (
            <li key={reason.name} data-reveal style={stagger({ col: i % 3 })}>
              <div aria-hidden className="rule-draw mb-5 h-0.5 bg-ink" />
              <div className="rise" style={stagger({ i: 1 })}>
                <p className="type-narrow text-[2.5rem] font-[600] leading-none text-vblue">{String(i + 1).padStart(2, '0')}</p>
                <h3 className="mt-4 text-lg font-semibold text-ink">{reason.name}</h3>
                <p className="mt-1.5 max-w-[38ch] text-muted">{reason.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  )
}
