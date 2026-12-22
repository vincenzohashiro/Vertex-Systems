import { hero } from '../../data/divisions'
import { inquiryPath } from '../../data/marketing'
import CtaButton from './CtaButton'
import DivisionGraph from './DivisionGraph'
import { useGoToSection } from './navigation'
import AsciiField from './reel/AsciiField'
import VenomButton from './reel/VenomButton'
import { Container } from './site'

// Dark navy in both themes, with electric blue accents and a technical graphic
// instead of photography.
export default function Hero() {
  const goToSection = useGoToSection()

  return (
    <section aria-labelledby="hero-title" className="on-ink relative overflow-hidden bg-band text-white">
      <div aria-hidden className="hero-ascii absolute inset-0 text-[#1d3a6e]">
        <AsciiField />
      </div>
      <div aria-hidden className="hero-glow pointer-events-none absolute inset-0" />

      <Container className="relative grid grid-cols-1 items-center gap-12 pb-16 pt-14 sm:pb-24 sm:pt-24 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <h1 id="hero-title" className="type-wide text-[clamp(3rem,8.4vw,6.6rem)] font-[800] uppercase leading-[0.9] tracking-[-0.01em]">
            {hero.headline.map((word, i) => (
              <span key={word} className={`block ${i === 2 ? 'text-sky' : ''}`}>
                {word}
              </span>
            ))}
          </h1>
          <p className="mt-8 max-w-[34ch] text-[1.3rem] font-semibold leading-snug text-white sm:text-[1.45rem]">{hero.lead}</p>
          <p className="mt-4 max-w-[52ch] text-[1.0625rem] leading-relaxed text-slate-300">{hero.body}</p>
          <div className="mt-9 grid grid-cols-1 gap-3 sm:flex sm:flex-wrap">
            <CtaButton onClick={() => goToSection('divisions')} variant="outline" surface="dark">
              Explore Our Services
            </CtaButton>
            <VenomButton to={inquiryPath()}>Inquire Now</VenomButton>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[19rem] sm:max-w-[26rem] lg:col-span-5 lg:max-w-none">
          <DivisionGraph />
        </div>
      </Container>
    </section>
  )
}
