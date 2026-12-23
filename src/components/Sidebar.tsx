import {
  LayoutDashboard,
  Users,
  UserPlus,
  UserCheck,
  CalendarCheck,
  ListChecks,
  StickyNote,
  Activity,
  BarChart3,
  Shield,
  Clock,
  Landmark,
} from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useCrmMode } from '../lib/crmMode'
import { useMe } from '../lib/team'
import ClockWidget from './ClockWidget'
import VertexMark from './VertexMark'

const links = [
  { to: '', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/leads', label: 'Leads', icon: Users, end: true },
  { to: '/leads/new', label: 'Add Lead', icon: UserPlus },
  { to: '/customers', label: 'Customers', icon: UserCheck },
  { to: '/appointments', label: 'Appointments', icon: CalendarCheck },
  { to: '/tasks', label: 'Tasks', icon: ListChecks },
  { to: '/notes', label: 'Notes', icon: StickyNote },
  { to: '/activity', label: 'Activity', icon: Activity },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/finance', label: 'Finance', icon: Landmark, adminOnly: true },
  { to: '/time', label: 'Time', icon: Clock, realOnly: true },
  { to: '/team', label: 'Team', icon: Shield, realOnly: true },
]

/** Always visible on desktop; slides over the page on phones and tablets. */
export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { demo, base } = useCrmMode()
  const { isAdmin } = useMe()
  // Finance is for admins only; the database refuses everyone else as well.
  const visibleLinks = links.filter((link) => !(demo && 'realOnly' in link) && !(!isAdmin && 'adminOnly' in link))

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <>
    <div
      aria-hidden
      onClick={onClose}
      className={`fixed inset-0 z-30 bg-slate-950/50 transition-opacity duration-300 lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
    />
    {/* Phones and tablets: a drawer that slides in from the left. Desktop: always shown. */}
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex h-full w-72 max-w-[85vw] shrink-0 flex-col border-r border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] transition-[transform,visibility] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none lg:static lg:visible lg:w-60 lg:translate-x-0 lg:pb-0 dark:border-slate-800 dark:bg-slate-900 ${
        open ? 'visible translate-x-0' : 'invisible -translate-x-full'
      }`}
    >
      <Link to="/" className="flex items-center gap-2 px-5 py-5">
        <VertexMark className="h-8 w-auto" />
        <span className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
          Vertex Systems
        </span>
      </Link>
      <ClockWidget onNavigate={onClose} />
      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        {visibleLinks.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={`${base}${to}`}
            end={end}
            onClick={onClose}
            className={({ isActive }) =>
              `relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors lg:py-2 ${
                isActive
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <span className="absolute -left-3 h-5 w-1 rounded-r-full bg-blue-600" />}
                <Icon size={18} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-400 dark:border-slate-800">
        {demo ? 'Sample data. Changes are not saved.' : 'Vertex Systems team CRM'}
      </div>
    </aside>
    </>
  )
}
