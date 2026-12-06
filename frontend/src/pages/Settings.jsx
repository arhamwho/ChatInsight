import { useCallback, useEffect, useState } from 'react'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import Card, { CardHeader } from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Skeleton from '../components/ui/Skeleton'
import { useAuth } from '../context/AuthContext'
import { healthApi } from '../services/api'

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
      <PageHeader description="Manage your account and review system connectivity." />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="System status" />
          {loading ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <dl className="space-y-3 text-sm">
              <Row label="API" value={health?.status === 'ok' ? 'Operational' : 'Degraded'} badge={health?.status === 'ok' ? 'success' : 'danger'} />
              <Row
                label="Database"
                value={health?.mongo?.connected ? 'Connected' : 'Disconnected'}
                badge={health?.mongo?.connected ? 'success' : 'danger'}
              />
              <Row
                label="AI engine"
                value={health?.geminiConfigured ? 'Connected' : 'Unavailable'}
                badge={health?.geminiConfigured ? 'success' : 'warning'}
              />
            </dl>
          )}
        </Card>

        <Card>
          <CardHeader title="Account" />
          <dl className="space-y-3 text-sm">
            <Row label="Name" value={user?.name} />
            <Row label="Email" value={user?.email} />
            <Row label="Role" value={user?.role} />
          </dl>
          <Button variant="secondary" className="mt-6" onClick={logout}>
            Sign out
          </Button>
        </Card>
      </div>
    </div>
  )
}

function Row({ label, value, badge }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-2 last:border-0">
      <dt className="text-slate-500">{label}</dt>
      <dd className="flex items-center gap-2 font-medium text-slate-900">
        {value || '—'}
        {badge ? <Badge tone={badge}>{badge === 'success' ? 'OK' : badge === 'warning' ? 'Check' : 'Error'}</Badge> : null}
      </dd>
    </div>
  )
}
