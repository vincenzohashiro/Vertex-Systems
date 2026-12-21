import { useEffect, useId, useRef, type ComponentProps } from 'react'
import CtaButton from '../CtaButton'
import { useFinePointer, useReducedMotion } from './useMedia'

// The main call to action. When a mouse comes near, a gooey tendril stretches
// out of the button towards it and snaps back when it leaves. Built from two
// blobs and a copy of the button shape under an SVG "goo" filter (blur, then a
// hard alpha threshold), so the shapes melt into each other. The real button
// sits on top, crisp. Touch screens and reduced motion get the plain button.
const REACH = 150 // px from the button edge at which the tendril starts to reach
const MAX_PULL = 34 // px the tip may travel beyond the edge

export default function VenomButton(props: ComponentProps<typeof CtaButton>) {
  const fine = useFinePointer()
  const reduce = useReducedMotion()
  if (!fine || reduce) return <CtaButton {...props} />
  return <Venom {...props} />
}

function Venom({ className = '', ...props }: ComponentProps<typeof CtaButton>) {
  const filterId = `venom-${useId().replace(/:/g, '')}`
  const wrap = useRef<HTMLSpanElement>(null)
  const tip = useRef<HTMLSpanElement>(null)
  const neck = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let frame = 0
    let pointer: { x: number; y: number } | null = null

    const update = () => {
      frame = 0
      const box = wrap.current?.getBoundingClientRect()
      if (!box || !tip.current || !neck.current) return

      const cx = box.left + box.width / 2
      const cy = box.top + box.height / 2
      let tx = 0
      let ty = 0
      let size = 0.4

      if (pointer) {
        // Nearest point on the button's edge to the pointer, and how far outside it is.
        const ex = Math.max(box.left, Math.min(pointer.x, box.right))
        const ey = Math.max(box.top, Math.min(pointer.y, box.bottom))
        const dx = pointer.x - ex
        const dy = pointer.y - ey
        const dist = Math.hypot(dx, dy)

        if (dist < REACH) {
          const pull = dist === 0 ? 0 : Math.min(MAX_PULL, dist * 0.55) / dist
          tx = ex + dx * pull - cx
          ty = ey + dy * pull - cy
          // Strongest at a middling distance: right at the edge it merges, far away it lets go.
          size = 0.55 + 0.45 * Math.sin(Math.min(1, dist / REACH) * Math.PI)
        }
      }

      tip.current.style.transform = `translate(${tx}px, ${ty}px) scale(${size})`
      neck.current.style.transform = `translate(${tx * 0.55}px, ${ty * 0.55}px) scale(${0.35 + size * 0.35})`
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      pointer = { x: e.clientX, y: e.clientY }
      if (!frame) frame = requestAnimationFrame(update)
    }
    const onLeave = () => {
      pointer = null
      if (!frame) frame = requestAnimationFrame(update)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    window.addEventListener('scroll', onLeave, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('scroll', onLeave)
    }
  }, [])

  return (
    <span ref={wrap} className={`venom relative inline-flex ${className}`}>
      <svg aria-hidden width="0" height="0" className="absolute">
        <filter id={filterId} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" />
        </filter>
      </svg>
      <span aria-hidden className="pointer-events-none absolute -inset-12" style={{ filter: `url(#${filterId})` }}>
        <span className="venom-fill absolute inset-[calc(3rem+2px)] rounded-[4px]" />
        <span ref={neck} className="venom-fill venom-blob absolute left-1/2 top-1/2 -ml-5 -mt-5 h-10 w-10 rounded-full" />
        <span ref={tip} className="venom-fill venom-blob absolute left-1/2 top-1/2 -ml-5 -mt-5 h-10 w-10 rounded-full" />
      </span>
      <CtaButton {...props} className="relative w-full" />
    </span>
  )
}
