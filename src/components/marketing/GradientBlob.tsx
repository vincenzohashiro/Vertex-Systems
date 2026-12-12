type Tone = 'brand' | 'violet'
type Size = 'md' | 'lg' | 'xl'
type Position = 'top-center' | 'center'

// The ambient background blob hand-copied behind Hero, FlagshipProject,
// ContactForm, and ZelvariaCaseStudy. `tone="violet"` is reserved for the
// Flagship/Zelvaria spotlight sections; everywhere else uses `tone="brand"`.
const toneClasses: Record<Tone, string> = {
  brand: 'bg-gradient-to-br from-brand-400/30 via-sky-400/20 to-transparent dark:from-brand-500/20 dark:via-sky-500/10',
  violet: 'bg-gradient-to-br from-violet-600/30 via-brand-600/20 to-transparent',
}

const dimensionClasses: Record<Size, string> = {
  md: 'h-72 w-72',
  lg: 'h-96 w-[42rem]',
  xl: 'h-[32rem] w-[48rem]',
}

const topOffsetClasses: Record<Size, string> = {
  md: '-top-24',
  lg: '-top-32',
  xl: '-top-40',
}

const positionClasses: Record<Position, string> = {
  'top-center': 'left-1/2 -translate-x-1/2',
  center: 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2',
}

export default function GradientBlob({
  tone = 'brand',
  size = 'lg',
  position = 'top-center',
  animated = false,
  className = '',
}: {
  tone?: Tone
  size?: Size
  position?: Position
  /** Opt-in only — reserve for one blob per page so drift reads as ambient, not busy. */
  animated?: boolean
  className?: string
}) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute ${position === 'top-center' ? topOffsetClasses[size] : ''} ${positionClasses[position]} ${dimensionClasses[size]} rounded-full ${toneClasses[tone]} blur-3xl ${animated ? 'animate-aurora' : ''} ${className}`}
    />
  )
}
