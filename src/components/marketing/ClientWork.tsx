import { clientWork, flagshipProject } from '../../data/marketing'
import { assetPath } from '../../lib/assetPath'
import FeaturedDevice from './FeaturedDevice'
import { Container, SectionHeader, TextLink, ToolList } from './site'

interface WorkRow {
  title: string
  kind: string
  description: string
  tags: string[]
  screenshot?: string
  url?: string
  caseStudy?: string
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
    kind: 'Our own project: a full-stack community platform',
    description: flagshipProject.description,
    tags: ['Supabase', 'PostgreSQL', 'PayMongo', 'Discord', 'VPS', 'Game host'],
    screenshot: flagshipProject.screenshot,
    url: flagshipProject.url,
    caseStudy: flagshipProject.caseStudyPath,
  },
]

const offline = clientWork.filter((p) => p.status !== 'live')

export default function ClientWork() {
  return (
    <section id="work" aria-labelledby="work-title" className="scroll-mt-16">
      <FeaturedDevice />

      <Container className="py-24">
        <SectionHeader
          title={<span id="work-title">Websites and software in use today</span>}
          lede="Live work for real businesses, plus one platform we built for ourselves to push the full stack."
        />

        <ul className="mt-14">
          {rows.map((row) => (
            <li key={row.title} className="grid grid-cols-1 gap-6 border-t border-line py-10 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-5">
                {row.screenshot ? (
                  <img
                    src={assetPath(row.screenshot)}
                    alt={`${row.title}, home page`}
                    loading="lazy"
                    className="aspect-[16/10] w-full rounded-[4px] border border-line bg-surface object-cover object-top"
                  />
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
                  {row.url && <TextLink href={row.url}>Visit the site</TextLink>}
                </div>
              </div>
            </li>
          ))}
        </ul>

        {offline.length > 0 && (
          <p className="border-t border-line pt-8 text-sm text-muted">
            Not shown while offline:{' '}
            {offline.map((p, i) => (
              <span key={p.title}>
                {p.title}
                {p.title === 'Cruzader TKD' && ', a site for a local taekwondo school, being redeployed'}
                {i < offline.length - 1 ? '; ' : '.'}
              </span>
            ))}
          </p>
        )}
      </Container>
    </section>
  )
}
