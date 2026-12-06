import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import PageHeader from '../components/layout/PageHeader'
import Card, { CardHeader } from '../components/ui/Card'
import DateRangeFilter, { rangeToQuery } from '../components/ui/DateRangeFilter'
import ErrorState from '../components/ui/ErrorState'
import Skeleton from '../components/ui/Skeleton'
import { analyticsApi } from '../services/api'

const COLORS = { Positive: '#10b981', Negative: '#f43f5e' }

export default function TopicAnalysis() {
  const navigate = useNavigate()
  const [preset, setPreset] = useState('90d')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [allTopics, setAllTopics] = useState([])
  const [positiveTopics, setPositiveTopics] = useState({})
  const [negativeTopics, setNegativeTopics] = useState({})
  const [trends, setTrends] = useState([])

  const params = useMemo(() => rangeToQuery(preset, from, to), [preset, from, to])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [all, pos, neg, tr] = await Promise.all([
        analyticsApi.topics(params),
        analyticsApi.topics({ ...params, sentiment: 'Positive' }),
        analyticsApi.topics({ ...params, sentiment: 'Negative' }),
        analyticsApi.trends(params),
      ])
      setAllTopics(all.topTopics || [])
      setPositiveTopics(pos.topics || {})
      setNegativeTopics(neg.topics || {})
      setTrends(tr.trends || [])
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [params])

  useEffect(() => {
    load()
  }, [load])

  const compareData = useMemo(() => {
    const names = new Set([
      ...allTopics.map((t) => t._id),
      ...Object.keys(positiveTopics),
      ...Object.keys(negativeTopics),
    ])
    return [...names]
      .map((name) => ({
        name: name.length > 18 ? name.slice(0, 16) + '…' : name,
        fullName: name,
        positive: positiveTopics[name] || 0,
        negative: negativeTopics[name] || 0,
      }))
      .filter((d) => d.positive + d.negative > 0)
      .sort((a, b) => b.negative + b.positive - (a.negative + a.positive))
      .slice(0, 12)
  }, [allTopics, positiveTopics, negativeTopics])

  const problematic = useMemo(
    () => [...allTopics].sort((a, b) => (negativeTopics[b._id] || 0) - (negativeTopics[a._id] || 0)).slice(0, 6),
    [allTopics, negativeTopics],
  )

  if (error && !allTopics.length) {
    return <ErrorState description={error.message} onRetry={load} />
  }

  return (
    <div className="space-y-6">
      <PageHeader description="Topic frequency and sentiment split. Click a bar to open Feedback Explorer with that topic filter." />

      <DateRangeFilter preset={preset} onPresetChange={setPreset} from={from} to={to} onFromChange={setFrom} onToChange={setTo} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Topic frequency" />
          {loading ? (
            <Skeleton className="h-80 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={340}>
              <BarChart data={allTopics.map((t) => ({ name: t._id, count: t.count, fullName: t._id }))} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 9 }} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  fill="#2563eb"
                  radius={[0, 6, 6, 0]}
                  onClick={(data) => data?.fullName && navigate(`/feedback?topic=${encodeURIComponent(data.fullName)}`)}
                  className="cursor-pointer"
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card>
          <CardHeader title="Positive vs negative by topic" />
          {loading ? (
            <Skeleton className="h-80 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={340}>
              <BarChart data={compareData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} interval={0} angle={-25} textAnchor="end" height={70} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="positive"
                  name="Positive"
                  fill={COLORS.Positive}
                  onClick={(d) => d?.fullName && navigate(`/feedback?topic=${encodeURIComponent(d.fullName)}&sentiment=Positive`)}
                />
                <Bar
                  dataKey="negative"
                  name="Negative"
                  fill={COLORS.Negative}
                  onClick={(d) => d?.fullName && navigate(`/feedback?topic=${encodeURIComponent(d.fullName)}&sentiment=Negative`)}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader title="Monthly volume trend (all sentiments)" />
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="period" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="total" stroke="#2563eb" strokeWidth={2} name="Total analysed" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>

      <Card>
        <CardHeader title="Problematic areas" description="Topics with highest negative counts in range." />
        <ul className="grid gap-3 sm:grid-cols-2">
          {problematic.map((t) => (
            <li key={t._id}>
              <button
                type="button"
                onClick={() => navigate(`/feedback?topic=${encodeURIComponent(t._id)}&sentiment=Negative`)}
                className="w-full rounded-xl border border-border bg-slate-50 px-4 py-3 text-left text-sm hover:border-rose-200 hover:bg-rose-50/50"
              >
                <span className="font-semibold text-slate-900">{t._id}</span>
                <span className="mt-1 block text-xs text-slate-500">
                  {negativeTopics[t._id] || 0} negative · {t.count} total mentions
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}