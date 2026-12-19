import { useSearchParams } from 'react-router-dom'
import InquiryForm from '../../components/marketing/InquiryForm'
import { BackLink, Container, Panel } from '../../components/marketing/site'
import { inquiryFacts } from '../../data/marketing'

// Every "Discuss your project" button on the site leads here. Links may
// preselect a topic: /inquiries?about=Connected device
export default function Inquiries() {
  const [params] = useSearchParams()
  const topic = params.get('about') ?? ''

  return (
    <Container className="pb-16 sm:pb-24 pt-12">
      <BackLink to="/">Vertex Systems</BackLink>
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h1 className="type-wide text-[2.4rem] font-[760] leading-[1.02] text-ink sm:text-[3rem]">Inquiries</h1>
          <p className="mt-4 max-w-[44ch] text-[1.0625rem] leading-relaxed text-muted">
            Tell us what slows your business down, or what you want to build. A few sentences is enough.
          </p>
          <ul className="mt-8 hidden space-y-3 lg:block">
            {inquiryFacts.map((fact) => (
              <li key={fact} className="flex gap-3 text-ink">
                <span aria-hidden className="mt-[0.6em] h-[7px] w-[7px] shrink-0 rounded-full bg-vblue" />
                {fact}
              </li>
            ))}
          </ul>
        </div>
        <Panel className="sm:p-8 lg:col-span-6 lg:col-start-7">
          {/* Remount when the topic changes, so a new link always applies. */}
          <InquiryForm key={topic} topic={topic} />
        </Panel>
      </div>
    </Container>
  )
}
