import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import MarketingFooter from './MarketingFooter'
import MarketingNav from './MarketingNav'
import { useSiteTheme } from './theme'
import { useReveal } from './useReveal'

export default function MarketingLayout() {
  const { pathname, state } = useLocation()
  const { theme, toggle } = useSiteTheme()
  // Watch the whole site, not just <main>, so the footer's entrances play too.
  const site = useRef<HTMLDivElement>(null)
  useReveal(site)

  // HashRouter keeps the old scroll position between pages; start each page
  // at the top unless the link asked for a Home section (Home handles that).
  useEffect(() => {
    if (!(state as { scrollTo?: string } | null)?.scrollTo) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, state])

  return (
    <div ref={site} className="site min-h-screen" data-theme={theme}>
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
        className="sr-only z-50 bg-band px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <MarketingNav theme={theme} onToggleTheme={toggle} />
      <main id="main" tabIndex={-1} className="outline-none">
        <div key={pathname} className="page-enter">
          <Outlet />
        </div>
      </main>
      <MarketingFooter />
    </div>
  )
}
