import { clientWork, flagshipProject } from '../../data/marketing'
import { assetPath } from '../../lib/assetPath'
import { Container, SectionHeader, TextLink, ToolList } from './site'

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

export default function ClientWork() {
  return (
    <section id="work" aria-labelledby="work-title" className="scroll-mt-16 border-t border-line">
      <Container className="py-16 sm:py-24">
        <SectionHeader
          title={<span id="work-title">Work in use today</span>}
          lede="Booking, lead handling and reporting for real businesses, plus one non-commercial case study."
        />

        <ul className="mt-14">
          {rows.map((row) => (
            <li key={row.title} data-reveal className="rise grid grid-cols-1 gap-6 border-t border-line py-10 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-5">
                {row.screenshot ? (
                  // The same link as "Visit the site" below, so keyboards and screen readers skip this one.
                  <a
                    href={row.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={-1}
                    aria-hidden
                    className="shot block aspect-[16/10] overflow-hidden rounded-[4px] border border-line bg-surface"
                  >
                    <img
                      src={assetPath(row.screenshot)}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover object-top"
                    />
                  </a>
                ) : (
                  <div className="aspect-[16/10] w-full rounded-[4px] border border-dashed border-line" />
                )}
              </div>
              <div className="lg:col-span-6 lg:col-start-7">
                <p className="text-sm text-muted">{row.kind}</p>
                <h3 className="type-wide mt-2 text-[1.75rem] font-[740] leading-tight text-ink">{row.title}</h3>
                <p className="mt-4 max-w-[60ch] leading-relaxed text-muted">{row.description}</p>
                {row.tags.length > 0 && (
                  <div className="mt-5">
                    <ToolList items={row.tags} />
                  </div>
                )}
                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
                  {row.caseStudy && <TextLink to={row.caseStudy}>Read the case study</TextLink>}
                  {row.url && <TextLink href={row.url}>{row.linkLabel ?? 'Visit the site'}</TextLink>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
