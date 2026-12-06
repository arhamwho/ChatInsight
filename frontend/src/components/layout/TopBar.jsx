import { useEffect, useState } from 'react'
import { Bell, Menu } from 'lucide-react'
import { Link } from 'react-router-dom'
import Badge from '../ui/Badge'
import { useAuth } from '../../context/AuthContext'
import { healthApi } from '../../services/api'

function initials(user) {
  if (!user?.name) return '?'
  return user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export default function TopBar({ title, subtitle, onMenuClick }) {
  const { user } = useAuth()
  const [health, setHealth] = useState(null)

  useEffect(() => {
    healthApi.get().then(setHealth).catch(() => {})
  }, [])

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-white/80 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="rounded-xl border border-border bg-white p-2.5 text-slate-600 shadow-sm lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
              {health?.demoMode ? <Badge tone="neutral">Includes demo data</Badge> : null}
              {health && !health.geminiConfigured ? <Badge tone="warning">Gemini off</Badge> : null}
            </div>
            {subtitle ? <p className="mt-1 hidden max-w-2xl text-sm text-slate-500 sm:block">{subtitle}</p> : null}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/feedback"
            className="hidden rounded-xl border border-border bg-slate-50 px-3 py-2 text-sm text-slate-600 hover:bg-white md:block"
          >
            Search feedback →
          </Link>

          <button
            type="button"
            className="relative rounded-xl border border-border bg-white p-2.5 text-slate-600 shadow-sm transition hover:bg-slate-50"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
          </button>

          <Link to="/settings" className="flex items-center gap-2.5 rounded-xl border border-border bg-white py-1.5 pl-1.5 pr-3 shadow-sm">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">
              {initials(user)}
            </div>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold text-slate-800">{user?.name || 'User'}</p>
              <p className="text-[11px] text-slate-400 capitalize">{user?.role || 'analyst'}</p>
            </div>
          </Link>
        </div>
      </div>
    </header>
  )
}