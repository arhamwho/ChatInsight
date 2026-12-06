import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import Card, { CardHeader } from '../components/ui/Card'
import DateRangeFilter, { rangeToQuery } from '../components/ui/DateRangeFilter'
import EmptyState from '../components/ui/EmptyState'
import GeminiConfigBanner from '../components/ui/GeminiConfigBanner'

import { aiApi } from '../services/api'
import { useToast } from '../context/ToastContext'

export default function AIInsights() {
  const toast = useToast()
  const [preset, setPreset] = useState('90d')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  async function generate() {
    setLoading(true)
    setError(null)
    try {
      const data = await aiApi.generateInsights(rangeToQuery(preset, from, to))
      setResult(data)
      toast.success('Insights generated from live aggregates')
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }

  const insights = result?.insights

  return (
    <div className="space-y-6">
      <PageHeader
        description="Strategic narrative from your stored feedback statistics. Requires GEMINI_API_KEY on the server."
        actions={
          <Button onClick={generate} disabled={loading}>
            <Sparkles className="h-4 w-4" />
            {loading ? 'Generating…' : 'Generate insights'}
          </Button>
        }
      />

      <DateRangeFilter preset={preset} onPresetChange={setPreset} from={from} to={to} onFromChange={setFrom} onToChange={setTo} />

      <GeminiConfigBanner error={error} />

      {!insights && !error ? (
        <EmptyState
          title="No insights yet"
          description="Choose a date range and click Generate insights. Results appear only after a successful Gemini API call."
        />
      ) : null}

      {insights ? (
        <InsightsGrid insights={insights} disclaimer={result.disclaimer} />
      ) : null}
    </div>
  )
}

function InsightsGrid({ insights, disclaimer }) {
  return (
    <div className="space-y-6">
      {disclaimer ? <p className="text-xs text-slate-500">{disclaimer}</p> : null}
      {insights.summary ? (
        <Card>
          <CardHeader title="Executive summary" />
          <p className="text-sm leading-relaxed text-slate-700">{insights.summary}</p>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <InsightCard title="Complaints & risks" items={insights.risks} tone="danger" />
        <InsightCard title="Positive signals" items={insights.keyFindings} tone="success" />
        <InsightCard title="Emerging trends" items={insights.keyFindings} tone="brand" />
        <InsightCard title="Recommendations" items={insights.opportunities} tone="brand" />
      </div>
    </div>
  )
}

function InsightCard({ title, items, tone }) {
  const border = tone === 'danger' ? 'border-rose-100' : tone === 'success' ? 'border-emerald-100' : 'border-brand-100'
  if (!items?.length) return null
  return (
    <Card className={border}>
      <CardHeader title={title} />
      <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </Card>
  )
}