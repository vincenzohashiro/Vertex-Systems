import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import { useCrmMode } from '../lib/crmMode'
import { useIdleSignOut } from '../lib/useIdleSignOut'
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
}

export default function Layout() {
  const { pathname } = useLocation()
  const { base, demo } = useCrmMode()
  const { configured, user, signOut } = useAuth()
  useIdleSignOut(configured && !demo && Boolean(user), signOut)
  const title = titles[pathname.slice(base.length)] ?? 'Vertex Systems'

  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title={title} onMenu={() => setMenuOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
