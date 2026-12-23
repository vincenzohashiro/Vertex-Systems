import { Suspense, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import { useCrmMode } from '../lib/crmMode'
import { useIdleSignOut } from '../lib/useIdleSignOut'
import MobileTabBar from './MobileTabBar'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

// Keyed by the path below the CRM's base (/systems/crm or /demo/crm).
const titles: Record<string, string> = {
  '': 'Dashboard',
  '/leads': 'Leads',
  '/leads/new': 'Add Lead',
  '/time': 'Time Tracker',
  '/team': 'Team',
  '/customers': 'Customers',
  '/appointments': 'Appointments',
  '/tasks': 'Tasks',
  '/notes': 'Notes',
  '/activity': 'Activity',
  '/reports': 'Reports',
  '/finance': 'Finance',
}

export default function Layout() {
  const { pathname } = useLocation()
  const { base, demo } = useCrmMode()
  const { configured, user, signOut } = useAuth()
  useIdleSignOut(configured && !demo && Boolean(user), signOut)
  const title = titles[pathname.slice(base.length)] ?? 'Vertex Systems'

  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="flex h-dvh bg-slate-50 dark:bg-slate-950">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title={title} onMenu={() => setMenuOpen(true)} />
        {/* relative: anything absolutely positioned inside (screen-reader labels, menus)
            stays inside this scrolling area instead of stretching the whole page. */}
        <main className="relative flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-6 lg:pb-6">
          {/* Each page loads on first visit; the sidebar and top bar stay put meanwhile. */}
          <Suspense fallback={<p className="py-10 text-center text-sm text-slate-400">Loading...</p>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <MobileTabBar onMore={() => setMenuOpen(true)} />
    </div>
  )
}
