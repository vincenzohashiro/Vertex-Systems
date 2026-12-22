import { Globe, Mail, MapPin } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import InquiryForm from '../../components/marketing/InquiryForm'
import { Container } from '../../components/marketing/site'
import { contact } from '../../data/divisions'
import { inquiryFacts } from '../../data/marketing'

// Every "Inquire Now" button leads here. Links may tick one service:
// /contact?service=Vertex Marketing
export default function Contact() {
  const [params] = useSearchParams()
  const service = params.get('service') ?? ''

  return (
    <section aria-labelledby="contact-title" className="on-ink relative overflow-hidden bg-band text-white">
      <div aria-hidden className="hero-glow pointer-events-none absolute inset-0" />
      <Container className="relative grid grid-cols-1 gap-12 pb-16 pt-14 sm:pb-24 sm:pt-20 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <h1 id="contact-title" className="type-wide text-[clamp(2.1rem,3.6vw,3rem)] font-[790] leading-[1]">
            {contact.title}
          </h1>
          <p className="mt-6 max-w-[46ch] text-[1.0625rem] leading-relaxed text-slate-300">{contact.lede}</p>

          <ul className="mt-10 space-y-4">
            <li className="flex items-center gap-3">
              <Mail aria-hidden size={18} className="shrink-0 text-sky" />
              <a href={`mailto:${contact.email}`} className="break-all font-medium underline decoration-sky underline-offset-[5px] hover:text-sky">
                {contact.email}
              </a>
            </li>
            <li className="flex items-center gap-3 text-slate-300">
              <Globe aria-hidden size={18} className="shrink-0 text-sky" />
              {contact.website}
            </li>
            <li className="flex items-center gap-3 text-slate-300">
              <MapPin aria-hidden size={18} className="shrink-0 text-sky" />
              {contact.location}
            </li>
          </ul>

          <ul className="mt-10 space-y-3 border-t border-white/10 pt-8">
            {inquiryFacts.map((fact) => (
              <li key={fact} className="flex gap-3 text-slate-300">
                <span aria-hidden className="mt-[0.6em] h-[7px] w-[7px] shrink-0 rounded-full bg-signal" />
                {fact}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-md bg-surface p-6 text-ink sm:p-8">
            {/* Remount when the link changes, so a new preselection always applies. */}
            <InquiryForm key={service} service={service} />
          </div>
        </div>
      </Container>
    </section>
  )
}
