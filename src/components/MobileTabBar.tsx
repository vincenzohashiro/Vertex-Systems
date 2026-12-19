import { LayoutDashboard, Menu, Plus, UserCheck, Users } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useCrmMode } from '../lib/crmMode'

const tabs = [
  { to: '', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/leads', label: 'Leads', icon: Users, end: true },
  { to: '/customers', label: 'Customers', icon: UserCheck, end: false },
]

const tabClass = (isActive: boolean) =>
  `flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
    isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
  }`

/** The CRM's main pages within thumb reach on phones. "More" opens the full menu. */
export default function MobileTabBar({ onMore }: { onMore: () => void }) {
  const { base } = useCrmMode()
  const [home, leads, customers] = tabs

  const tab = ({ to, label, icon: Icon, end }: (typeof tabs)[number]) => (
    <NavLink key={to} to={`${base}${to}`} end={end} className={({ isActive }) => tabClass(isActive)}>
      <Icon size={20} strokeWidth={2} />
      <span className="truncate">{label}</span>
    </NavLink>
  )

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-900/95"
    >
      <div className="mx-auto flex max-w-md items-stretch px-2">
        {tab(home)}
        {tab(leads)}
        <NavLink
          to={`${base}/leads/new`}
          aria-label="Add lead"
          className="flex flex-1 items-center justify-center py-1.5"
        >
          {({ isActive }) => (
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-full text-white shadow-md shadow-blue-600/30 transition-transform active:scale-95 ${
                isActive ? 'bg-blue-700' : 'bg-blue-600'
              }`}
            >
              <Plus size={22} strokeWidth={2.5} />
            </span>
          )}
        </NavLink>
        {tab(customers)}
        <button type="button" onClick={onMore} className={tabClass(false)}>
          <Menu size={20} strokeWidth={2} />
          <span>More</span>
        </button>
      </div>
    </nav>
  )
}
