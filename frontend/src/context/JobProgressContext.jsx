import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { IMPORT_SESSION_KEY } from '../constants'
import { importApi } from '../services/api'
import { useAuth } from './AuthContext'

const JobProgressContext = createContext(null)

function loadSession() {
  try {
    const raw = localStorage.getItem(IMPORT_SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function saveSession(session) {
  if (!session) {
    localStorage.removeItem(IMPORT_SESSION_KEY)
    return
  }
  localStorage.setItem(IMPORT_SESSION_KEY, JSON.stringify(session))
}

export function JobProgressProvider({ children }) {
  const { user } = useAuth()
  const [summary, setSummaryState] = useState(null)
  const [job, setJob] = useState(null)
  const [analysisJobId, setAnalysisJobIdState] = useState(null)
  const [pendingAnalysis, setPendingAnalysis] = useState(0)
  const [analyzedCount, setAnalyzedCount] = useState(0)
  const [hydrated, setHydrated] = useState(false)

  const persist = useCallback((next) => {
    saveSession(next)
  }, [])

  const setSummary = useCallback(
    (value) => {
      setSummaryState(value)
      const prev = loadSession() || {}
      persist({
        ...prev,
        summary: value,
        analysisJobId: prev.analysisJobId || null,
        updatedAt: new Date().toISOString(),
      })
    },
    [persist],
  )

  const setAnalysisJobId = useCallback(
    (id) => {
      setAnalysisJobIdState(id)
      const prev = loadSession() || {}
      persist({
        ...prev,
        summary: prev.summary || null,
        analysisJobId: id,
        updatedAt: new Date().toISOString(),
      })
    },
    [persist],
  )

  const refreshCounts = useCallback(async () => {
    try {
      const data = await importApi.recentJobs()
      setPendingAnalysis(data.pendingAnalysis || 0)
      setAnalyzedCount(data.analyzed || 0)

      const running = (data.jobs || []).find(
        (j) => j.type === 'analyze-batch' && j.status === 'running',
      )
      const latestImport = (data.jobs || []).find((j) => j.type === 'import')

      if (running) {
        setAnalysisJobIdState(running.jobId)
        setJob(running)
        const prev = loadSession() || {}
        persist({
          ...prev,
          summary:
            prev.summary ||
            (latestImport
              ? {
                  jobId: latestImport.jobId,
                  inserted: latestImport.processedRecords,
                  duplicates: latestImport.meta?.duplicates || 0,
                  skipped: latestImport.meta?.skipped || 0,
                  pendingAnalysis: data.pendingAnalysis || 0,
                }
              : null),
          analysisJobId: running.jobId,
          updatedAt: new Date().toISOString(),
        })
      } else if (!loadSession()?.summary && latestImport) {
        setSummaryState({
          jobId: latestImport.jobId,
          inserted: latestImport.processedRecords,
          duplicates: latestImport.meta?.duplicates || 0,
          skipped: latestImport.meta?.skipped || 0,
          pendingAnalysis: data.pendingAnalysis || 0,
        })
      }

      return data
    } catch {
      return null
    }
  }, [persist])

  // Restore from localStorage + server when user logs in
  useEffect(() => {
    if (!user) {
      setSummaryState(null)
      setJob(null)
      setAnalysisJobIdState(null)
      setHydrated(true)
      return
    }

    let cancelled = false
    const session = loadSession()
    if (session?.summary) setSummaryState(session.summary)
    if (session?.analysisJobId) setAnalysisJobIdState(session.analysisJobId)

    ;(async () => {
      await refreshCounts()
      if (session?.analysisJobId) {
        try {
          const status = await importApi.jobStatus(session.analysisJobId)
          if (!cancelled) setJob(status)
        } catch {
          /* ignore */
        }
      } else if (session?.summary?.jobId) {
        try {
          const status = await importApi.jobStatus(session.summary.jobId)
          if (!cancelled) setJob(status)
        } catch {
          /* ignore */
        }
      }
      if (!cancelled) setHydrated(true)
    })()

    return () => {
      cancelled = true
    }
  }, [user, refreshCounts])

  // Poll only while analysis is running — stop when done so we don't burn the API rate limit
  useEffect(() => {
    if (!user || !analysisJobId) return undefined
    if (job?.jobId === analysisJobId && (job.status === 'completed' || job.status === 'failed')) {
      return undefined
    }

    let cancelled = false
    let intervalId = null

    const tick = async () => {
      try {
        const status = await importApi.jobStatus(analysisJobId)
        if (cancelled) return
        setJob(status)
        if (status.status === 'completed' || status.status === 'failed') {
          if (intervalId) clearInterval(intervalId)
          intervalId = null
          await refreshCounts()
        }
      } catch {
        /* ignore */
      }
    }

    tick()
    intervalId = setInterval(tick, 4000)
    return () => {
      cancelled = true
      if (intervalId) clearInterval(intervalId)
    }
  }, [user, analysisJobId, job?.status, job?.jobId, refreshCounts])

  const trackAnalysisStart = useCallback(
    (result, importSummary) => {
      if (importSummary) setSummary(importSummary)
      if (result?.jobId) {
        setAnalysisJobId(result.jobId)
        setJob({
          jobId: result.jobId,
          status: result.status || 'running',
          processedRecords: result.processed || 0,
          totalRecords: result.total || 0,
          pendingRecords: result.total || 0,
          failedRecords: 0,
          type: 'analyze-batch',
        })
      } else {
        setJob({
          status: result?.status || 'completed',
          processedRecords: result?.processed || 0,
          totalRecords: result?.total || 0,
          type: 'analyze-batch',
        })
        refreshCounts()
      }
    },
    [setSummary, setAnalysisJobId, refreshCounts],
  )

  const clearSession = useCallback(() => {
    saveSession(null)
    setSummaryState(null)
    setJob(null)
    setAnalysisJobIdState(null)
  }, [])

  const analysisRunning = job?.type === 'analyze-batch' && job?.status === 'running'

  const value = useMemo(
    () => ({
      summary,
      setSummary,
      job,
      setJob,
      analysisJobId,
      setAnalysisJobId,
      pendingAnalysis,
      analyzedCount,
      hydrated,
      analysisRunning,
      refreshCounts,
      trackAnalysisStart,
      clearSession,
    }),
    [
      summary,
      setSummary,
      job,
      analysisJobId,
      pendingAnalysis,
      analyzedCount,
      hydrated,
      analysisRunning,
      refreshCounts,
      trackAnalysisStart,
      clearSession,
    ],
  )

  return <JobProgressContext.Provider value={value}>{children}</JobProgressContext.Provider>
}

export function useJobProgress() {
  const ctx = useContext(JobProgressContext)
  if (!ctx) throw new Error('useJobProgress must be used within JobProgressProvider')
  return ctx
}
