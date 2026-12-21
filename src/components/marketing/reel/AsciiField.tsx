import { useEffect, useRef } from 'react'

// A faint field of characters behind the hero: overlapping waves, drawn as text.
// It is decoration only, so it is hidden from screen readers, never takes the
// pointer, pauses when off screen or in a background tab, and draws a single
// still frame when the visitor prefers less motion.
const RAMP = ' .·:-=+*#'
const CELL_H = 16
const FPS = 18

export default function AsciiField({ className = '' }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let cols = 0
    let rows = 0
    let color = ''
    let frame = 0
    let last = 0
    let visible = true
    const start = performance.now()

    const readColor = () => {
      color = getComputedStyle(el).color
    }

    const resize = () => {
      const { width, height } = el.getBoundingClientRect()
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      el.width = Math.round(width * ratio)
      el.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.font = `13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
      ctx.textBaseline = 'top'
      // Measure the font's real character width, so each row reaches the right edge.
      cols = Math.ceil(width / Math.max(4, ctx.measureText('M').width))
      rows = Math.ceil(height / CELL_H)
    }

    const draw = (now: number) => {
      const t = (now - start) / 1000
      ctx.clearRect(0, 0, el.width, el.height)
      ctx.fillStyle = color
      for (let y = 0; y < rows; y++) {
        let line = ''
        for (let x = 0; x < cols; x++) {
          const v =
            Math.sin(x * 0.075 + t * 0.9) +
            Math.sin(y * 0.19 - t * 0.6) +
            Math.sin((x + y * 1.6) * 0.045 + t * 0.4)
          // v runs from -3 to 3; keep the low half blank so the field breathes.
          const n = Math.max(0, (v + 0.6) / 3.6)
          line += RAMP[Math.min(RAMP.length - 1, Math.floor(n * RAMP.length))]
        }
        ctx.fillText(line, 0, y * CELL_H)
      }
    }

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      if (now - last < 1000 / FPS) return
      last = now
      draw(now)
    }

    const play = () => {
      cancelAnimationFrame(frame)
      if (still) draw(start + 4000)
      else if (visible && !document.hidden) frame = requestAnimationFrame(loop)
    }

    readColor()
    resize()
    play()

    const sized = new ResizeObserver(() => {
      resize()
      if (still) draw(start + 4000)
    })
    sized.observe(el)

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      play()
    })
    seen.observe(el)

    // The colour comes from the theme, which the site switches with data-theme.
    const site = el.closest('.site')
    const themed = new MutationObserver(() => {
      readColor()
      if (still) draw(start + 4000)
    })
    if (site) themed.observe(site, { attributes: true, attributeFilter: ['data-theme'] })

    document.addEventListener('visibilitychange', play)
    return () => {
      cancelAnimationFrame(frame)
      sized.disconnect()
      seen.disconnect()
      themed.disconnect()
      document.removeEventListener('visibilitychange', play)
    }
  }, [])

  return <canvas ref={canvas} aria-hidden className={`pointer-events-none block h-full w-full ${className}`} />
}
