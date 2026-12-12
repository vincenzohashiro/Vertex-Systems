import { useId, useState, type FormEvent } from 'react'
import { assetPath } from '../../lib/assetPath'
import CtaButton from './CtaButton'
import { Container } from './site'

const inputClasses =
  'w-full rounded-[4px] border border-line bg-surface px-3.5 py-2.5 text-[0.9375rem] text-ink placeholder:text-slate-400 transition-colors focus:border-vblue focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-vblue/25'

const facts = [
  'You talk to the people who build it, not a sales layer.',
  'We reply within 48 hours with next steps.',
  'A short call comes first. No obligation.',
]

export default function ContactForm() {
  const id = useId()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)

  // Not wired to a backend yet: handler/integration TBD.
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
  }

  return (
    <section id="contact" aria-labelledby="contact-title" className="on-ink scroll-mt-16 bg-band text-white">
      <Container className="grid grid-cols-1 gap-14 py-24 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          {/* The PNG has wide white margins; scaling inside a clipped card trims them. */}
          <div className="mb-10 w-fit overflow-hidden rounded-md bg-white">
            <img
              src={assetPath('/vertex-logo-full.png')}
              alt="Vertex Systems"
              width={1536}
              height={1024}
              className="aspect-[3/2] h-auto w-64 max-w-none scale-[1.45] object-contain"
            />
          </div>
          <h2 id="contact-title" className="type-wide text-[2.4rem] font-[760] leading-[1] sm:text-[3.1rem]">
            Tell us what you’re building.
          </h2>
          <p className="mt-6 max-w-[44ch] text-[1.0625rem] leading-relaxed text-slate-300">
            A website, a system for your team, or a device that doesn’t exist yet. Describe it in a few sentences.
          </p>
          <ul className="mt-8 space-y-3">
            {facts.map((fact) => (
              <li key={fact} className="flex gap-3 text-slate-300">
                <span aria-hidden className="mt-[0.6em] h-[7px] w-[7px] shrink-0 rounded-full bg-signal" />
                {fact}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6 lg:col-start-7">
          <div className="rounded-md bg-surface p-6 text-ink sm:p-8">
            {submitted ? (
              <div role="status" className="py-10">
                <p className="type-wide text-2xl font-[740]">Message sent</p>
                <p className="mt-2 text-muted">We’ll reply to {email} within 48 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor={`${id}-name`} className="mb-1.5 block text-sm font-semibold">
                    Name
                  </label>
                  <input
                    id={`${id}-name`}
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputClasses}
                  />
                </div>
                <div>
                  <label htmlFor={`${id}-email`} className="mb-1.5 block text-sm font-semibold">
                    Email
                  </label>
                  <input
                    id={`${id}-email`}
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClasses}
                  />
                </div>
                <div>
                  <label htmlFor={`${id}-message`} className="mb-1.5 block text-sm font-semibold">
                    What are you building?
                  </label>
                  <textarea
                    id={`${id}-message`}
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className={inputClasses}
                  />
                </div>
                <CtaButton type="submit" className="w-full">
                  Send message
                </CtaButton>
              </form>
            )}
          </div>
        </div>
      </Container>
    </section>
  )
}
