import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { Cog, Download, Globe, Layers, Mail, MonitorSmartphone, Phone, RotateCw } from 'lucide-react'
import { contact } from '../../../data/divisions'
import { assetPath } from '../../../lib/assetPath'
import { QR_PATH, QR_SIZE } from './qrCode'
import { useFinePointer, useReducedMotion } from './useMedia'

// The founder's business card, as an object you can pick up: it leans towards a mouse
// with a glare that follows it, flips over when clicked or tapped, and saves itself to
// the visitor's contacts as a vCard. Touch screens skip the lean; reduced motion swaps
// the flip for a crossfade.

const card = {
  name: 'Vincent Andrew Mangalili',
  first: 'Vincent Andrew',
  last: 'Mangalili',
  title: 'Founder & Technical Lead',
  phone: '+63 976 064 2071',
  email: contact.email,
  site: 'vertex-systems.online',
}

const MAX_TILT = 10 // degrees at the card's edge

function saveContact() {
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${card.last};${card.first};;;`,
    `FN:${card.name}`,
    'ORG:Vertex Systems',
    `TITLE:${card.title}`,
    `TEL;TYPE=CELL:${card.phone.replace(/\s/g, '')}`,
    `EMAIL;TYPE=WORK:${card.email}`,
    `URL:https://${card.site}`,
    'END:VCARD',
  ]
  const url = URL.createObjectURL(new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/vcard' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'vertex-systems.vcf'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function BusinessCard() {
  const [flipped, setFlipped] = useState(false)
  const fine = useFinePointer()
  const reduce = useReducedMotion()
  const tilt = useRef<HTMLDivElement>(null)
  const target = useRef({ x: 0, y: 0, glare: 0 })
  const frame = useRef(0)
  const leaning = fine && !reduce

  // Eases the card towards where the pointer wants it, so fast moves feel weighty
  // rather than jittery. Stops itself once it has settled.
  const step = useRef<() => void>(() => {})
  step.current = () => {
    const node = tilt.current
    if (!node) return
    const now = node.dataset
    const x = Number(now.x ?? 0)
    const y = Number(now.y ?? 0)
    const g = Number(now.g ?? 0)
    const t = target.current
    const nx = x + (t.x - x) * 0.14
    const ny = y + (t.y - y) * 0.14
    const ng = g + (t.glare - g) * 0.14
    now.x = String(nx)
    now.y = String(ny)
    now.g = String(ng)
    node.style.transform = `rotateX(${(-ny * MAX_TILT).toFixed(2)}deg) rotateY(${(nx * MAX_TILT).toFixed(2)}deg)`
    node.style.setProperty('--gx', `${(50 + nx * 50).toFixed(1)}%`)
    node.style.setProperty('--gy', `${(50 + ny * 50).toFixed(1)}%`)
    node.style.setProperty('--glare', ng.toFixed(3))
    const settled = Math.abs(t.x - nx) < 0.001 && Math.abs(t.y - ny) < 0.001 && Math.abs(t.glare - ng) < 0.002
    frame.current = settled ? 0 : requestAnimationFrame(() => step.current())
  }

  const kick = () => {
    if (!frame.current) frame.current = requestAnimationFrame(() => step.current())
  }

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  // Lean switched off (touch, reduced motion): put the card back flat.
  useEffect(() => {
    if (leaning || !tilt.current) return
    cancelAnimationFrame(frame.current)
    frame.current = 0
    target.current = { x: 0, y: 0, glare: 0 }
    tilt.current.removeAttribute('style')
    delete tilt.current.dataset.x
    delete tilt.current.dataset.y
    delete tilt.current.dataset.g
  }, [leaning])

  const onMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!leaning || event.pointerType !== 'mouse') return
    const box = event.currentTarget.getBoundingClientRect()
    target.current = {
      x: ((event.clientX - box.left) / box.width) * 2 - 1,
      y: ((event.clientY - box.top) / box.height) * 2 - 1,
      glare: 1,
    }
    kick()
  }

  const onLeave = () => {
    if (!leaning) return
    target.current = { x: 0, y: 0, glare: 0 }
    kick()
  }

  // Clicking a link on the card follows the link; anywhere else turns the card over.
  const onCardClick = (event: ReactMouseEvent) => {
    if ((event.target as HTMLElement).closest('a')) return
    setFlipped((f) => !f)
  }

  return (
    <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
      <div data-reveal className="rise lg:col-span-5">
        <p className="type-wide text-xs font-[720] uppercase tracking-[0.16em] text-sky">Our card</p>
        <h2 className="type-wide mt-3 text-3xl font-[750] leading-[1.08] text-white sm:text-4xl">Keep us in your pocket.</h2>
        <p className="mt-4 max-w-[42ch] text-[0.975rem] leading-relaxed text-slate-400">
          Turn the card over to scan it, or save it straight to your phone's contacts. Call, email or visit right from the
          front.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={saveContact}
            className="bcard-btn inline-flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-sm font-semibold text-[#0b1a33] hover:bg-sky"
          >
            <Download className="h-4 w-4" aria-hidden />
            Save contact
          </button>
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="bcard-btn inline-flex items-center gap-2 rounded-md border border-white/20 px-4 py-2.5 text-sm font-semibold text-white hover:border-white/50"
          >
            <RotateCw className="bcard-btn-icon h-4 w-4" data-turned={flipped || undefined} aria-hidden />
            {flipped ? 'Show the front' : 'Flip the card'}
          </button>
        </div>
      </div>

      <div data-reveal className="bcard-enter lg:col-span-7">
        <div className="bcard-size mx-auto w-full max-w-[34rem]">
          <div className="bcard-stage" onPointerMove={onMove} onPointerLeave={onLeave}>
            <div ref={tilt} className="bcard-tilt">
              <div
                className="bcard-flip"
                data-flipped={flipped || undefined}
                onClick={onCardClick}
                role="group"
                aria-roledescription="business card"
                aria-label={`${card.name}, ${card.title}, Vertex Systems. ${flipped ? 'Back' : 'Front'} side.`}
              >
                <Front hidden={flipped} />
                <Back hidden={!flipped} />
              </div>
            </div>
          </div>
          <p className="mt-4 text-center text-xs text-slate-500" aria-hidden>
            {leaning ? 'Move over the card, click to turn it over' : 'Tap the card to turn it over'}
          </p>
        </div>
      </div>
    </div>
  )
}

/** Blue diagonal stripes, as on the printed card: top right and bottom left. */
function Stripes({ tone }: { tone: 'light' | 'dark' }) {
  const a = tone === 'light' ? '#1d4ed8' : '#2f6bff'
  const b = tone === 'light' ? '#60a5fa' : '#7cb3ff'
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 350 200" preserveAspectRatio="none" aria-hidden>
      <polygon points="262,0 290,0 350,52 350,76" fill={a} />
      <polygon points="298,0 314,0 350,31 350,45" fill={b} />
      <polygon points="322,0 350,0 350,22" fill={a} />
      <polygon points="0,150 0,166 34,200 18,200" fill={b} />
      <polygon points="0,174 0,184 16,200 6,200" fill={a} />
    </svg>
  )
}

function Glare() {
  return <span className="bcard-glare" aria-hidden />
}

function Front({ hidden }: { hidden: boolean }) {
  const linkTab = hidden ? -1 : undefined
  return (
    <div className="bcard-face bcard-front" inert={hidden} aria-hidden={hidden}>
      <Stripes tone="light" />
      <span className="bcard-sheen" aria-hidden />
      <div className="relative flex h-full flex-col justify-between p-[6.5cqw]">
        <div className="flex items-center gap-[2.6cqw]">
          <img src={assetPath('/vertex-mark.svg')} alt="" className="h-[11cqw] w-auto" />
          <div>
            <p className="type-wide text-[5.4cqw] font-[800] leading-[0.95] tracking-[0.02em] text-[#0b1a33]">
              VERTEX
              <br />
              SYSTEMS
            </p>
            <p className="mt-[1.2cqw] text-[1.75cqw] font-semibold uppercase tracking-[0.14em] text-[#1d4ed8]">
              Business systems • Automation • Software
            </p>
          </div>
        </div>

        <div className="flex items-end justify-between gap-[3cqw]">
          <div className="min-w-0">
            <p className="type-wide text-[4.3cqw] font-[760] leading-tight text-[#0b1a33]">{card.name}</p>
            <p className="mt-[0.6cqw] text-[2.6cqw] font-semibold text-[#1d4ed8]">{card.title}</p>
            <span className="mt-[2cqw] block h-[0.4cqw] w-[9cqw] rounded-full bg-[#1d4ed8]" aria-hidden />
          </div>
        </div>

        <ul className="space-y-[1.1cqw] text-[2.45cqw] font-medium text-[#1e293b]">
          <li>
            <a href={`tel:${card.phone.replace(/\s/g, '')}`} tabIndex={linkTab} className="bcard-link">
              <Phone className="bcard-ico" aria-hidden />
              {card.phone}
            </a>
          </li>
          <li>
            <a href={`mailto:${card.email}`} tabIndex={linkTab} className="bcard-link">
              <Mail className="bcard-ico" aria-hidden />
              {card.email}
            </a>
          </li>
          <li>
            <a href={`https://${card.site}`} tabIndex={linkTab} className="bcard-link">
              <Globe className="bcard-ico" aria-hidden />
              {card.site}
            </a>
          </li>
        </ul>
      </div>
      <Glare />
    </div>
  )
}

const pillars = [
  { label: 'Business systems', Icon: MonitorSmartphone },
  { label: 'Automation', Icon: Cog },
  { label: 'Software', Icon: Layers },
]

function Back({ hidden }: { hidden: boolean }) {
  return (
    <div className="bcard-face bcard-back" inert={hidden} aria-hidden={hidden}>
      <Stripes tone="dark" />
      <div className="relative flex h-full items-stretch justify-between gap-[4cqw] p-[6.5cqw]">
        <div className="flex min-w-0 flex-col justify-between">
          <div>
            <p className="type-wide text-[5cqw] font-[800] leading-none tracking-[0.03em] text-white">VERTEX SYSTEMS</p>
            <p className="mt-[2cqw] max-w-[30ch] text-[2.7cqw] leading-snug text-slate-300">
              We build the systems behind modern businesses.
            </p>
          </div>
          <ul className="flex gap-[4cqw]">
            {pillars.map(({ label, Icon }) => (
              <li key={label} className="flex flex-col items-start gap-[1.2cqw]">
                <span className="grid h-[7cqw] w-[7cqw] place-items-center rounded-[1.4cqw] border border-[#7cb3ff]/40 text-[#7cb3ff]">
                  <Icon className="h-[3.8cqw] w-[3.8cqw]" aria-hidden />
                </span>
                <span className="text-[1.6cqw] font-semibold uppercase tracking-[0.12em] text-slate-300">{label}</span>
              </li>
            ))}
          </ul>
          <p className="type-wide text-[2.4cqw] font-[760] tracking-[0.22em] text-[#7cb3ff]">BUILD. OPERATE. GROW.</p>
        </div>

        <div className="flex shrink-0 flex-col items-center justify-center gap-[1.6cqw]">
          <div className="relative rounded-[1.6cqw] bg-white p-[1.6cqw]">
            <svg
              viewBox={`-1 -1 ${QR_SIZE + 2} ${QR_SIZE + 2}`}
              className="block h-[24cqw] w-[24cqw]"
              shapeRendering="crispEdges"
              role="img"
              aria-label={`QR code for ${card.site}`}
            >
              <path d={QR_PATH} fill="#0b1a33" />
            </svg>
            <span className="absolute left-1/2 top-1/2 grid h-[6cqw] w-[6cqw] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[1cqw] bg-white">
              <img src={assetPath('/vertex-mark.svg')} alt="" className="h-[4.4cqw] w-auto" />
            </span>
          </div>
          <p className="text-[1.9cqw] font-medium tracking-[0.04em] text-slate-300">{card.site}</p>
        </div>
      </div>
      <Glare />
    </div>
  )
}
