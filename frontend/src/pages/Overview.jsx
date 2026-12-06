import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { MessageSquareText, SmilePlus, Sparkles, Tags, TrendingUp } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import Card, { CardHeader } from '../components/ui/Card'
import DataSourceBadge from '../components/ui/DataSourceBadge'
import DateRangeFilter, { rangeToQuery } from '../components/ui/DateRangeFilter'
import ErrorState from '../components/ui/ErrorState'
import GeminiConfigBanner from '../components/ui/GeminiConfigBanner'
import Skeleton from '../components/ui/Skeleton'
import StatCard from '../components/ui/StatCard'
import Badge from '../components/ui/Badge'
import { useToast } from '../context/ToastContext'
import { formatNumber } from '../lib/utils'
import { aiApi, analyticsApi, feedbackApi } from '../services/api'

const PIE_COLORS = { Positive: '#10b981', Negative: '#f43f5e', Neutral: '#94a3b8' }

export default function Overview() {
  const toast = useToast()
  const [preset, setPreset] = useState('90d')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [overview, setOverview] = useState(null)
  const [trends, setTrends] = useState([])
  const [channels, setChannels] = useState(null)
  const [topTopics, setTopTopics] = useState([])
  const [recent, setRecent] = useState([])
  const [sourceMix, setSourceMix] = useState({ demo: 0, gemini: 0 })
  const [insightLoading, setInsightLoading] = useState(false)
  const [insightError, setInsightError] = useState(null)
  const [insights, setInsights] = useState(null)
  const [prevMonth, setPrevMonth] = useState(null)

  const params = useMemo(() => rangeToQuery(preset, from, to), [preset, from, to])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [ov, tr, ch, tp, list] = await Promise.all([
        analyticsApi.overview(params),
        analyticsApi.trends(params),
        analyticsApi.channels(params),
        analyticsApi.topics(params),
        feedbackApi.list({ limit: 8, sort: '-date', status: 'completed' }),
      ])
      setOverview(ov)
      setTrends(tr.trends || [])
      setChannels(ch.channels || {})
      setTopTopics(tp.topTopics || [])
      setRecent(list.data || [])

      const demo = ov?.sourceBreakdown?.demo ?? 0
      const gemini = ov?.sourceBreakdown?.gemini ?? 0
      setSourceMix({ demo, gemini })

      const end = ov?.dateRange?.to ? new Date(ov.dateRange.to) : new Date()
      const curStart = new Date(end.getFullYear(), end.getMonth(), 1)
      const prevStart = new Date(end.getFullYear(), end.getMonth() - 1, 1)
      const prevEnd = new Date(end.getFullYear(), end.getMonth(), 0, 23, 59, 59, 999)
      const [curOv, prevOv] = await Promise.all([
        analyticsApi.overview({
          from: curStart.toISOString().slice(0, 10),
          to: end.toISOString().slice(0, 10),
        }),
        analyticsApi.overview({
          from: prevStart.toISOString().slice(0, 10),
          to: prevEnd.toISOString().slice(0, 10),
        }),
      ])
      setPrevMonth({ current: curOv, previous: prevOv })
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [params])

  useEffect(() => {
    load()
  }, [load])

  async function generateInsights() {
    setInsightLoading(true)
    setInsightError(null)
    try {
      const body = { ...params }
      const result = await aiApi.generateInsights(body)
      setInsights(result.insights)
      toast.success('Executive insights generated')
    } catch (err) {
      setInsightError(err)
    } finally {
      setInsightLoading(false)
    }
  }

  const pieData = useMemo(() => {
    if (!overview?.sentiment) return []
    return Object.entries(overview.sentiment).map(([name, value]) => ({ name, value }))
  }, [overview])

  const channelBars = useMemo(() => {
    if (!channels) return []
    return Object.entries(channels)
      .map(([name, stats]) => ({ name: name.length > 14 ? name.slice(0, 12) + '…' : name, total: stats.total }))
      .filter((d) => d.total > 0)
      .sort((a, b) => b.total - a.total)
  }, [channels])

  const channelSentiment = useMemo(() => {
    if (!channels) return []
    return Object.entries(channels)
      .filter(([, s]) => s.total > 0)
      .map(([name, s]) => ({
        name: name.length > 12 ? name.slice(0, 10) + '…' : name,
        Positive: s.positive,
        Negative: s.negative,
        Neutral: s.neutral,
      }))
  }, [channels])

  const complaints = useMemo(
    () => overview?.complaintSamples?.slice(0, 4) || recent.filter((r) => r.sentiment === 'Negative').slice(0, 4),
    [overview, recent],
  )

  const complaintTopics = useMemo(
    () => overview?.commonComplaints?.slice(0, 6) || [],
    [overview],
  )

  const emerging = useMemo(() => topTopics.slice(0, 5), [topTopics])

  if (error && !overview) {
    return <ErrorState description={error.message} onRetry={load} />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        description="Live metrics from your MongoDB feedback store. Demo-labelled rows and Gemini analyses are shown separately when present."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {sourceMix.gemini > 0 ? <DataSourceBadge source="gemini" /> : null}
            {sourceMix.demo > 0 ? <DataSourceBadge source="demo" /> : null}
            <Link to="/import">
              <Button variant="secondary">Import data</Button>
            </Link>
          </div>
        }
      />

      <DateRangeFilter
        preset={preset}
        onPresetChange={setPreset}
        from={from}
        to={to}
        onFromChange={setFrom}
        onToChange={setTo}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)
        ) : (
          <>
            <StatCard label="Total feedback" value={formatNumber(overview?.totalFeedback ?? 0)} icon={MessageSquareText} accent="brand" />
            <StatCard label="Analysed" value={formatNumber(overview?.analyzed ?? 0)} hint={`${overview?.pendingAnalysis ?? 0} pending`} icon={TrendingUp} accent="brand" />
            <StatCard label="Positive" value={formatNumber(overview?.sentiment?.Positive ?? 0)} icon={SmilePlus} accent="success" />
            <StatCard label="Negative" value={formatNumber(overview?.sentiment?.Negative ?? 0)} accent="danger" />
            <StatCard label="Neutral" value={formatNumber(overview?.sentiment?.Neutral ?? 0)} accent="slate" />
            <StatCard label="Positive %" value={`${overview?.positivePct ?? 0}%`} icon={Tags} accent="success" />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Sentiment distribution" />
          {loading ? (
            <Skeleton className="mx-auto h-64 w-full max-w-xs rounded-xl" />
          ) : pieData.every((d) => d.value === 0) ? (
            <p className="py-12 text-center text-sm text-slate-500">No analysed feedback in this range.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2}>
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={PIE_COLORS[entry.name]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card>
          <CardHeader title="Monthly sentiment trend" />
          {loading ? (
            <Skeleton className="h-64 w-full rounded-xl" />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="Positive" stroke={PIE_COLORS.Positive} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Negative" stroke={PIE_COLORS.Negative} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Neutral" stroke={PIE_COLORS.Neutral} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card>
          <CardHeader title="Volume by channel" />
          {loading ? (
            <Skeleton className="h-64 w-full rounded-xl" />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={channelBars}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="total" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card>
          <CardHeader title="Top topics" />
          {loading ? (
            <Skeleton className="h-64 w-full rounded-xl" />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topTopics.map((t) => ({ name: t._id, count: t.count }))} layout="vertical" margin={{ left: 24 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader title="Sentiment by channel" />
        {loading ? (
          <Skeleton className="h-64 w-full rounded-xl" />
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={channelSentiment}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Positive" stackId="a" fill={PIE_COLORS.Positive} />
              <Bar dataKey="Neutral" stackId="a" fill={PIE_COLORS.Neutral} />
              <Bar dataKey="Negative" stackId="a" fill={PIE_COLORS.Negative} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Recent feedback" description="Latest completed analyses" />
          <ul className="divide-y divide-border">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="m-3 h-14" />)
              : recent.map((item) => (
                  <li key={item._id} className="flex flex-col gap-1 px-1 py-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm text-slate-800">{item.feedbackText}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {item.channel} · {item.date ? new Date(item.date).toLocaleDateString() : '—'}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone={item.sentiment === 'Positive' ? 'success' : item.sentiment === 'Negative' ? 'danger' : 'neutral'}>
                        {item.sentiment || '—'}
                      </Badge>
                      <DataSourceBadge source={item.analysisSource === 'gemini' ? 'gemini' : 'demo'} />
                    </div>
                  </li>
                ))}
          </ul>
          <Link to="/feedback" className="mt-2 inline-block text-sm font-semibold text-brand-600">
            View all →
          </Link>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Common complaints" description="Negative topic volume from MongoDB aggregations" />
            {complaintTopics.length > 0 ? (
              <ul className="mb-3 flex flex-wrap gap-2">
                {complaintTopics.map((c) => (
                  <Link key={c.topic} to={`/feedback?topic=${encodeURIComponent(c.topic)}&sentiment=Negative`}>
                    <Badge tone="danger">
                      {c.topic} ({c.count})
                    </Badge>
                  </Link>
                ))}
              </ul>
            ) : null}
            <ul className="space-y-2">
              {complaints.length === 0 ? (
                <p className="text-sm text-slate-500">No negative samples in this range.</p>
              ) : (
                complaints.map((c) => (
                  <li key={c._id || c.feedbackId} className="rounded-xl bg-rose-50/60 px-3 py-2 text-sm text-slate-700">
                    {c.feedbackText}
                  </li>
                ))
              )}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Emerging topic focus" />
            <ul className="flex flex-wrap gap-2">
              {emerging.map((t) => (
                <Link key={t._id} to={`/feedback?topic=${encodeURIComponent(t._id)}`}>
                  <Badge tone="brand">
                    {t._id} ({t.count})
                  </Badge>
                </Link>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      {prevMonth && !loading ? (
        <Card>
          <CardHeader title="Month-over-month comparison" />
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">This month volume</p>
              <p className="mt-1 text-2xl font-bold">{formatNumber(prevMonth.current.totalFeedback)}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Last month volume</p>
              <p className="mt-1 text-2xl font-bold">{formatNumber(prevMonth.previous.totalFeedback)}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Positive % (this month)</p>
              <p className="mt-1 text-2xl font-bold">{prevMonth.current.positivePct}%</p>
              <p className="text-xs text-slate-400">Was {prevMonth.previous.positivePct}%</p>
            </div>
          </div>
        </Card>
      ) : null}

      <Card>
        <CardHeader
          title="AI executive insight"
          description="Calls POST /ai/generate-insights when Gemini is configured."
          action={
            <Button onClick={generateInsights} disabled={insightLoading}>
              <Sparkles className="h-4 w-4" />
              {insightLoading ? 'Generating…' : 'Generate'}
            </Button>
          }
        />
        <GeminiConfigBanner error={insightError} />
        {insights ? (
          <div className="space-y-3 text-sm text-slate-700">
            {insights.summary ? <p className="font-medium">{insights.summary}</p> : null}
            {insights.keyFindings?.length ? (
              <LabelList title="Key findings" items={insights.keyFindings} />
            ) : null}
            {insights.risks?.length ? <LabelList title="Risks" items={insights.risks} /> : null}
            {insights.opportunities?.length ? <LabelList title="Opportunities" items={insights.opportunities} /> : null}
          </div>
        ) : !insightError ? (
          <p className="text-sm text-slate-500">Click Generate to produce insights from current aggregates.</p>
        ) : null}
      </Card>
    </div>
  )
}

function LabelList({ title, items }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  )
}