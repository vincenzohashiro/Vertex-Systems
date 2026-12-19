import { Container, stagger } from './site'

// The one idea the whole site supports.
export default function CoreMessage() {
  return (
    <section aria-labelledby="message-title" className="on-ink bg-band text-white">
      <Container className="grid grid-cols-1 gap-10 py-16 sm:py-24 lg:grid-cols-12">
        <h2
          id="message-title"
          data-reveal
          className="rise type-wide text-[2.1rem] font-[760] leading-[1.05] sm:text-[2.9rem] lg:col-span-7"
        >
          Businesses don’t just need more software. They need systems that{' '}
          <span className="relative whitespace-nowrap">
            work together.
            <span aria-hidden style={stagger({ i: 8 })} className="rule-draw absolute inset-x-0 -bottom-1 h-[3px] bg-sky" />
          </span>
        </h2>
        <div data-reveal style={stagger({ i: 2 })} className="rise space-y-4 text-[1.0625rem] leading-relaxed text-slate-300 lg:col-span-4 lg:col-start-9">
          <p>
            Another app rarely fixes a slow process. We connect your processes, tools and data, so work moves from one
            step to the next without being typed in twice.
          </p>
          <p>We act as your technical and operational partner, and we scale along with you as your business grows.</p>
        </div>
      </Container>
    </section>
  )
}
