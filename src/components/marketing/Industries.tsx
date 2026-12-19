import { industries } from '../../data/marketing'
import { Container, SectionHeader, stagger } from './site'

export default function Industries() {
  return (
    <section id="industries" aria-labelledby="industries-title" className="scroll-mt-16">
      <Container className="grid grid-cols-1 gap-12 py-16 sm:py-24 lg:grid-cols-12 lg:gap-10">
        <SectionHeader
          className="lg:col-span-4"
          title={<span id="industries-title">Who we build for</span>}
          lede="Small and medium-sized enterprises, and established businesses ready to modernize how they operate."
        />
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
  )
}
