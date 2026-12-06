import { useCallback, useEffect, useState } from 'react'
import { Download, FileText, Sparkles } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import Card, { CardHeader } from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import GeminiConfigBanner from '../components/ui/GeminiConfigBanner'
import Select from '../components/ui/Select'
import Skeleton from '../components/ui/Skeleton'
import { CHANNELS } from '../constants'
import { reportsApi } from '../services/api'
import { useToast } from '../context/ToastContext'

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: new Date(2000, i, 1).toLocaleString('en', { month: 'long' }),
}))

export default function MonthlyReports() {
  const toast = useToast()
  const now = new Date()
  const [month, setMonth] = useState(String(now.getMonth() + 1))
  const [year, setYear] = useState(String(now.getFullYear()))
  const [channel, setChannel] = useState('')
  const [generating, setGenerating] = useState(false)
  const [genError, setGenError] = useState(null)
  const [history, setHistory] = useState([])
  const [loadingList, setLoadingList] = useState(true)
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const loadList = useCallback(async () => {
    setLoadingList(true)
    try {
      const { data } = await reportsApi.list(30)
      setHistory(data || [])
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoadingList(false)
    }
  }, [toast])

  useEffect(() => {
    loadList()
  }, [loadList])

  async function generate() {
    setGenerating(true)
    setGenError(null)
    try {
      const report = await reportsApi.generate({
        month: Number(month),
        year: Number(year),
        channel: channel || undefined,
      })
      toast.success('Report generated')
      setSelectedId(report._id)
      setDetail(report)
      loadList()
    } catch (err) {
      setGenError(err)
    } finally {
      setGenerating(false)
    }
  }

  async function loadDetail(id) {
    setSelectedId(id)
    setDetailLoading(true)
    try {
      const report = await reportsApi.get(id)
      setDetail(report)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setDetailLoading(false)
    }
  }

  async function downloadPdf(id) {
    try {
      const blob = await reportsApi.downloadPdf(id)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `chatinsight-report-${id}.pdf`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('PDF download started')
    } catch (err) {
      toast.error(err.message)
    }
  }

  const years = Array.from({ length: 5 }, (_, i) => String(now.getFullYear() - i))

  return (
    <div className="space-y-6">
      <PageHeader description="Monthly narrative reports powered by Gemini when configured. Statistics always come from analysed feedback in MongoDB." />

      <Card className="space-y-4">
        <CardHeader title="Generate report" description="Requires analysed feedback for the selected month." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Select label="Month" value={month} onChange={(e) => setMonth(e.target.value)} options={MONTHS} />
          <Select label="Year" value={year} onChange={(e) => setYear(e.target.value)} options={years} />
          <Select label="Channel (optional)" placeholder="All channels" value={channel} onChange={(e) => setChannel(e.target.value)} options={CHANNELS} />
          <div className="flex items-end">
            <Button className="w-full" onClick={generate} disabled={generating}>
              <Sparkles className="h-4 w-4" />
              {generating ? 'Generating…' : 'Generate'}
            </Button>
          </div>
        </div>
        <GeminiConfigBanner error={genError} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader title="Report history" />
          {loadingList ? (
            <Skeleton className="h-48 w-full" />
          ) : history.length === 0 ? (
            <EmptyState title="No reports" description="Generate your first monthly report above." />
          ) : (
            <ul className="space-y-2">
              {history.map((r) => (
                <li key={r._id}>
                  <button
                    type="button"
                    onClick={() => loadDetail(r._id)}
                    className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                      selectedId === r._id ? 'border-brand-200 bg-brand-50' : 'border-border hover:bg-slate-50'
                    }`}
                  >
                    <FileText className="h-4 w-4 shrink-0 text-brand-600" />
                    <span>
                      {r.month}/{r.year}
                      {r.channel ? ` · ${r.channel}` : ''}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Report detail"
            action={
              detail?._id ? (
                <Button variant="secondary" size="sm" onClick={() => downloadPdf(detail._id)}>
                  <Download className="h-4 w-4" />
                  PDF
                </Button>
              ) : null
            }
          />
          {detailLoading ? (
            <Skeleton className="h-96 w-full" />
          ) : !detail ? (
            <p className="text-sm text-slate-500">Select a report from the list or generate a new one.</p>
          ) : (
            <ReportSections report={detail} />
          )}
        </Card>
      </div>
    </div>
  )
}

function ReportSections({ report }) {
  const sections = [
    { n: 1, title: 'Period', body: `${report.month}/${report.year}${report.channel ? ` · ${report.channel}` : ''}` },
    { n: 2, title: 'Total feedback', body: String(report.totalFeedback ?? 0) },
    { n: 3, title: 'Sentiment statistics', body: JSON.stringify(report.sentimentStatistics, null, 2), mono: true },
    { n: 4, title: 'Topic statistics', body: JSON.stringify(report.topicStatistics, null, 2), mono: true },
    { n: 5, title: 'Executive summary', body: report.executiveSummary || '—' },
    { n: 6, title: 'Complaints', list: report.complaints },
    { n: 7, title: 'Positive experiences', list: report.positiveExperiences },
    { n: 8, title: 'Emerging trends', list: report.emergingTrends },
    { n: 9, title: 'Recommendations', rec: report.recommendations },
    { n: 10, title: 'Raw stats snapshot', body: report.rawStats ? JSON.stringify(report.rawStats, null, 2) : '—', mono: true },
    { n: 11, title: 'Representative feedback', samples: report.representativeFeedback },
    { n: 12, title: 'Generated at', body: report.generatedAt ? new Date(report.generatedAt).toLocaleString() : '—' },
    { n: 13, title: 'Model', body: report.modelUsed || 'Not recorded' },
  ]

  return (
    <div className="max-h-[70vh] space-y-6 overflow-y-auto pr-2">
      {sections.map((s) => (
        <section key={s.n}>
          <h4 className="text-xs font-bold uppercase tracking-wide text-brand-600">
            {s.n}. {s.title}
          </h4>
          {s.list?.length ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {s.list.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          ) : null}
          {s.rec ? (
            <dl className="mt-2 space-y-2 text-sm text-slate-700">
              {Object.entries(s.rec).map(([k, v]) => (
                <div key={k}>
                  <dt className="font-semibold capitalize">{k.replace(/([A-Z])/g, ' $1')}</dt>
                  <dd className="mt-0.5 text-slate-600">{v || '—'}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {s.samples?.length ? (
            <ul className="mt-2 space-y-2">
              {s.samples.map((ex, i) => (
                <li key={i} className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                  {typeof ex === 'string' ? ex : ex.feedbackText || JSON.stringify(ex)}
                </li>
              ))}
            </ul>
          ) : null}
          {s.body ? (
            <p className={`mt-2 text-sm text-slate-700 ${s.mono ? 'whitespace-pre-wrap font-mono text-xs' : 'leading-relaxed'}`}>{s.body}</p>
          ) : null}
        </section>
      ))}
    </div>
  )
}