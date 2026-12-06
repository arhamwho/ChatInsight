import { useEffect, useState } from 'react'
import { Menu } from 'lucide-react'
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
    <header className="sticky top-0 z-30 border-b border-border/70 bg-white/85 backdrop-blur-md">
      <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="rounded-lg border border-border bg-white p-2 text-slate-600 lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
                {title}
              </h1>
              {health && !health.geminiConfigured ? (
                <Badge tone="warning">Gemini off</Badge>
              ) : null}
            </div>
            {subtitle ? (
              <p className="mt-0.5 hidden max-w-xl truncate text-sm text-slate-500 sm:block">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>

        <Link
          to="/settings"
          className="flex items-center gap-2.5 rounded-xl border border-border bg-white py-1.5 pl-1.5 pr-3"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">
            {initials(user)}
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-semibold text-slate-800">{user?.name || 'User'}</p>
            <p className="text-[11px] capitalize text-slate-400">{user?.role || 'analyst'}</p>
          </div>
        </Link>
      </div>
    </header>
  )
}
