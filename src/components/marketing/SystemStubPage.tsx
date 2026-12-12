import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Accent } from '../ui'
import { BackLink, Container, Panel } from './site'

interface SystemStubPageProps {
  title: string
  tagline: string
  // Kept for the existing stub pages' call sites; the redesign doesn't use per-demo colours.
  icon?: LucideIcon
  accent?: Accent
  features: string[]
  children?: ReactNode
}

export default function SystemStubPage({ title, tagline, features, children }: SystemStubPageProps) {
  return (
    <Container className="pb-24 pt-12">
      <BackLink to="/">Vertex Systems</BackLink>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-sm text-muted">Interactive preview</p>
          <h1 className="type-wide mt-2 text-[2.4rem] font-[760] leading-[1.02] text-ink sm:text-[3rem]">{title}</h1>
          <p className="mt-4 max-w-[48ch] text-[1.0625rem] leading-relaxed text-muted">{tagline}</p>

          <h2 className="mt-10 text-sm font-semibold text-ink">What it does</h2>
          <ul className="mt-3">
            {features.map((feature) => (
              <li key={feature} className="flex gap-3 border-t border-line py-3 text-ink">
                <span aria-hidden className="mt-[0.55em] h-[7px] w-[7px] shrink-0 rounded-full bg-vblue" />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7">
          {children ?? (
            <Panel>
              <p className="text-muted">A full interactive demo is in progress.</p>
            </Panel>
          )}
        </div>
      </div>
    </Container>
  )
}
