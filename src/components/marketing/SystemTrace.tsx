import type { CSSProperties } from 'react'
import { systemTrace } from '../../data/marketing'

// One customer inquiry, drawn as a path through connected systems. On load a single amber pulse
// runs along it and lights each node in turn (see .trace-* in index.css);
// with reduced motion everything simply renders lit.
export default function SystemTrace() {
  const last = systemTrace.length - 1

  return (
    <ol aria-label="How one customer inquiry moves through connected systems" className="relative grid grid-cols-1 lg:grid-cols-6">
      {/* Horizontal track, dot centre of the first column to the last. */}
      <div aria-hidden className="absolute left-[5px] top-[4.5px] hidden h-[2px] w-[83.333%] lg:block">
        <div className="absolute inset-0 bg-line" />
        <div className="trace-line absolute inset-0 bg-vblue" />
        <span className="trace-pulse absolute top-1/2 h-[9px] w-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal shadow-[0_0_14px_3px_color-mix(in_srgb,var(--color-signal)_70%,transparent)]" />
      </div>

      {systemTrace.map((node, i) => (
        <li key={node.layer} className={`relative pl-8 lg:pl-0 lg:pr-6 ${i < last ? 'pb-7 lg:pb-0' : ''}`}>
          {i < last && <span aria-hidden className="absolute bottom-[-5px] left-[5px] top-[16px] w-px bg-line lg:hidden" />}
          <span
            aria-hidden
            style={{ '--i': i } as CSSProperties}
            className="trace-node absolute left-0 top-[5px] z-10 block h-[11px] w-[11px] -translate-y-0 rounded-full border-2 border-line bg-paper lg:static lg:mb-5"
          />
          <p className="text-[0.9375rem] font-semibold text-ink">{node.layer}</p>
          <p className="mt-1 max-w-[30ch] text-sm leading-snug text-muted">{node.detail}</p>
        </li>
      ))}
    </ol>
  )
}
