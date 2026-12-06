import { useCallback, useEffect, useState } from 'react'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import Card, { CardHeader } from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import GeminiConfigBanner from '../components/ui/GeminiConfigBanner'
import Input from '../components/ui/Input'
import Select from '../components/ui/Select'
import { Table, TBody, TD, TH, THead, TR } from '../components/ui/Table'
import Skeleton from '../components/ui/Skeleton'
import { SENTIMENTS, TOPICS } from '../constants'
import { evaluationApi } from '../services/api'
import { useToast } from '../context/ToastContext'

export default function ModelEvaluation() {
  const toast = useToast()
  const [benchmarks, setBenchmarks] = useState(null)
  const [samples, setSamples] = useState([])
  const [loading, setLoading] = useState(true)
  const [text, setText] = useState('')
  const [actualSentiment, setActualSentiment] = useState('Positive')
  const [topicInput, setTopicInput] = useState('')
  const [runResult, setRunResult] = useState(null)
  const [runError, setRunError] = useState(null)
  const [running, setRunning] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [bench, samp] = await Promise.all([evaluationApi.benchmarks(), evaluationApi.samples()])
      setBenchmarks(bench)
      setSamples(samp.data || [])
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    load()
  }, [load])

  async function addSample(e) {
    e.preventDefault()
    const actualTopics = topicInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
    try {
      await evaluationApi.addSample({ text, actualSentiment, actualTopics })
      toast.success('Sample added')
      setText('')
      setTopicInput('')
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function runEval(repredict = false) {
    setRunning(true)
    setRunError(null)
    try {
      const result = await evaluationApi.run(repredict)
      setRunResult(result)
      toast.success('Evaluation complete')
      load()
    } catch (err) {
      setRunError(err)
    } finally {
      setRunning(false)
    }
  }

  if (loading && !benchmarks) {
    return <Skeleton className="h-96 w-full rounded-2xl" />
  }

  return (
    <div className="space-y-6">
      <PageHeader description="Case-study reference benchmarks vs your labelled samples evaluated with Gemini when configured." />

      <Card>
        <CardHeader title={benchmarks?.label || 'Case-study benchmarks'} description="Reference literature-style numbers — not measured on your MongoDB data." />
        <div className="grid gap-4 sm:grid-cols-3">
          {benchmarks?.methods
            ? Object.entries(benchmarks.methods).map(([key, m]) => (
                <div key={key} className="rounded-xl border border-border bg-slate-50 p-4">
                  <p className="text-sm font-semibold capitalize text-slate-900">{key}</p>
                  <p className="mt-2 text-xs text-slate-500">Sentiment accuracy</p>
                  <p className="text-2xl font-bold text-brand-700">{m.sentimentAccuracy}%</p>
                  <p className="mt-1 text-xs text-slate-500">Topic accuracy</p>
                  <p className="text-lg font-semibold">{m.topicAccuracy}%</p>
                </div>
              ))
            : null}
        </div>
      </Card>

      <Card>
        <CardHeader title="Add labelled sample" />
        <form onSubmit={addSample} className="grid gap-4 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <Input label="Feedback text" required value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <Select label="Actual sentiment" value={actualSentiment} onChange={(e) => setActualSentiment(e.target.value)} options={SENTIMENTS} />
          <Input
            label="Actual topics (comma-separated)"
            placeholder={TOPICS.slice(0, 3).join(', ')}
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
          />
          <Button type="submit">Save sample</Button>
        </form>
      </Card>

      <Card>
        <CardHeader
          title="Your samples"
          action={
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={running || samples.length === 0} onClick={() => runEval(false)}>
                Run evaluation
              </Button>
              <Button size="sm" disabled={running || samples.length === 0} onClick={() => runEval(true)}>
                Re-predict & run
              </Button>
            </div>
          }
        />
        {samples.length === 0 ? (
          <EmptyState title="No samples" description="Add labelled feedback above to measure accuracy." />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Text</TH>
                <TH>Actual</TH>
                <TH>Predicted</TH>
                <TH>Topics</TH>
              </TR>
            </THead>
            <TBody>
              {samples.map((s) => (
                <TR key={s._id}>
                  <TD className="max-w-md truncate">{s.text}</TD>
                  <TD>{s.actualSentiment}</TD>
                  <TD>{s.predictedSentiment || '—'}</TD>
                  <TD className="text-xs">{(s.actualTopics || []).join(', ')}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <GeminiConfigBanner error={runError} />

      {runResult ? (
        <Card>
          <CardHeader title="Evaluation results" description={`${runResult.sampleCount} samples`} />
          <p className="text-2xl font-bold text-slate-900">Sentiment accuracy: {runResult.sentimentAccuracy?.toFixed?.(1) ?? runResult.sentimentAccuracy}%</p>

          <div className="mt-6">
            <p className="text-sm font-semibold text-slate-800">Confusion matrix</p>
            <Table className="mt-2">
              <THead>
                <TR>
                  <TH>Actual ↓ / Predicted →</TH>
                  {SENTIMENTS.map((s) => (
                    <TH key={s}>{s}</TH>
                  ))}
                </TR>
              </THead>
              <TBody>
                {SENTIMENTS.map((a) => (
                  <TR key={a}>
                    <TD className="font-medium">{a}</TD>
                    {SENTIMENTS.map((p) => (
                      <TD key={p}>{runResult.confusionMatrix?.[a]?.[p] ?? 0}</TD>
                    ))}
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {SENTIMENTS.map((s) => {
              const m = runResult.perSentiment?.[s]
              if (!m) return null
              return (
                <div key={s} className="rounded-xl bg-slate-50 p-3 text-sm">
                  <p className="font-semibold">{s}</p>
                  <p className="text-xs text-slate-500">P {Math.round(m.precision * 100)}% · R {Math.round(m.recall * 100)}% · F1 {Math.round(m.f1 * 100)}%</p>
                </div>
              )
            })}
          </div>

          {runResult.topicMetrics ? (
            <div className="mt-6 text-sm text-slate-700">
              <p className="font-semibold">Topic multi-label metrics</p>
              <p className="mt-1">
                Jaccard: {(runResult.topicMetrics.jaccard * 100).toFixed(1)}% · Exact match:{' '}
                {(runResult.topicMetrics.exactMatchRate * 100).toFixed(1)}% · Precision: {runResult.topicMetrics.precisionPct?.toFixed?.(1)}%
              </p>
            </div>
          ) : null}
        </Card>
      ) : null}
    </div>
  )
}