import { techStack } from '../../data/marketing'
import SectionHeading from './SectionHeading'

const pills = techStack.flatMap((group) => group.items)

function Pill({ item }: { item: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
      <span className="h-1.5 w-1.5 rounded-full bg-brand-400" />
      {item}
    </span>
  )
}

// A continuously scrolling strip instead of a static 5-column text list — the
// content is identical, it just reads as alive rather than another wall of
// text. The track renders the pill list twice (second copy aria-hidden) so
// the loop is seamless; pausing on hover shows it isn't just decoration.
// Reduced motion collapses it to one normal wrapped row (see .animate-marquee
// in src/index.css for the reduced-motion override).
export default function TechStack() {
  return (
    <section className="bg-slate-50 py-16 sm:py-24 dark:bg-slate-900/40">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading eyebrow="Tools & Technologies" description="The languages, platforms, and tools behind the systems we build.">
          What We Work With
        </SectionHeading>
      </div>

      <div className="group relative mt-12 overflow-hidden motion-reduce:overflow-visible">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-slate-50 to-transparent dark:from-slate-900/40 motion-reduce:hidden" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-slate-50 to-transparent dark:from-slate-900/40 motion-reduce:hidden" />
        <div className="flex w-max animate-marquee gap-3 group-hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:!transform-none">
          <div className="flex shrink-0 gap-3 motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:px-6">
            {pills.map((item, i) => (
              <Pill key={`a-${i}-${item}`} item={item} />
            ))}
          </div>
          <div className="flex shrink-0 gap-3 motion-reduce:hidden" aria-hidden="true">
            {pills.map((item, i) => (
              <Pill key={`b-${i}-${item}`} item={item} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
