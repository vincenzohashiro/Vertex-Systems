import { ArrowRight } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'

// Shared building blocks for the public site (everything under .site).
// The CRM keeps its own components in ../ui.tsx.

/** Stagger position for .rise, .rule-draw and friends: style={stagger({ i: 2 })}. */
export const stagger = (vars: Record<string, number>) =>
  Object.fromEntries(Object.entries(vars).map(([key, value]) => [`--${key}`, value])) as CSSProperties

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1200px] px-6 sm:px-10 ${className}`}>{children}</div>
}

/** Section title + optional lede. No eyebrow label: the heading says what the section is. */
export function SectionHeader({
  title,
  lede,
  as: Tag = 'h2',
  onInk = false,
  className = '',
}: {
  title: ReactNode
  lede?: ReactNode
  as?: 'h1' | 'h2'
  onInk?: boolean
  className?: string
}) {
  return (
    <div data-reveal className={`rise ${className}`}>
      <Tag
        className={`type-wide text-[2.1rem] font-[760] leading-[1.02] sm:text-[2.6rem] ${onInk ? 'text-white' : 'text-ink'}`}
      >
        {title}
      </Tag>
      {lede && (
        <p className={`mt-4 max-w-[60ch] text-[1.0625rem] leading-relaxed ${onInk ? 'text-slate-300' : 'text-muted'}`}>
          {lede}
        </p>
      )}
    </div>
  )
}

/** Amber "live" light with a label: used for work that is still in progress. */
export function StatusLight({ children, onInk = false }: { children: ReactNode; onInk?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 text-sm font-medium ${onInk ? 'text-slate-200' : 'text-ink'}`}>
      <span className="h-2 w-2 rounded-full bg-signal shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-signal)_30%,transparent)]" />
      {children}
    </span>
  )
}

export function TextLink({
  to,
  href,
  children,
  onInk = false,
}: {
  to?: string
  href?: string
  children: ReactNode
  onInk?: boolean
}) {
  const className = `font-medium underline decoration-1 underline-offset-[5px] transition-colors ${
    onInk ? 'text-white decoration-sky hover:text-sky' : 'text-vblue decoration-vblue/40 hover:decoration-vblue'
  }`
  if (to) {
    return (
      <Link to={to} className={className}>
        {children}
      </Link>
    )
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  )
}

/** Back link at the top of inner pages. */
export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="text-sm font-medium text-muted transition-colors hover:text-ink">
      <span aria-hidden>‹ </span>
      {children}
    </Link>
  )
}

/** White panel for grouped content on paper. */
export function Panel({
  children,
  className = '',
  reveal = false,
}: {
  children: ReactNode
  className?: string
  /** Rise in when scrolled to. */
  reveal?: boolean
}) {
  return <div data-reveal={reveal || undefined} className={`${reveal ? 'rise ' : ''}rounded-md border border-line bg-surface p-6 ${className}`}>{children}</div>
}

/** Arrow that slides in on a hovered .link-row. */
export function RowArrow({ className = '' }: { className?: string }) {
  return <ArrowRight aria-hidden size={20} className={`link-arrow text-vblue ${className}`} />
}

/** Plain-text tags (tools, platforms): a comma-free inline list, not pills. */
export function ToolList({ items, onInk = false }: { items: string[]; onInk?: boolean }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
      {items.map((item) => (
        <li key={item} className={`text-sm ${onInk ? 'text-slate-400' : 'text-muted'}`}>
          {item}
        </li>
      ))}
    </ul>
  )
}
