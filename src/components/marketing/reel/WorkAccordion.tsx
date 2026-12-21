import { useState } from 'react'
import { clientWork, flagshipProject } from '../../../data/marketing'
import { assetPath } from '../../../lib/assetPath'
import { Container, SectionHeader, TextLink, ToolList } from '../site'

interface WorkRow {
  title: string
  kind: string
  description: string
  tags: string[]
  screenshot?: string
  url?: string
  caseStudy?: string
  linkLabel?: string
}

const rows: WorkRow[] = [
  ...clientWork
    .filter((p) => p.status === 'live')
    .map((p) => ({
      title: p.title,
      kind: p.category,
      description: p.description,
      tags: p.tags,
      screenshot: p.screenshot,
      url: p.url,
    })),
  {
    title: flagshipProject.title,
    kind: 'Case study: a non-commercial demonstration',
    description: flagshipProject.description,
    tags: ['Supabase', 'PostgreSQL', 'PayMongo', 'Discord', 'VPS', 'Game host'],
    screenshot: flagshipProject.screenshot,
    url: flagshipProject.url,
    caseStudy: flagshipProject.caseStudyPath,
    linkLabel: 'View the demo',
  },
]

// Client work as an image accordion. From laptop width up, the projects sit side by
// side as tall slices of their screenshots; the one you point at, tap or tab to
// opens wide and shows its details. On smaller screens every project is an open card, so
// nothing is hidden behind a gesture.
export default function WorkAccordion() {
  const [open, setOpen] = useState(0)

  return (
    <section id="work" aria-labelledby="work-title" className="scroll-mt-16 border-t border-line">
      <Container className="py-16 sm:py-24">
        <SectionHeader
          title={<span id="work-title">Work in use today</span>}
          lede="Booking, lead handling and reporting for real businesses, plus one non-commercial case study."
        />

        <ul className="acc mt-12 flex flex-col gap-10 md:grid md:grid-cols-2 md:gap-x-8 md:gap-y-12 lg:mt-14 lg:flex lg:h-[36rem] lg:flex-row lg:gap-2">
          {rows.map((row, i) => {
            const isOpen = open === i
            const bodyId = `work-${i}`
            return (
              <li
                key={row.title}
                data-reveal
                className={`acc-panel rise relative ${isOpen ? 'is-open' : ''}`}
                onMouseEnter={() => {
                  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) setOpen(i)
                }}
              >
                {/* Laptop width and up: the closed slice is one big button. */}
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={bodyId}
                  onClick={() => setOpen(i)}
                  onFocus={() => setOpen(i)}
                  className="acc-trigger absolute inset-0 z-10 hidden cursor-pointer lg:block"
                >
                  <span className="acc-spine type-wide">{row.title}</span>
                  <span className="sr-only">, show project details</span>
                </button>

                <div className="acc-media aspect-[16/10] overflow-hidden rounded-[4px] border border-line bg-surface lg:absolute lg:inset-0 lg:aspect-auto lg:rounded-md">
                  {row.screenshot ? (
                    <img src={assetPath(row.screenshot)} alt="" loading="lazy" className="h-full w-full object-cover object-top" />
                  ) : (
                    <div className="h-full w-full border border-dashed border-line" />
                  )}
                  <span aria-hidden className="acc-shade hidden lg:block" />
                </div>

                <div id={bodyId} className="acc-body mt-6 lg:absolute lg:inset-x-0 lg:bottom-0 lg:mt-0 lg:p-8">
                  <div className="acc-inner">
                    <p className="text-sm text-muted lg:text-slate-300">{row.kind}</p>
                    <h3 className="type-wide mt-2 text-[1.75rem] font-[740] leading-tight text-ink lg:text-white">{row.title}</h3>
                    <p className="acc-desc mt-4 max-w-[60ch] leading-relaxed text-muted lg:text-slate-200">{row.description}</p>
                    {row.tags.length > 0 && (
                      <div className="acc-tags mt-5">
                        <ToolList items={row.tags} />
                      </div>
                    )}
                    <div className="acc-links mt-6 flex flex-wrap gap-x-6 gap-y-2">
                      {row.caseStudy && <TextLink to={row.caseStudy}>Read the case study</TextLink>}
                      {row.url && <TextLink href={row.url}>{row.linkLabel ?? 'Visit the site'}</TextLink>}
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </Container>
    </section>
  )
}
