import { Link } from 'react-router-dom'
import { brand, inquiryPath, powerBank, systemDemos } from '../../data/marketing'
import { useAuth } from '../../lib/AuthContext'
import VertexMark from '../VertexMark'
import { sectionNav, useGoToSection } from './navigation'
import { Container } from './site'

const linkClass = 'text-sm text-slate-400 transition-colors hover:text-white'

export default function MarketingFooter() {
  const goToSection = useGoToSection()
  const { user } = useAuth()

  return (
    <footer className="on-ink bg-band text-slate-300">
      <Container className="py-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-12 md:gap-12">
          <div className="col-span-2 md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-3" aria-label="Vertex Systems, home">
              <VertexMark tone="onDark" className="h-9 w-auto" />
              <span className="type-wide text-xl font-[750] text-white">Vertex Systems</span>
            </Link>
            <p className="mt-3 max-w-[40ch] text-sm leading-relaxed text-slate-400">
              {brand.tagline} {brand.positioning}, based in the Philippines.
            </p>
          </div>

          <nav aria-label="Site" className="md:col-span-3">
            <p className="text-sm font-semibold text-white">Site</p>
            <ul className="mt-4 space-y-2.5">
              {sectionNav.map((item) => (
                <li key={item.id}>
                  <button onClick={() => goToSection(item.id)} className={linkClass}>
                    {item.label}
                  </button>
                </li>
              ))}
              <li>
                <Link to="/team" className={linkClass}>
                  Team
                </Link>
              </li>
              <li>
                <Link to={inquiryPath()} className={linkClass}>
                  Inquiries
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Client work and case study" className="md:col-span-4">
            <p className="text-sm font-semibold text-white">Built for clients</p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link to={powerBank.path} className={linkClass}>
                  {powerBank.title}
                </Link>
              </li>
              {systemDemos.map((demo) => (
                <li key={demo.href}>
                  <Link to={demo.href} className={linkClass}>
                    {demo.title}
                  </Link>
                </li>
              ))}
            </ul>

            <p className="mt-8 text-sm font-semibold text-white">Case study</p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link to="/work/zelvaria" className={linkClass}>
                  Zelvaria
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-14 flex flex-col justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Vertex Systems</p>
          <div className="flex gap-6">
            {/* The way in for employees. ProtectedRoute asks for a sign-in when needed. */}
            <Link to="/systems/crm" className="transition-colors hover:text-white">
              {user ? 'Dashboard' : 'Employees'}
            </Link>
            <Link to={inquiryPath()} className="text-slate-400 transition-colors hover:text-white">
              Discuss your project
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  )
}
