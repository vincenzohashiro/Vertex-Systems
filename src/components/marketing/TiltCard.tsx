import { useRef, type PointerEvent, type ReactNode } from 'react'

// A small cursor-driven tilt on hover. Updates two CSS custom properties
// directly on the DOM node (no React state/re-renders per pointer move) and
// only engages for a mouse — touch taps don't get a stuck tilt. The .tilt-card
// utility (src/index.css) reads the properties and collapses to no transform
// under prefers-reduced-motion.
export default function TiltCard({
  children,
  className = '',
  maxTilt = 7,
}: {
  children: ReactNode
  className?: string
  maxTilt?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const frame = useRef<number | null>(null)

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return
    const node = ref.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5

    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      node.style.setProperty('--tilt-x', `${(-py * maxTilt).toFixed(2)}deg`)
      node.style.setProperty('--tilt-y', `${(px * maxTilt).toFixed(2)}deg`)
    })
  }

  const reset = () => {
    const node = ref.current
    if (!node) return
    node.style.setProperty('--tilt-x', '0deg')
    node.style.setProperty('--tilt-y', '0deg')
  }

  return (
    <div ref={ref} onPointerMove={handleMove} onPointerLeave={reset} className={`tilt-card ${className}`}>
      {children}
    </div>
  )
}
