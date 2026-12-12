import type { LucideIcon } from 'lucide-react'
import type { MouseEventHandler, ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Variant = 'solid' | 'outline' | 'inverse'
type Surface = 'light' | 'dark'
type Size = 'md' | 'sm'

const sizeClasses: Record<Size, string> = {
  md: 'h-11 px-5 text-[0.9375rem]',
  sm: 'h-9 px-4 text-sm',
}

const variantClasses: Record<Variant, Record<Surface, string>> = {
  solid: {
    light: 'bg-action text-white hover:bg-sky',
    dark: 'bg-action text-white hover:bg-sky',
  },
  outline: {
    light: 'border border-ink/25 text-ink hover:border-ink hover:bg-surface',
    dark: 'border border-white/25 text-white hover:border-white hover:bg-white/5',
  },
  inverse: {
    light: 'bg-band text-white hover:bg-action',
    dark: 'bg-white text-band hover:bg-slate-200',
  },
}

const base =
  'inline-flex items-center justify-center gap-2 rounded-[4px] font-semibold transition-colors duration-150 active:translate-y-px disabled:opacity-60'

interface CtaButtonProps {
  children: ReactNode
  variant?: Variant
  surface?: Surface
  size?: Size
  icon?: LucideIcon
  className?: string
  /** Renders as a react-router Link to an in-app route. */
  to?: string
  /** Router state for `to`, e.g. { scrollTo: 'contact' } to land on a Home section. */
  state?: unknown
  /** Renders as an external link (always opens in a new tab). */
  href?: string
  onClick?: MouseEventHandler
  type?: 'button' | 'submit'
  disabled?: boolean
}

export default function CtaButton({
  children,
  variant = 'solid',
  surface = 'light',
  size = 'md',
  icon: Icon,
  className = '',
  to,
  state,
  href,
  onClick,
  type = 'button',
  disabled,
}: CtaButtonProps) {
  const classes = `${base} ${sizeClasses[size]} ${variantClasses[variant][surface]} ${className}`
  const content = (
    <>
      {children}
      {Icon && <Icon size={16} aria-hidden />}
    </>
  )

  if (to) {
    return (
      <Link to={to} state={state} onClick={onClick} className={classes}>
        {content}
      </Link>
    )
  }

  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {content}
      </a>
    )
  }

  return (
    <button type={type} onClick={onClick} disabled={disabled} className={classes}>
      {content}
    </button>
  )
}
