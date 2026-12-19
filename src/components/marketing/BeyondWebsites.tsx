import { systemCapabilities } from '../../data/marketing'
import { Card } from '../ui'
import Reveal from './Reveal'
import SectionHeading from './SectionHeading'
import TiltCard from './TiltCard'

export default function BeyondWebsites() {
  return (
    <section id="beyond-websites" className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
      <SectionHeading
        eyebrow="Capabilities"
        description="We don't just build websites. This is what our small technical team can build behind them: the systems that run the business day to day."
      >
        Beyond Websites
      </SectionHeading>
      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {systemCapabilities.map((category, i) => (
          <Reveal key={category.title} delay={i * 60}>
            <TiltCard>
              <Card className="h-full hover:-translate-y-1 hover:shadow-lg">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
                  <category.icon size={18} />
                </div>
                <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">{category.title}</p>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {category.items.map((item) => (
                    <li
                      key={item}
                      className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </Card>
            </TiltCard>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
