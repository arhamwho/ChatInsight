import { Link } from 'react-router-dom'
import { useJobProgress } from '../../context/JobProgressContext'

export default function AnalysisBanner() {
  const { job, analysisRunning, pendingAnalysis, analyzedCount } = useJobProgress()

  if (analysisRunning) {
    const done = job?.processedRecords ?? 0
    const total = job?.totalRecords ?? '?'
    return (
      <div className="border-b border-brand-200 bg-brand-50 px-4 py-2 text-center text-xs text-brand-900 sm:px-6 lg:px-8">
        Analyzing feedback with Gemini — {done}/{total} done.
        {pendingAnalysis > 0 ? ` · ${pendingAnalysis} still pending overall.` : ''}{' '}
        <Link to="/import" className="font-semibold underline">
          View import
        </Link>
        {' · '}
        <Link to="/feedback" className="font-semibold underline">
          Feedback
        </Link>
      </div>
    )
  }

  if (job?.type === 'analyze-batch' && job?.status === 'completed' && analyzedCount > 0) {
    const justFinished =
      job.updatedAt && Date.now() - new Date(job.updatedAt).getTime() < 10 * 60 * 1000
    if (!justFinished) return null
    return (
      <div className="border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-center text-xs text-emerald-900 sm:px-6 lg:px-8">
        Analysis complete — {job.processedRecords ?? analyzedCount} rows ready.{' '}
        <Link to="/" className="font-semibold underline">
          Overview
        </Link>
        {' · '}
        <Link to="/feedback" className="font-semibold underline">
          Feedback
        </Link>
      </div>
    )
  }

  return null
}
