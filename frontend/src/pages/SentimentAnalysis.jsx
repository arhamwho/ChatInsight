import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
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
import Select from '../components/ui/Select'
import { CHANNELS } from '../constants'
import { analyticsApi, feedbackApi } from '../services/api'

const COLORS = { Positive: '#10b981', Negative: '#f43f5e', Neutral: '#94a3b8' }

export default function SentimentAnalysis() {
  const [preset, setPreset] = useState('90d')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [channel, setChannel] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [breakdown, setBreakdown] = useState(null)
  const [trends, setTrends] = useState([])
  const [channels, setChannels] = useState(null)
  const [sourceStats, setSourceStats] = useState({ demo: 0, gemini: 0, other: 0 })

  const params = useMemo(() => ({ ...rangeToQuery(preset, from, to), channel: channel || undefined }), [preset, from, to, channel])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [sent, tr, ch, sample] = await Promise.all([
        analyticsApi.sentiment(params),
        analyticsApi.trends(params),
        analyticsApi.channels(params),
        feedbackApi.list({ limit: 100, status: 'completed', ...params }),
      ])
      setBreakdown(sent)
      setTrends(tr.trends || [])
      setChannels(ch.channels || {})

      let demo = 0
      let gemini = 0
      let other = 0
      for (const row of sample.data || []) {
        if (row.analysisSource === 'gemini') gemini += 1
        else if (row.analysisSource === 'demo' || row.isDemo) demo += 1
        else other += 1
      }
      setSourceStats({ demo, gemini, other })
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [params])

  useEffect(() => {
    load()
  }, [load])

  const pieData = useMemo(() => {
    if (!breakdown?.breakdown) return []
    return Object.entries(breakdown.breakdown).map(([name, value]) => ({ name, value }))
  }, [breakdown])

  const channelBars = useMemo(() => {
    if (!channels) return []
    return Object.entries(channels)
      .filter(([, s]) => s.total > 0)
      .map(([name, s]) => ({
        name: name.length > 14 ? name.slice(0, 12) + '…' : name,
        Positive: s.positive,
        Negative: s.negative,
        Neutral: s.neutral,
      }))
  }, [channels])

  if (error && !breakdown) {
    return <ErrorState description={error.message} onRetry={load} />
  }

  return (
    <div className="space-y-6">
      <PageHeader description="Distribution and trends from analysed feedback. Source counts are estimated from a sample of up to 100 rows." />

      <SentimentFilters
        preset={preset}
        setPreset={setPreset}
        from={from}
        to={to}
        setFrom={setFrom}
        setTo={setTo}
        channel={channel}
        setChannel={setChannel}
      />

      <Card>
        <CardHeader title="Analysis source (sample)" description="Demo seed vs Gemini — never mixed in labels." />
        {loading ? (
          <Skeleton className="h-10 w-full" />
        ) : (
          <p className="text-sm text-slate-700">
            Gemini: <strong>{sourceStats.gemini}</strong> · Demo: <strong>{sourceStats.demo}</strong>
            {sourceStats.other ? <> · Other/null: <strong>{sourceStats.other}</strong></> : null}
          </p>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Sentiment distribution" />
          {loading ? (
            <Skeleton className="h-72 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95}>
                  {pieData.map((e) => (
                    <Cell key={e.name} fill={COLORS[e.name]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card>
          <CardHeader title="Sentiment over time" />
          {loading ? (
            <Skeleton className="h-72 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="Positive" stackId="1" stroke={COLORS.Positive} fill={COLORS.Positive} fillOpacity={0.5} />
                <Area type="monotone" dataKey="Neutral" stackId="1" stroke={COLORS.Neutral} fill={COLORS.Neutral} fillOpacity={0.4} />
                <Area type="monotone" dataKey="Negative" stackId="1" stroke={COLORS.Negative} fill={COLORS.Negative} fillOpacity={0.5} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Sentiment by channel" />
          {loading ? (
            <Skeleton className="h-72 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={channelBars}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Positive" fill={COLORS.Positive} stackId="a" />
                <Bar dataKey="Neutral" fill={COLORS.Neutral} stackId="a" />
                <Bar dataKey="Negative" fill={COLORS.Negative} stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>
    </div>
  )
}

function SentimentFilters({ preset, setPreset, from, to, setFrom, setTo, channel, setChannel }) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <DateRangeFilter preset={preset} onPresetChange={setPreset} from={from} to={to} onFromChange={setFrom} onToChange={setTo} />
      <Select label="Channel" className="w-full lg:w-56" placeholder="All channels" value={channel} onChange={(e) => setChannel(e.target.value)} options={CHANNELS} />
    </div>
  )
}