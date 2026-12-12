import type { ReactNode } from 'react'
import Reveal from './Reveal'

type Tone = 'light' | 'dark'
type Align = 'left' | 'center'

// The eyebrow-label + heading (+ optional description) block repeated at the
// top of every marketing section. Centralizing it means one place to tune
// the editorial type scale, and `tone="dark"` gives Flagship/Zelvaria's
// spotlight sections the same structure without forcing their violet mood
// to match the rest of the (otherwise light) site.
export default function SectionHeading({
  eyebrow,
  children,
  description,
  tone = 'light',
  align = 'left',
  as: Tag = 'h2',
  delay = 0,
  className = '',
}: {
  eyebrow?: string
  children: ReactNode
  description?: ReactNode
  tone?: Tone
  align?: Align
  as?: 'h1' | 'h2'
  delay?: number
  className?: string
}) {
  const eyebrowClass = tone === 'dark' ? 'text-violet-300' : 'text-brand-600 dark:text-brand-400'
  const headingClass = tone === 'dark' ? 'text-white' : 'text-slate-900 dark:text-slate-100'
  const descriptionClass = tone === 'dark' ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
  const alignClass = align === 'center' ? 'text-center' : ''

  return (
    <Reveal delay={delay} className={`${alignClass} ${className}`}>
      {eyebrow && <p className={`text-xs font-semibold uppercase tracking-wide ${eyebrowClass}`}>{eyebrow}</p>}
      <Tag
        className={`${eyebrow ? 'mt-2' : ''} font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl ${headingClass}`}
      >
        {children}
      </Tag>
      {description && (
        <p className={`mt-3 max-w-2xl text-sm leading-relaxed sm:text-base ${align === 'center' ? 'mx-auto' : ''} ${descriptionClass}`}>
          {description}
        </p>
      )}
    </Reveal>
  )
}
