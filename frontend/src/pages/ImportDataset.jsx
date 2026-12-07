import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Papa from 'papaparse'
import { Upload } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import Card, { CardHeader } from '../components/ui/Card'
import { Table, TBody, TD, TH, THead, TR } from '../components/ui/Table'
import { importApi } from '../services/api'
import { useToast } from '../context/ToastContext'
import { useJobProgress } from '../context/JobProgressContext'

const SAMPLE_CSV = `feedbackId,feedbackText,date,channel
FB-001,Great product quality but delivery was slow,2024-06-15,Email
FB-002,Website checkout failed twice,2024-06-16,Website Reviews`

export default function ImportDataset() {
  const toast = useToast()
  const inputRef = useRef(null)
  const {
    summary,
    setSummary,
    job,
    analysisJobId,
    pendingAnalysis,
    analyzedCount,
    analysisRunning,
    trackAnalysisStart,
    refreshCounts,
  } = useJobProgress()

  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState([])
  const [uploading, setUploading] = useState(false)
  const [startingAnalysis, setStartingAnalysis] = useState(false)

  const parseFile = useCallback((f) => {
    Papa.parse(f, {
      header: true,
      skipEmptyLines: true,
      preview: 8,
      complete: (results) => setPreview(results.data || []),
    })
  }, [])

  function onDrop(e) {
    e.preventDefault()
    const f = e.dataTransfer.files?.[0]
    if (f) {
      setFile(f)
      parseFile(f)
    }
  }

  function onFileChange(e) {
    const f = e.target.files?.[0]
    if (f) {
      setFile(f)
      parseFile(f)
    }
  }

  async function upload() {
    if (!file) return
    setUploading(true)
    try {
      const result = await importApi.uploadCsv(file)
      setSummary(result)
      await refreshCounts()
      if (result.inserted > 0) {
        toast.success(`Imported ${result.inserted} rows — start analysis below`)
      } else if (result.duplicates > 0) {
        toast.success(
          `No new rows — ${result.duplicates} already saved. Analyze pending items below.`,
        )
      } else {
        toast.success('Import finished')
      }
    } catch (err) {
      toast.error(err.message || 'Upload failed — try a smaller CSV or retry after Render wakes up')
    } finally {
      setUploading(false)
    }
  }

  async function startAnalysis() {
    setStartingAnalysis(true)
    try {
      let result
      if (summary?.jobId) {
        result = await importApi.startAnalysis(summary.jobId)
      } else {
        result = await importApi.analyzePending(500)
      }

      if (!result.jobId && (result.total === 0 || result.processed === 0)) {
        toast.success(result.message || 'Nothing pending to analyze')
        trackAnalysisStart(result, summary)
        return
      }

      trackAnalysisStart(result, summary)
      toast.success(result.message || 'Analysis started — you can leave this page')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setStartingAnalysis(false)
    }
  }

  const analysisDone =
    analysisJobId && job?.type === 'analyze-batch' && (job?.status === 'completed' || job?.status === 'failed')
  const busy = analysisRunning || startingAnalysis

  return (
    <div className="space-y-6">
      <PageHeader description="Upload almost any feedback CSV — columns are auto-detected (reviews, comments, chats, and more)." />

      <Card>
        <CardHeader title="Your dataset" description="Counts stay available after you leave this page." />
        <dl className="grid gap-3 sm:grid-cols-2 text-sm">
          <Stat label="Analyzed (real data)" value={analyzedCount} />
          <Stat label="Pending analysis" value={pendingAnalysis} />
        </dl>
        {analyzedCount > 0 ? (
          <p className="mt-3 text-xs text-slate-600">
            Results are on{' '}
            <Link className="font-semibold text-brand-700 underline" to="/">
              Overview
            </Link>
            ,{' '}
            <Link className="font-semibold text-brand-700 underline" to="/feedback">
              Feedback
            </Link>
            , Sentiment, and Topics — not only on this Import screen.
          </p>
        ) : null}
      </Card>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
        className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/40 px-6 py-14 text-center"
      >
        <Upload className="h-10 w-10 text-brand-600" />
        <p className="mt-3 text-sm font-medium text-slate-800">Drag and drop a CSV file, or browse</p>
        <p className="mt-1 max-w-md text-xs text-slate-500">
          Auto-maps common headers like Review Text, Comment, Message, Date, Channel. Missing channel defaults to Website Reviews.
        </p>
        <input ref={inputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={onFileChange} />
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button variant="secondary" onClick={() => inputRef.current?.click()}>
            Choose file
          </Button>
          <a
            href="/demo-feedback-40.csv"
            download="demo-feedback-40.csv"
            className="inline-flex items-center justify-center rounded-xl border border-brand-200 bg-white px-4 py-2 text-sm font-semibold text-brand-700 shadow-sm hover:bg-brand-50"
          >
            Download demo CSV (40 rows)
          </a>
        </div>
        <p className="mt-2 max-w-sm text-xs text-slate-500">
          Use the 40-row demo file for presentations — analysis usually finishes in a couple of minutes.
        </p>
        {file ? <p className="mt-2 text-xs text-slate-600">{file.name}</p> : null}
      </div>

      {preview.length > 0 ? (
        <Card>
          <CardHeader title="Preview (first rows)" />
          <Table>
            <THead>
              <TR>
                {Object.keys(preview[0] || {}).map((k) => (
                  <TH key={k}>{k}</TH>
                ))}
              </TR>
            </THead>
            <TBody>
              {preview.map((row, i) => (
                <TR key={i}>
                  {Object.values(row).map((v, j) => (
                    <TD key={j} className="max-w-xs truncate text-xs">
                      {String(v)}
                    </TD>
                  ))}
                </TR>
              ))}
            </TBody>
          </Table>
          <Button className="mt-4" disabled={!file || uploading} onClick={upload}>
            {uploading ? 'Uploading & importing… (large files can take 1–3 min)' : 'Upload to server'}
          </Button>
          {uploading ? (
            <p className="mt-2 text-xs text-slate-500">
              Free hosting may sleep first — the first request can take longer. Don’t refresh.
            </p>
          ) : null}
        </Card>
      ) : null}

      {summary || pendingAnalysis > 0 || job ? (
        <Card>
          <CardHeader title="Import & analysis" />
          {summary ? (
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
              <Stat label="Imported" value={summary.inserted} />
              <Stat label="Duplicates" value={summary.duplicates} />
              <Stat label="Invalid / skipped" value={summary.skipped} />
              <Stat label="Pending (this upload)" value={summary.pendingAnalysis} />
            </dl>
          ) : null}
          {summary?.jobId ? (
            <p className="mt-2 font-mono text-xs text-slate-500">Import job: {summary.jobId}</p>
          ) : null}
          {summary?.inserted === 0 && summary?.duplicates > 0 ? (
            <p className="mt-2 text-xs text-amber-700">
              These rows are already in your account. Use Start analysis for any still pending, or upload a new CSV.
            </p>
          ) : null}
          {job ? (
            <p className="mt-1 text-xs text-slate-500">
              Status: <span className="font-semibold capitalize">{job.status}</span>
              {job.totalRecords != null
                ? ` · ${job.processedRecords ?? 0}/${job.totalRecords} processed`
                : job.processedRecords != null
                  ? ` · processed ${job.processedRecords}`
                  : ''}
              {job.failedRecords ? ` · ${job.failedRecords} failed` : ''}
            </p>
          ) : null}
          <Button
            className="mt-4"
            onClick={startAnalysis}
            disabled={busy || (pendingAnalysis === 0 && job?.status !== 'failed')}
          >
            {startingAnalysis
              ? 'Starting…'
              : analysisRunning
                ? `Analyzing… ${job?.processedRecords ?? 0}/${job?.totalRecords ?? '?'}`
                : job?.status === 'failed'
                  ? 'Analysis failed — retry'
                  : pendingAnalysis > 0 && analysisDone
                    ? `Continue analysis (${pendingAnalysis} pending)`
                    : pendingAnalysis > 0
                      ? `Start analysis (${pendingAnalysis} pending)`
                      : analysisDone
                        ? 'Analysis complete'
                        : 'Start analysis batch'}
          </Button>
          {analysisRunning ? (
            <p className="mt-2 text-xs text-slate-500">
              Safe to open Overview or Feedback — progress keeps running and a banner stays at the top.
            </p>
          ) : null}
          {analysisDone && job?.status === 'completed' ? (
            <p className="mt-2 text-xs text-slate-600">
              Done. Open{' '}
              <Link className="font-semibold text-brand-700 underline" to="/">
                Overview
              </Link>{' '}
              to see charts, or{' '}
              <Link className="font-semibold text-brand-700 underline" to="/feedback">
                Feedback
              </Link>{' '}
              for individual rows.
            </p>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <CardHeader
          title="Supported formats"
          description="Ideal headers below — or use Amazon-style Review Title / Review Text / Review Date."
        />
        <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs text-slate-100">{SAMPLE_CSV}</pre>
      </Card>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-lg font-bold text-slate-900">{value ?? 0}</dd>
    </div>
  )
}
