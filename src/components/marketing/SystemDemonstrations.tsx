import { Link } from 'react-router-dom'
import { systemDemos } from '../../data/marketing'
import { Container, RowArrow, SectionHeader, stagger } from './site'

export default function SystemDemonstrations() {
  return (
    <section id="systems" aria-labelledby="systems-title" className="scroll-mt-16">
      <Container className="grid grid-cols-1 gap-12 py-16 sm:py-24 lg:grid-cols-12 lg:gap-10">
        <SectionHeader
          className="lg:col-span-4"
          title={<span id="systems-title">Systems we've built for clients</span>}
          lede="Open any of them to see how it works. These versions use sample data, so client information stays private."
        />

        <ul className="lg:col-span-7 lg:col-start-6">
          {systemDemos.map((demo, i) => (
            <li key={demo.href} data-reveal style={stagger({ i })} className="rise border-b border-line first:border-t">
              <Link to={demo.href} className="link-row group grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 py-6">
                <span className="type-wide text-[1.3rem] font-[720] text-ink transition-colors group-hover:text-vblue">
                  {demo.title}
                </span>
                <span className="flex items-center gap-2 text-sm text-muted">
                  Try it
                  <RowArrow className="opacity-100!" />
                </span>
                <span className="col-span-2 max-w-[56ch] text-muted">{demo.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
