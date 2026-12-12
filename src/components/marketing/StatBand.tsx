import { keyStats } from '../../data/marketing'
import CountUp from './CountUp'
import Reveal from './Reveal'

// A deliberate rhythm-breaker: no eyebrow, no card grid, just the same real
// numbers from the Hero shown bigger, mid-scroll. CountUp re-triggers here
// (each instance owns its own IntersectionObserver) for a second "live"
// moment instead of just repeating the Hero.
export default function StatBand() {
  return (
    <section className="border-y border-slate-200 bg-brand-50/60 py-14 dark:border-slate-800 dark:bg-brand-500/5">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-6 sm:grid-cols-3 sm:divide-x sm:divide-slate-200 dark:sm:divide-slate-800">
        {keyStats.map((stat, i) => (
          <Reveal key={stat.label} delay={i * 80} className="text-center sm:px-6">
            <p className="font-display text-4xl font-bold text-brand-600 dark:text-brand-400 sm:text-5xl">
              <CountUp value={stat.value} />
            </p>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{stat.label}</p>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
