import { useCallback, useEffect, useRef, useState } from 'react'
import Papa from 'papaparse'
import { Upload } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import Card, { CardHeader } from '../components/ui/Card'
import { Table, TBody, TD, TH, THead, TR } from '../components/ui/Table'
import { importApi } from '../services/api'
import { useToast } from '../context/ToastContext'

const SAMPLE_CSV = `feedbackId,feedbackText,date,channel
FB-001,Great product quality but delivery was slow,2024-06-15,Email
FB-002,Website checkout failed twice,2024-06-16,Website Reviews`

export default function ImportDataset() {
  const toast = useToast()
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState([])
  const [uploading, setUploading] = useState(false)
  const [summary, setSummary] = useState(null)
  const [job, setJob] = useState(null)
  const [analysisJobId, setAnalysisJobId] = useState(null)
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
    setSummary(null)
    setJob(null)
    setAnalysisJobId(null)
    try {
      const result = await importApi.uploadCsv(file)
      setSummary(result)
      if (result.inserted > 0) {
        toast.success(`Imported ${result.inserted} rows`)
      } else if (result.duplicates > 0) {
        toast.success(
          `No new rows — ${result.duplicates} already in your account. You can still run analysis on pending items.`,
        )
      } else {
        toast.success('Import finished')
      }
      pollJob(result.jobId)
    } catch (err) {
      toast.error(err.message || 'Upload failed — try a smaller CSV or retry after Render wakes up')
    } finally {
      setUploading(false)
    }
  }

  async function pollJob(jobId) {
    if (!jobId) return
    try {
      const status = await importApi.jobStatus(jobId)
      setJob(status)
      return status
    } catch {
      return null
    }
  }

  useEffect(() => {
    const idToPoll = analysisJobId || summary?.jobId
    if (!idToPoll) return
    const id = setInterval(() => pollJob(idToPoll), 2500)
    return () => clearInterval(id)
  }, [summary?.jobId, analysisJobId])

  async function startAnalysis() {
    if (!summary?.jobId) return
    setStartingAnalysis(true)
    try {
      const result = await importApi.startAnalysis(summary.jobId)
      if (!result.jobId && (result.total === 0 || result.processed === 0)) {
        toast.success(result.message || 'Nothing pending to analyze')
        setJob((j) => ({
          ...j,
          status: 'completed',
          processedRecords: result.processed ?? 0,
          totalRecords: result.total ?? 0,
        }))
        return
      }
      setAnalysisJobId(result.jobId)
      setJob({
        jobId: result.jobId,
        status: result.status || 'running',
        processedRecords: result.processed || 0,
        totalRecords: result.total || 0,
        pendingRecords: result.total || 0,
      })
      toast.success(result.message || 'Analysis started — progress updates below')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setStartingAnalysis(false)
    }
  }

  const analysisRunning = job?.status === 'running' || startingAnalysis
  const analysisDone = analysisJobId && (job?.status === 'completed' || job?.status === 'failed')

  return (
    <div className="space-y-6">
      <PageHeader description="Upload almost any feedback CSV — columns are auto-detected (reviews, comments, chats, and more)." />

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
        <Button className="mt-4" variant="secondary" onClick={() => inputRef.current?.click()}>
          Choose file
        </Button>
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

      {summary ? (
        <Card>
          <CardHeader title="Import summary" />
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
            <Stat label="Imported" value={summary.inserted} />
            <Stat label="Duplicates" value={summary.duplicates} />
            <Stat label="Invalid / skipped" value={summary.skipped} />
            <Stat label="Pending analysis" value={summary.pendingAnalysis} />
          </dl>
          <p className="mt-2 font-mono text-xs text-slate-500">Import job: {summary.jobId}</p>
          {summary.inserted === 0 && summary.duplicates > 0 ? (
            <p className="mt-2 text-xs text-amber-700">
              These rows are already in your account. Click Start analysis to process any that are still pending, or upload a new CSV.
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
          <Button className="mt-4" onClick={startAnalysis} disabled={analysisRunning || analysisDone}>
            {startingAnalysis
              ? 'Starting…'
              : job?.status === 'running'
                ? `Analyzing… ${job.processedRecords ?? 0}/${job.totalRecords ?? '?'}`
                : analysisDone
                  ? job?.status === 'failed'
                    ? 'Analysis failed'
                    : 'Analysis complete'
                  : 'Start analysis batch'}
          </Button>
          {job?.status === 'running' ? (
            <p className="mt-2 text-xs text-slate-500">
              Gemini runs in the background — keep this tab open; progress updates every few seconds.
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
