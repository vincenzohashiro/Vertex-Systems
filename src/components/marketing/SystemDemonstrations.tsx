import { Link } from 'react-router-dom'
import { systemDemos } from '../../data/marketing'
import { Container, SectionHeader } from './site'

export default function SystemDemonstrations() {
  return (
    <section id="systems" aria-labelledby="systems-title" className="scroll-mt-16 border-t border-line">
      <Container className="grid grid-cols-1 gap-12 py-24 lg:grid-cols-12 lg:gap-10">
        <SectionHeader
          className="lg:col-span-4"
          title={<span id="systems-title">Try the systems</span>}
          lede="Working versions of the software we build for businesses. The CRM is fully clickable with sample data; the others are interactive previews."
        />

        <ul className="lg:col-span-7 lg:col-start-6">
          {systemDemos.map((demo) => (
            <li key={demo.href} className="border-b border-line first:border-t">
              <Link to={demo.href} className="group grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 py-6">
                <span className="type-wide text-[1.3rem] font-[720] text-ink transition-colors group-hover:text-vblue">
                  {demo.title}
                </span>
                <span className="text-sm text-muted">{demo.status === 'Live' ? 'Working demo' : 'Preview'}</span>
                <span className="col-span-2 max-w-[56ch] text-muted">{demo.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
