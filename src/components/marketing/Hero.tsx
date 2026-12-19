import { inquiryPath, powerBank } from '../../data/marketing'
import CtaButton from './CtaButton'
import { useGoToSection } from './navigation'
import { Container, StatusLight, TextLink } from './site'
import SystemTrace from './SystemTrace'

export default function Hero() {
  const goToSection = useGoToSection()

  return (
    <section aria-labelledby="hero-title" className="border-b border-line">
      <Container className="pb-14 pt-12 sm:pb-20 sm:pt-24">
        <h1
          id="hero-title"
          className="type-wide max-w-[15ch] text-[clamp(2.5rem,7.4vw,6rem)] font-[780] leading-[0.94] text-ink"
        >
          We build the systems behind modern businesses.
        </h1>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <p className="max-w-[54ch] text-[1.1875rem] leading-relaxed text-muted lg:col-span-7">
            From custom software development to intelligent business automation, Vertex Systems designs and integrates
            technology that simplifies operations, connects business processes, and drives sustainable growth.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:flex sm:flex-wrap lg:col-span-5 lg:justify-end">
            <CtaButton to={inquiryPath()}>Discuss your project</CtaButton>
            <CtaButton onClick={() => goToSection('build')} variant="outline">
              Explore our solutions
            </CtaButton>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.9375rem]">
          <StatusLight>Featured project</StatusLight>
          <TextLink to={powerBank.path}>{powerBank.title}</TextLink>
        </div>

        <div className="mt-16">
          <SystemTrace />
        </div>
      </Container>
    </section>
  )
}
