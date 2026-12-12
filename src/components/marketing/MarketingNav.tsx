import { Menu, Moon, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import VertexMark from '../VertexMark'
import CtaButton from './CtaButton'
import { sectionNav, useGoToSection } from './navigation'
import type { SiteTheme } from './theme'

const linkClass = 'text-[0.9375rem] font-medium text-muted transition-colors hover:text-ink'

export default function MarketingNav({ theme, onToggleTheme }: { theme: SiteTheme; onToggleTheme: () => void }) {
  const { pathname } = useLocation()
  const goToSection = useGoToSection()
  const [scrolled, setScrolled] = useState(false)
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

  const go = (id: string) => {
    setMenuOpen(false)
    goToSection(id)
  }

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

        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          {sectionNav.map((item) => (
            <button key={item.id} onClick={() => go(item.id)} className={linkClass}>
              {item.label}
            </button>
          ))}
          <Link to="/team" className={`${linkClass} ${pathname.startsWith('/team') ? 'text-ink' : ''}`}>
            Team
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className="rounded-[4px] p-2 text-muted transition-colors hover:bg-paper-deep hover:text-ink"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <span className="hidden sm:block">
            <CtaButton onClick={() => go('contact')} size="sm">
              Start a project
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
        <nav id="mobile-menu" aria-label="Main" className="border-t border-line bg-paper px-6 pb-6 pt-2 sm:px-10 lg:hidden">
          <ul>
            {sectionNav.map((item) => (
              <li key={item.id} className="border-b border-line">
                <button onClick={() => go(item.id)} className="w-full py-3.5 text-left text-base font-medium text-ink">
                  {item.label}
                </button>
              </li>
            ))}
            <li className="border-b border-line">
              <Link to="/team" className="block py-3.5 text-base font-medium text-ink">
                Team
              </Link>
            </li>
          </ul>
          <CtaButton onClick={() => go('contact')} className="mt-5 w-full">
            Start a project
          </CtaButton>
        </nav>
      )}
    </header>
  )
}
