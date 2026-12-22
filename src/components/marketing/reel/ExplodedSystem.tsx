import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Container } from '../site'
import { useReducedMotion } from './useMedia'

export interface Layer {
  layer: string
  detail: string
  /** Which division handles it, shown under the detail. */
  by?: string
}

// The six layers of one customer journey, drawn as a stack of plates.
// Scrolling through the section pulls the stack apart (an exploded view), then
// lights each layer in turn, top to bottom, while the list beside it follows.
// With reduced motion the stack is shown already apart, with every layer lit.
const EXPLODE_UNTIL = 0.3 // share of the scroll spent pulling the stack apart

export default function ExplodedSystem({
  id,
  title,
  lede,
  layers: systemTrace,
}: {
  id?: string
  title: string
  lede: string
  layers: Layer[]
}) {
  const reduceMotion = useReducedMotion()
  const section = useRef<HTMLElement>(null)
  const pane = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const stack = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(-1)
  // On a screen too short to fit the pinned view (a small laptop window, a
  // zoomed-in browser), show the section normally instead of clipping it.
  // `need` remembers how tall the pinned view was, so it comes back once the
  // window is tall enough again.
  const [need, setNeed] = useState(0)
  const tooShort = need > 0
  const reduce = reduceMotion || tooShort

  useEffect(() => {
    if (reduceMotion) return
    const check = () => {
      const available = window.innerHeight - 64
      if (tooShort) {
        if (available >= need) setNeed(0)
      } else if (pane.current && content.current && content.current.offsetHeight > pane.current.clientHeight + 1) {
        setNeed(content.current.offsetHeight)
      }
    }
    check()
    const observer = new ResizeObserver(check)
    if (content.current) observer.observe(content.current)
    window.addEventListener('resize', check)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', check)
    }
  }, [reduceMotion, tooShort, need])

  useEffect(() => {
    if (reduce) return
    let frame = 0

    const update = () => {
      frame = 0
      const el = section.current
      if (!el || !stack.current) return
      const box = el.getBoundingClientRect()
      const travel = el.offsetHeight - window.innerHeight
      const p = travel > 0 ? Math.max(0, Math.min(1, -box.top / travel)) : 1
      const apart = Math.min(1, p / EXPLODE_UNTIL)
      stack.current.style.setProperty('--apart', apart.toFixed(3))
      const step = p <= EXPLODE_UNTIL ? -1 : Math.min(systemTrace.length - 1, Math.floor(((p - EXPLODE_UNTIL) / (1 - EXPLODE_UNTIL)) * systemTrace.length))
      setActive(step)
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [reduce])

  const count = systemTrace.length
  const lit = (i: number) => reduce || i === active

  return (
    <section
      ref={section}
      id={id}
      aria-labelledby="flow-title"
      className={`scroll-mt-16 border-b border-line bg-paper-deep ${reduce ? '' : 'h-[300vh] sm:h-[340vh]'}`}
    >
      <div ref={pane} className={reduce ? '' : 'sticky top-16 flex h-[calc(100dvh-4rem)] items-center overflow-hidden'}>
        <div ref={content} className="w-full">
        <Container className={`grid w-full grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10 ${reduce ? 'py-14 sm:py-20' : 'py-8 sm:py-10'}`}>
          <div className="lg:col-span-5">
            <h2 id="flow-title" className="type-wide text-[1.9rem] font-[760] leading-[1.02] text-ink sm:text-[2.6rem]">
              {title}
            </h2>
            <p className="mt-3 max-w-[48ch] text-[1.0625rem] leading-relaxed text-muted">{lede}</p>

            {/* The full list on larger screens; on phones only the lit layer, to fit the screen. */}
            <ol className={`mt-6 ${reduce ? '' : 'hidden lg:block'}`}>
              {systemTrace.map((node, i) => (
                <li
                  key={node.layer}
                  className={`ex-row grid grid-cols-[2rem_1fr] border-t border-line py-2.5 last:border-b ${lit(i) ? 'is-lit' : ''}`}
                >
                  <span className="type-narrow text-lg font-[620] leading-6 text-muted">{i + 1}</span>
                  <span>
                    <span className="block font-semibold leading-6 text-ink">{node.layer}</span>
                    {/* In the pinned view only the lit layer opens its detail, so the list fits the screen. */}
                    <span className={`ex-more ${reduce ? 'is-static' : ''}`}>
                      <span>
                        <span className="ex-detail block pt-0.5 text-[0.9375rem] leading-snug text-muted">{node.detail}</span>
                        {node.by && <span className="mt-1 block text-xs font-semibold uppercase tracking-[0.08em] text-vblue">{node.by}</span>}
                      </span>
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="relative lg:col-span-7">
            <div
              ref={stack}
              className="ex-scene mx-auto"
              style={{ '--apart': reduce ? 1 : 0, '--count': count } as CSSProperties}
            >
              <div className="ex-stack">
                {systemTrace.map((node, i) => (
                  <div
                    key={node.layer}
                    aria-hidden
                    className={`ex-plate ${lit(i) ? 'is-lit' : ''}`}
                    style={{ '--z': count - 1 - i } as CSSProperties}
                  >
                    <PlateFace index={i} />
                    <span className="ex-label">{node.layer}</span>
                  </div>
                ))}
              </div>
            </div>

            {!reduce && (
              <div aria-live="polite" className="mx-auto mt-2 min-h-[4.5rem] max-w-sm text-center lg:hidden">
                {active >= 0 ? (
                  <>
                    <p className="font-semibold text-ink">
                      {active + 1}. {systemTrace[active].layer}
                    </p>
                    <p className="mt-0.5 text-[0.9375rem] text-muted">{systemTrace[active].detail}</p>
                    {systemTrace[active].by && (
                      <p className="mt-1 text-xs font-semibold uppercase tracking-[0.08em] text-vblue">{systemTrace[active].by}</p>
                    )}
                  </>
                ) : (
                  <p className="text-[0.9375rem] text-muted">Keep scrolling to take it apart.</p>
                )}
              </div>
            )}
          </div>
        </Container>
        </div>
      </div>
    </section>
  )
}

/** A small drawing on each plate, so the layers read as different things. */
function PlateFace({ index }: { index: number }) {
  switch (index) {
    case 0: // Advertising: an ad with an image and a button
      return (
        <div className="ex-face">
          <span className="ex-img" />
          <span className="ex-bar w-3/4" />
          <span className="ex-btn" />
        </div>
      )
    case 1: // Lead acquisition: a form
      return (
        <div className="ex-face">
          <span className="ex-bar w-1/2" />
          <span className="ex-field" />
          <span className="ex-field" />
          <span className="ex-btn" />
        </div>
      )
    case 2: // Customer handling: a conversation
      return (
        <div className="ex-face ex-chat">
          <span className="ex-bubble" />
          <span className="ex-bubble is-reply" />
          <span className="ex-bubble" />
        </div>
      )
    case 3: // CRM: rows of records
      return (
        <div className="ex-face">
          {[0, 1, 2, 3].map((r) => (
            <span key={r} className="ex-row-line">
              <span className="ex-dot" />
              <span className="ex-bar flex-1" />
            </span>
          ))}
        </div>
      )
    case 4: // Automation: a small flow
      return (
        <div className="ex-face ex-flow">
          <span className="ex-node" />
          <span className="ex-link" />
          <span className="ex-node" />
          <span className="ex-link" />
          <span className="ex-node is-signal" />
        </div>
      )
    default: // Reporting: a bar chart
      return (
        <div className="ex-face ex-chart">
          {[35, 55, 45, 70, 62, 88].map((h, k) => (
            <span key={k} className="ex-col-bar" style={{ height: `${h}%` }} />
          ))}
        </div>
      )
  }
}
