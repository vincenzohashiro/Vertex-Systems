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
} from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { useCrmMode } from '../lib/crmMode'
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
  { to: '/team', label: 'Team', icon: Shield, realOnly: true },
]

export default function Sidebar() {
  const { demo, base } = useCrmMode()
  const visibleLinks = links.filter((link) => !(demo && 'realOnly' in link))

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <Link to="/" className="flex items-center gap-2 px-5 py-5">
        <VertexMark className="h-8 w-auto" />
        <span className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
          Vertex Systems
        </span>
      </Link>
      <nav className="flex-1 space-y-1 px-3">
        {visibleLinks.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={`${base}${to}`}
            end={end}
            className={({ isActive }) =>
              `relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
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
  )
}
