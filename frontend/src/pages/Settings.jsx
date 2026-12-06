import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import Card, { CardHeader } from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Skeleton from '../components/ui/Skeleton'
import { useAuth } from '../context/AuthContext'
import { healthApi } from '../services/api'
import { GEMINI_CONFIG_MESSAGE } from '../lib/apiError'

export default function Settings() {
  const { user, logout } = useAuth()
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setHealth(await healthApi.get())
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="space-y-6">
      <PageHeader description="System status, account details, and deployment notes." />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="API health" description="GET /api/health" />
          {loading ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <dl className="space-y-3 text-sm">
              <Row label="Service" value={health?.service} />
              <Row label="Status" value={health?.status} />
              <Row
                label="MongoDB"
                value={health?.mongo?.connected ? 'Connected' : 'Disconnected'}
                badge={health?.mongo?.connected ? 'success' : 'danger'}
              />
              <Row
                label="Gemini"
                value={health?.geminiConfigured ? 'Configured' : 'Not configured'}
                badge={health?.geminiConfigured ? 'success' : 'warning'}
              />
              <Row label="Demo data present" value={health?.demoMode ? 'Yes' : 'No'} />
            </dl>
          )}
          {!loading && !health?.geminiConfigured ? (
            <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">{GEMINI_CONFIG_MESSAGE}</p>
          ) : null}
        </Card>

        <Card>
          <CardHeader title="Account" />
          <dl className="space-y-3 text-sm">
            <Row label="Name" value={user?.name} />
            <Row label="Email" value={user?.email} />
            <Row label="Role" value={user?.role} />
          </dl>
          <p className="mt-4 text-xs text-slate-500">Password change is not implemented in this MVP. Use register or seed admin credentials.</p>
          <Button variant="danger" className="mt-4" onClick={logout}>
            Log out
          </Button>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Environment variables" />
          <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
            <li>
              <code className="rounded bg-slate-100 px-1">MONGODB_URI</code> / <code className="rounded bg-slate-100 px-1">USE_MEMORY_DB</code> — database
            </li>
            <li>
              <code className="rounded bg-slate-100 px-1">GEMINI_API_KEY</code> — enables Gemini analysis, insights, reports, evaluation
            </li>
            <li>
              <code className="rounded bg-slate-100 px-1">JWT_SECRET</code>, <code className="rounded bg-slate-100 px-1">JWT_EXPIRES_IN</code> — auth tokens
            </li>
            <li>
              <code className="rounded bg-slate-100 px-1">SEED_ON_START</code> — demo user and feedback on boot
            </li>
            <li>
              <code className="rounded bg-slate-100 px-1">VITE_API_BASE_URL</code> — optional frontend override (default proxied <code className="rounded bg-slate-100 px-1">/api</code>)
            </li>
          </ul>
          <p className="mt-4 text-sm text-slate-500">
            See <Link to="/about" className="font-semibold text-brand-600">About</Link> for case-study scope. Full setup
            (seed, Gemini, env vars) is documented in the repository root <strong>README.md</strong>.
          </p>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Security note" />
          <p className="text-sm leading-relaxed text-slate-600">
            JWTs are stored in browser localStorage for this demo. In production, prefer httpOnly cookies, HTTPS, rotated secrets, and rate-limited auth endpoints.
          </p>
        </Card>
      </div>
    </div>
  )
}

function Row({ label, value, badge }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="flex items-center gap-2 font-medium text-slate-900">
        {value ?? '—'}
        {badge ? <Badge tone={badge}>{badge === 'success' ? 'OK' : badge === 'warning' ? 'Check' : 'Issue'}</Badge> : null}
      </dd>
    </div>
  )
}