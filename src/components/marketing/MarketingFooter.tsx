import { Link } from 'react-router-dom'
import { contact, divisions } from '../../data/divisions'
import { brand, inquiryPath, powerBank, systemDemos } from '../../data/marketing'
import { useAuth } from '../../lib/AuthContext'
import VertexMark from '../VertexMark'
import BusinessCard from './reel/BusinessCard'
import { Container } from './site'

const linkClass = 'text-sm text-slate-400 transition-colors hover:text-white'
const headClass = 'text-sm font-semibold text-white'

export default function MarketingFooter() {
  const { user } = useAuth()

  return (
    <footer className="on-ink bg-band text-slate-300">
      <Container className="py-16">
        <div className="mb-16 border-b border-white/10 pb-16 sm:pb-20">
          <BusinessCard />
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-12 md:gap-10">
          <div className="col-span-2 md:col-span-4">
            <Link to="/" className="inline-flex items-center gap-3" aria-label="Vertex Systems, home">
              <VertexMark tone="onDark" className="h-9 w-auto" />
              <span className="type-wide text-xl font-[750] text-white">Vertex Systems</span>
            </Link>
            <p className="type-wide mt-5 text-sm font-[720] uppercase tracking-[0.12em] text-sky">{brand.tagline}</p>
            <p className="mt-2 max-w-[38ch] text-sm leading-relaxed text-slate-400">
              {brand.positioning}, under one provider.
            </p>
          </div>

          <nav aria-label="Divisions" className="md:col-span-2">
            <p className={headClass}>Divisions</p>
            <ul className="mt-4 space-y-2.5">
              {divisions.map((division) => (
                <li key={division.key}>
                  <Link to={division.path} className={linkClass}>
                    {division.short}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/about" className={linkClass}>
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/team" className={linkClass}>
                  Team
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Our work" className="md:col-span-3">
            <p className={headClass}>Our work</p>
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
              <li>
                <Link to="/work/zelvaria" className={linkClass}>
                  Zelvaria case study
                </Link>
              </li>
            </ul>
          </nav>

          <div className="col-span-2 md:col-span-3">
            <p className={headClass}>Contact</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href={`mailto:${contact.email}`} className={`${linkClass} break-all`}>
                  {contact.email}
                </a>
              </li>
              <li className="text-slate-400">{contact.website}</li>
              <li className="text-slate-400">{contact.location}</li>
              <li className="pt-2">
                <Link to={inquiryPath()} className="text-sm font-semibold text-white underline decoration-sky underline-offset-[5px] hover:text-sky">
                  Inquire Now
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Vertex Systems</p>
          {/* The way in for employees. ProtectedRoute asks for a sign-in when needed. */}
          <Link to="/systems/crm" className="transition-colors hover:text-white">
            {user ? 'Dashboard' : 'Employees'}
          </Link>
        </div>
      </Container>
    </footer>
  )
}
