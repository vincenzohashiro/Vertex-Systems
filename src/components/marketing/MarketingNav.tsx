import { Menu, Moon, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { inquiryPath } from '../../data/marketing'
import { useAuth } from '../../lib/AuthContext'
import VertexMark from '../VertexMark'
import CtaButton from './CtaButton'
import { pageNav } from './navigation'
import type { SiteTheme } from './theme'

/** Team profiles count as About; case studies and demos as Technologies. */
function isCurrent(pathname: string, to: string) {
  if (to === '/') return pathname === '/'
  if (to === '/about' && pathname.startsWith('/team')) return true
  if (to === '/technologies' && (pathname.startsWith('/work') || pathname.startsWith('/systems'))) return true
  return pathname.startsWith(to)
}

const linkClass = 'nav-link text-[0.9375rem] font-medium text-muted transition-colors hover:text-ink'

export default function MarketingNav({ theme, onToggleTheme }: { theme: SiteTheme; onToggleTheme: () => void }) {
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const { user } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [lastPathname, setLastPathname] = useState(pathname)

  if (pathname !== lastPathname) {
    setLastPathname(pathname)
    setMenuOpen(false)
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`sticky top-0 z-30 border-b bg-paper/90 backdrop-blur-md transition-colors ${
        scrolled || menuOpen ? 'border-line' : 'border-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-6 sm:px-10">
        <Link to="/" className="flex items-center gap-2.5" aria-label="Vertex Systems, home">
          <VertexMark className="h-8 w-auto" />
          <span className="type-wide whitespace-nowrap text-[1.05rem] font-[750] text-ink">Vertex Systems</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-6 lg:flex xl:gap-7">
          {pageNav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              aria-current={isCurrent(pathname, item.to) ? 'page' : undefined}
              className={`${linkClass} aria-[current]:text-ink`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {/* Only signed-in employees see this. The sign-in link is in the footer. */}
          {user && (
            <Link to="/systems/crm" className={`${linkClass} mr-3 hidden xl:block`}>
              Dashboard
            </Link>
          )}
          <button
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className="rounded-[4px] p-2 text-muted transition-colors hover:bg-paper-deep hover:text-ink"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <span className="hidden sm:block">
            <CtaButton to={inquiryPath()} size="sm">
              Inquire Now
            </CtaButton>
          </span>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="rounded-[4px] p-2 text-ink hover:bg-paper-deep lg:hidden"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-menu" aria-label="Main" className="menu-enter border-t border-line bg-paper px-6 pb-6 pt-2 sm:px-10 lg:hidden">
          <ul>
            {pageNav.map((item) => (
              <li key={item.to} className="border-b border-line">
                <Link
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  aria-current={isCurrent(pathname, item.to) ? 'page' : undefined}
                  className="block py-3.5 text-base font-medium text-ink aria-[current]:text-vblue"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            {user && (
              <li className="border-b border-line">
                <Link to="/systems/crm" className="block py-3.5 text-base font-medium text-ink">
                  Dashboard
                </Link>
              </li>
            )}
          </ul>
          <CtaButton to={inquiryPath()} onClick={() => setMenuOpen(false)} className="mt-5 w-full">
            Inquire Now
          </CtaButton>
        </nav>
      )}
    </header>
  )
}
