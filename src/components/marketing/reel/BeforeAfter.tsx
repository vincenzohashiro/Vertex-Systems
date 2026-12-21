import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { useReducedMotion } from './useMedia'

// Drag the divider to compare a business run on spreadsheets and chat threads
// with the same business on one connected system. On first view the divider
// sweeps once from "before" to the middle, to show that it moves. The two
// scenes are drawn in HTML, so they stay sharp and follow the site theme.
export default function BeforeAfter() {
  const reduce = useReducedMotion()
  const stage = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState(reduce ? 50 : 86)
  const [gliding, setGliding] = useState(false)
  const [touched, setTouched] = useState(false)
  const dragging = useRef(false)

  // The one-time sweep, when the stage first comes into view.
  useEffect(() => {
    if (reduce || touched) return
    const el = stage.current
    if (!el) return
    let timer = 0
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        seen.disconnect()
        timer = window.setTimeout(() => {
          setGliding(true)
          setPos(48)
        }, 500)
      },
      { threshold: 0.4 },
    )
    seen.observe(el)
    return () => {
      seen.disconnect()
      window.clearTimeout(timer)
    }
  }, [reduce, touched])

  const moveTo = (clientX: number) => {
    const box = stage.current?.getBoundingClientRect()
    if (!box) return
    setPos(Math.max(0, Math.min(100, ((clientX - box.left) / box.width) * 100)))
  }

  const takeOver = () => {
    setTouched(true)
    setGliding(false)
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    takeOver()
    dragging.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    moveTo(e.clientX)
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) moveTo(e.clientX)
  }
  const stopDrag = () => {
    dragging.current = false
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 4
    const next =
      e.key === 'ArrowLeft' || e.key === 'ArrowDown'
        ? pos - step
        : e.key === 'ArrowRight' || e.key === 'ArrowUp'
          ? pos + step
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? 100
              : null
    if (next === null) return
    e.preventDefault()
    takeOver()
    setPos(Math.max(0, Math.min(100, next)))
  }

  const rounded = Math.round(pos)

  return (
    <figure className="m-0">
      <div
        ref={stage}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        className={`ba-stage relative aspect-[4/5] cursor-ew-resize select-none overflow-hidden rounded-md border border-line bg-surface sm:aspect-[16/10] lg:aspect-[16/8] ${
          gliding ? 'is-gliding' : ''
        }`}
        style={{ '--pos': `${pos}%` } as CSSProperties}
      >
        <BeforeScene />
        <div className="ba-after absolute inset-0">
          <AfterScene />
        </div>

        <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-[3px] bg-band/85 px-2.5 py-1 text-xs font-semibold text-white sm:left-4 sm:top-4">
          Before
        </span>
        <span className="pointer-events-none absolute right-3 top-3 z-10 rounded-[3px] bg-action px-2.5 py-1 text-xs font-semibold text-white sm:right-4 sm:top-4">
          With Vertex
        </span>

        <div
          role="slider"
          tabIndex={0}
          aria-label="Compare before and after"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={rounded}
          aria-valuetext={`${100 - rounded}% connected system showing`}
          onKeyDown={onKeyDown}
          className="ba-handle absolute inset-y-0 z-20 -ml-px w-0.5 bg-white shadow-[0_0_0_1px_rgba(22,30,45,0.25)] outline-none"
        >
          <span className="ba-knob absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-band shadow-[0_4px_18px_rgba(22,30,45,0.28)]">
            <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 6-6 6 6 6M15 6l6 6-6 6" />
            </svg>
          </span>
        </div>
      </div>
      <figcaption className="mt-3 text-sm text-muted">
        Drag to compare: the same business before and after its work runs through one connected system. Example data.
      </figcaption>
    </figure>
  )
}

/* ---- Before: a shared spreadsheet, sticky notes and a busy group chat ------------- */

const sheet = [
  ['Maria S.', '0917 555 0142', 'call back??', 'Fri'],
  ['Santos Bldg', '', 'quote sent? ask J', ''],
  ['maria santos', '0917-555-0142', 'DUPLICATE?', 'Mon'],
  ['R. Lim', '#REF!', 'paid (check)', '12/3'],
  ['Dela Cruz Co', '0928 555 0190', '', 'overdue'],
  ['Lim, R', '', 'no answer x3', ''],
  ['Ocampo', '0905 555 0117', 'who has this', ''],
  ['Bayview clinic', '0917 555 0163', 'sent price list', '?'],
  ['santos bldg.', '', 'meeting moved', 'Thu?'],
  ['', '0928 555 0101', 'no name, from FB', ''],
  ['J. Reyes', '0915 555 0188', 'interested!!', 'ASAP'],
  ['Reyes, Joan', '0915-555-0188', 'DUPLICATE', ''],
  ['Tan Trading', '#N/A', 'lost? or paid', ''],
]

function BeforeScene() {
  return (
    <div aria-hidden className="absolute inset-0 bg-[#eef0f2] text-[#2b2f36] dark:bg-[#1b1f26] dark:text-[#c9ced6]">
      {/* Spreadsheet */}
      <div className="absolute inset-x-3 top-12 bottom-3 overflow-hidden rounded-sm border border-[#c9ced6] bg-white font-mono text-[10px] leading-none shadow-sm sm:left-4 sm:right-[34%] sm:top-14 sm:bottom-4 sm:text-[11px] dark:border-[#333a46] dark:bg-[#232831]">
        <div className="flex items-center gap-2 border-b border-[#c9ced6] bg-[#f6f7f8] px-2 py-1.5 font-sans text-[10px] text-[#6b7280] dark:border-[#333a46] dark:bg-[#20252d]">
          <span className="font-semibold text-[#1f7a43]">leads_FINAL_v3 (2).xlsx</span>
          <span className="hidden sm:inline">· edited by 4 people</span>
        </div>
        <div className="grid grid-cols-[1.1fr_1fr_1.2fr_0.6fr]">
          {['Name', 'Phone', 'Status', 'Follow up'].map((h) => (
            <div key={h} className="border-b border-r border-[#d8dce2] bg-[#f1f3f5] px-1.5 py-1.5 font-sans font-semibold dark:border-[#333a46] dark:bg-[#272d37]">
              {h}
            </div>
          ))}
          {sheet.map((row, r) =>
            row.map((cell, c) => (
              <div
                key={`${r}-${c}`}
                className={`truncate border-b border-r border-[#e3e6ea] px-1.5 py-[7px] dark:border-[#2d333d] ${
                  cell === '#REF!' || cell === 'overdue' ? 'bg-[#fde2e1] text-[#b42318] dark:bg-[#4a2423] dark:text-[#ffb4ab]' : ''
                } ${cell.includes('DUPLICATE') ? 'bg-[#fff4c2] dark:bg-[#4a4020]' : ''}`}
              >
                {cell || '\u00a0'}
              </div>
            )),
          )}
        </div>
      </div>

      {/* Sticky notes */}
      <div className="absolute right-4 top-14 hidden w-[27%] rotate-[3deg] bg-[#ffe680] p-3 font-[cursive] text-[13px] leading-snug text-[#3d3200] shadow-md sm:block">
        follow up Santos TUES!!
        <br />
        invoice #?? ask Jason
      </div>
      <div className="absolute bottom-[38%] right-[6%] hidden w-[22%] -rotate-[4deg] bg-[#ffc8d6] p-3 font-[cursive] text-[13px] leading-snug text-[#4a1022] shadow-md md:block">
        who took the Ocampo call?
      </div>

      {/* Group chat */}
      <div className="absolute bottom-4 left-6 right-6 rounded-lg bg-white p-2.5 text-[11px] shadow-lg sm:left-auto sm:right-4 sm:w-[30%] dark:bg-[#232831]">
        <div className="mb-1.5 flex items-center justify-between font-sans text-[10px] font-semibold text-[#6b7280]">
          <span>Team chat</span>
          <span className="rounded-full bg-[#e5484d] px-1.5 py-px text-white">14</span>
        </div>
        <p className="rounded-md bg-[#f1f3f5] px-2 py-1.5 dark:bg-[#2d333d]">Did anyone reply to the Santos inquiry?</p>
        <p className="mt-1 ml-6 rounded-md bg-[#dcf8c6] px-2 py-1.5 text-[#1f3d10] dark:bg-[#2a4220] dark:text-[#cfe9bd]">I thought you did 😅</p>
      </div>
    </div>
  )
}

/* ---- After: one CRM view with the pipeline and the automation working -------------- */

const pipeline = [
  { stage: 'New', cards: [['Santos Building', '₱48,000'], ['Ocampo Realty', '₱26,500']] },
  { stage: 'Contacted', cards: [['R. Lim Trading', '₱31,000']] },
  { stage: 'Proposal', cards: [['Dela Cruz Co.', '₱92,000'], ['Maria Santos', '₱18,000']] },
  { stage: 'Won', cards: [['Bayview Clinic', '₱64,000']] },
]

const automations = [
  ['Follow-up email sent to Santos Building', '9:02'],
  ['New lead from the website given an owner', '9:15'],
  ['Payment from Bayview Clinic matched to its invoice', '10:40'],
  ['Reminder set: call Ocampo Realty tomorrow', '11:05'],
  ['Weekly report ready', '12:00'],
]

function AfterScene() {
  return (
    <div aria-hidden className="absolute inset-0 flex bg-paper text-ink">
      <div className="hidden w-[15%] shrink-0 flex-col gap-2 border-r border-line bg-surface p-3 pt-14 sm:flex">
        {['Dashboard', 'Leads', 'Customers', 'Tasks', 'Reports'].map((item, i) => (
          <span key={item} className={`rounded px-2 py-1.5 text-[11px] font-medium ${i === 1 ? 'bg-action text-white' : 'text-muted'}`}>
            {item}
          </span>
        ))}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-3 pt-12 sm:p-4 sm:pt-14">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[
            ['New leads this week', '24'],
            ['Follow-ups due', '3'],
            ['Won this month', '₱182K'],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md border border-line bg-surface p-2 sm:p-3">
              <p className="truncate text-[10px] text-muted sm:text-[11px]">{label}</p>
              <p className="type-narrow mt-1 text-xl font-[650] leading-none sm:text-[1.75rem]">{value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {pipeline.map((col) => (
            <div key={col.stage} className="flex flex-col gap-1.5 rounded-md bg-paper-deep p-2">
              <p className="flex items-center justify-between text-[10px] font-semibold text-muted sm:text-[11px]">
                {col.stage}
                <span className="tabular-nums">{col.cards.length}</span>
              </p>
              {col.cards.map(([name, value]) => (
                <div key={name} className="rounded border border-line bg-surface px-2 py-1.5">
                  <p className="truncate text-[11px] font-semibold">{name}</p>
                  <p className="text-[10px] tabular-nums text-muted">{value}</p>
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-hidden rounded-md border border-line bg-surface p-2 sm:p-3">
          <p className="text-[10px] font-semibold text-muted sm:text-[11px]">Done automatically today</p>
          <ul className="mt-1.5 space-y-1.5">
            {automations.map(([text, when]) => (
              <li key={text} className="flex items-center gap-2 text-[11px]">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                <span className="min-w-0 flex-1 truncate">{text}</span>
                <span className="hidden shrink-0 tabular-nums text-muted sm:inline">{when}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
