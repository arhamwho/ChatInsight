import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { RefreshCw, Trash2 } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import DataSourceBadge from '../components/ui/DataSourceBadge'
import EmptyState from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import GeminiConfigBanner from '../components/ui/GeminiConfigBanner'
import Input from '../components/ui/Input'
import Modal from '../components/ui/Modal'
import Pagination from '../components/ui/Pagination'
import Select from '../components/ui/Select'
import Badge from '../components/ui/Badge'
import { Table, TBody, TD, TH, THead, TR } from '../components/ui/Table'
import Skeleton from '../components/ui/Skeleton'
import { CHANNELS, SENTIMENTS, TOPICS } from '../constants'
import { useToast } from '../context/ToastContext'
import { feedbackApi } from '../services/api'

export default function FeedbackExplorer() {
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [sentiment, setSentiment] = useState(searchParams.get('sentiment') || '')
  const [topic, setTopic] = useState(searchParams.get('topic') || '')
  const [channel, setChannel] = useState(searchParams.get('channel') || '')
  const [from, setFrom] = useState(searchParams.get('from') || '')
  const [to, setTo] = useState(searchParams.get('to') || '')
  const [sort, setSort] = useState('-date')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ data: [], pagination: {} })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [analyzeError, setAnalyzeError] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await feedbackApi.list({
        search: search || undefined,
        sentiment: sentiment || undefined,
        topic: topic || undefined,
        channel: channel || undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        limit: 15,
        sort,
      })
      setData(result)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [search, sentiment, topic, channel, from, to, page, sort])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    setTopic(searchParams.get('topic') || '')
    setSentiment(searchParams.get('sentiment') || '')
  }, [searchParams])

  useEffect(() => {
    const p = new URLSearchParams()
    if (search) p.set('search', search)
    if (sentiment) p.set('sentiment', sentiment)
    if (topic) p.set('topic', topic)
    if (channel) p.set('channel', channel)
    if (from) p.set('from', from)
    if (to) p.set('to', to)
    setSearchParams(p, { replace: true })
  }, [search, sentiment, topic, channel, from, to, setSearchParams])

  async function openDetail(row) {
    setDetailLoading(true)
    setAnalyzeError(null)
    try {
      const id = row._id || row.feedbackId
      const doc = await feedbackApi.get(id)
      setSelected(doc)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setDetailLoading(false)
    }
  }

  async function reanalyze() {
    if (!selected) return
    setAnalyzing(true)
    setAnalyzeError(null)
    try {
      const id = selected._id || selected.feedbackId
      const updated = await feedbackApi.analyze(id, true)
      setSelected(updated)
      toast.success('Analysis updated')
      load()
    } catch (err) {
      setAnalyzeError(err)
      toast.error(err.message)
    } finally {
      setAnalyzing(false)
    }
  }

  async function removeItem() {
    if (!selected || !window.confirm('Delete this feedback permanently?')) return
    try {
      const id = selected._id || selected.feedbackId
      await feedbackApi.remove(id)
      toast.success('Deleted')
      setSelected(null)
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  if (error && !data.data?.length) {
    return <ErrorState description={error.message} onRetry={load} />
  }

  const { pagination } = data

  return (
    <div className="space-y-6">
      <PageHeader description="Search and inspect feedback. Re-analysis uses Gemini when configured; demo seed rows stay labelled as demo." />

      <Card className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <Input placeholder="Search text…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
          <Select placeholder="All sentiments" value={sentiment} onChange={(e) => { setSentiment(e.target.value); setPage(1) }} options={SENTIMENTS} />
          <Select placeholder="All topics" value={topic} onChange={(e) => { setTopic(e.target.value); setPage(1) }} options={TOPICS} />
          <Select placeholder="All channels" value={channel} onChange={(e) => { setChannel(e.target.value); setPage(1) }} options={CHANNELS} />
          <Input type="date" label="From" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1) }} />
          <Input type="date" label="To" value={to} onChange={(e) => { setTo(e.target.value); setPage(1) }} />
          <Select
            label="Sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            options={[
              { value: '-date', label: 'Newest first' },
              { value: 'date', label: 'Oldest first' },
            ]}
          />
          <FilterRefresh onClick={() => { setPage(1); load() }} />
        </div>

        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : data.data.length === 0 ? (
          <EmptyState title="No feedback found" description="Adjust filters or import a CSV dataset." />
        ) : (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>ID</TH>
                  <TH className="max-w-md">Text</TH>
                  <TH>Date</TH>
                  <TH>Channel</TH>
                  <TH>Sentiment</TH>
                  <TH>Topics</TH>
                  <TH>Conf.</TH>
                  <TH>Status</TH>
                </TR>
              </THead>
              <TBody>
                {data.data.map((row) => (
                  <TR key={row._id} onClick={() => openDetail(row)}>
                    <TD className="font-mono text-xs">{row.feedbackId}</TD>
                    <TD className="max-w-md truncate">{row.feedbackText}</TD>
                    <TD>{row.date ? new Date(row.date).toLocaleDateString() : '—'}</TD>
                    <TD className="text-xs">{row.channel}</TD>
                    <TD>
                      <Badge tone={row.sentiment === 'Positive' ? 'success' : row.sentiment === 'Negative' ? 'danger' : 'neutral'}>
                        {row.sentiment || '—'}
                      </Badge>
                    </TD>
                    <TD className="max-w-[140px] truncate text-xs">{row.topics?.join(', ') || '—'}</TD>
                    <TD>{row.confidence != null ? `${Math.round(row.confidence * 100)}%` : '—'}</TD>
                    <TD className="text-xs capitalize">{row.analysisStatus}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            <Pagination page={pagination.page} pages={pagination.pages} total={pagination.total} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Modal open={Boolean(selected) || detailLoading} onClose={() => { setSelected(null); setAnalyzeError(null) }} title="Feedback detail" size="xl">
        {detailLoading ? <Skeleton className="h-48 w-full" /> : selected ? (
          <div className="space-y-4">
            <DetailMeta selected={selected} />
            <p className="text-sm leading-relaxed text-slate-800">{selected.feedbackText}</p>
            {selected.explanation ? (
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">Explanation</p>
                <p className="mt-1 text-sm text-slate-700">{selected.explanation}</p>
              </div>
            ) : null}
            <AspectList title="Positive aspects" items={selected.positiveAspects} />
            <AspectList title="Negative aspects" items={selected.negativeAspects} />
            <GeminiConfigBanner error={analyzeError} />
            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Button onClick={reanalyze} disabled={analyzing}>
                <RefreshCw className="h-4 w-4" />
                {analyzing ? 'Analysing…' : 'Re-analyse'}
              </Button>
              <Button variant="danger" onClick={removeItem}>
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

function FilterRefresh({ onClick }) {
  return (
    <div className="flex items-end">
      <Button variant="secondary" onClick={onClick} className="w-full">
        Refresh
      </Button>
    </div>
  )
}

function DetailMeta({ selected }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone="brand">{selected.channel}</Badge>
      <Badge tone={selected.sentiment === 'Positive' ? 'success' : selected.sentiment === 'Negative' ? 'danger' : 'neutral'}>
        {selected.sentiment || 'Pending'}
      </Badge>
      <DataSourceBadge source={selected.analysisSource === 'gemini' ? 'gemini' : 'demo'} />
      <span className="text-xs text-slate-400 capitalize">Status: {selected.analysisStatus}</span>
    </div>
  )
}

function AspectList({ title, items }) {
  if (!items?.length) return null
  return (
    <div>
      <p className="text-xs font-semibold uppercase text-slate-500">{title}</p>
      <ul className="mt-1 list-disc pl-5 text-sm text-slate-700">
        {items.map((a, i) => (
          <li key={i}>{a}</li>
        ))}
      </ul>
    </div>
  )
}