import { inquiryPath, powerBank } from '../../data/marketing'
import CtaButton from './CtaButton'
import { useGoToSection } from './navigation'
import AsciiField from './reel/AsciiField'
import BeforeAfter from './reel/BeforeAfter'
import VenomButton from './reel/VenomButton'
import { Container, StatusLight, TextLink } from './site'

export default function Hero() {
  const goToSection = useGoToSection()

  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden border-b border-line">
      {/* Faint moving characters behind the headline, fading out towards the text. */}
      <div aria-hidden className="hero-ascii absolute inset-x-0 top-0 h-[34rem] text-line sm:h-[38rem]">
        <AsciiField />
      </div>

      <Container className="relative pb-14 pt-12 sm:pb-20 sm:pt-24">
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
            <VenomButton to={inquiryPath()}>Discuss your project</VenomButton>
            <CtaButton onClick={() => goToSection('build')} variant="outline" className="bg-paper/70 backdrop-blur-sm">
              Explore our solutions
            </CtaButton>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.9375rem]">
          <StatusLight>Featured project</StatusLight>
          <TextLink to={powerBank.path}>{powerBank.title}</TextLink>
        </div>

        <div className="mt-14 sm:mt-16">
          <BeforeAfter />
        </div>
      </Container>
    </section>
  )
}
