import { KeyRound, LogOut, Menu } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import { useCrmMode } from '../lib/crmMode'
import { useMe } from '../lib/team'

export default function Topbar({ title, onMenu }: { title: string; onMenu: () => void }) {
  const me = useMe()
  const { user, configured: supabaseConfigured, signOut } = useAuth()
  const { demo } = useCrmMode()
  const configured = supabaseConfigured && !demo

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 pt-[env(safe-area-inset-top)] sm:h-16 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onMenu}
          aria-label="Open menu"
          className="-ml-1 hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 sm:block lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <Menu size={20} />
        </button>
        <h1 className="truncate font-display text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h1>
        <span
          className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${
            configured
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
              : 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300'
          }`}
          title={
            demo
              ? 'Public demo: sample data, nothing you change is saved'
              : configured
                ? 'Connected to Supabase'
                : 'No Supabase project configured, showing demo data'
          }
        >
          {configured ? 'Live' : demo ? 'Sample data' : 'Demo data'}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-3">
        <span className="hidden max-w-[14rem] truncate text-sm text-slate-600 sm:block dark:text-slate-300">{me.name}</span>
        {demo && (
          <Link
            to="/"
            className="whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Exit demo
          </Link>
        )}
        {configured && user && (
          <Link
            to="/systems/crm/password"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            title="Change password"
            aria-label="Change password"
          >
            <KeyRound size={18} />
          </Link>
        )}
        {configured && user && (
          <button
            onClick={() => signOut()}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={18} />
          </button>
        )}
      </div>
    </header>
  )
}
