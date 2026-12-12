import { Outlet, useLocation } from 'react-router-dom'
import { useCrmMode } from '../lib/crmMode'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

// Keyed by the path below the CRM's base (/systems/crm or /demo/crm).
const titles: Record<string, string> = {
  '': 'Dashboard',
  '/leads': 'Leads',
  '/leads/new': 'Add Lead',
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
  const { base } = useCrmMode()
  const title = titles[pathname.slice(base.length)] ?? 'Vertex Systems'

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title={title} />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
