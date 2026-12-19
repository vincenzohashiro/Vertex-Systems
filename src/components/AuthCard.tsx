import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import VertexMark from './VertexMark'

export const authInputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 transition-colors focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'

export const authLabelClass = 'mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400'

export const authButtonClass =
  'inline-flex w-full items-center justify-center rounded-lg bg-blue-600 py-2 text-sm font-medium text-white shadow-sm shadow-blue-600/20 transition-all hover:bg-blue-500 hover:shadow-md hover:shadow-blue-600/30 disabled:opacity-60 disabled:shadow-none'

export const authLinkClass = 'text-blue-600 hover:underline dark:text-blue-400'

/** The centred card used by the CRM's sign-in, sign-up and password pages. */
export default function AuthCard({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-slate-50 px-4 py-10 dark:bg-slate-950">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[36rem] -translate-x-1/2 rounded-full bg-gradient-to-br from-blue-400/20 via-sky-400/10 to-transparent blur-3xl"
      />
      <div className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8 shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900">
        <Link to="/" className="mb-6 flex items-center gap-2">
          <VertexMark className="h-9 w-auto" />
          <span className="font-display text-base font-bold text-slate-900 dark:text-slate-100">Vertex Systems</span>
        </Link>
        <h1 className="mb-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h1>
        {intro && <div className="mb-6 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{intro}</div>}
        {children}
      </div>
    </div>
  )
}

/** Shown in place of a form when something must be said first. */
export function AuthNotice({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="mb-5 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
      {children}
    </p>
  )
}

/** Takes a one-time message left for this page (expired link, idle sign-out). */
export function takeNotice(key: string) {
  const notice = sessionStorage.getItem(key)
  if (notice) sessionStorage.removeItem(key)
  return notice
}
