import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import AnalysisBanner from './AnalysisBanner'
import { pageMeta } from './navConfig'

export default function AppShell() {
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const meta = pageMeta[location.pathname] ?? {
    title: 'ChatInsight',
    subtitle: 'Customer feedback analytics platform',
  }

  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  return (
    <div className="flex min-h-screen bg-surface">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar title={meta.title} subtitle={meta.subtitle} onMenuClick={() => setSidebarOpen(true)} />
        <AnalysisBanner />

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>

        <footer className="border-t border-border px-4 py-3 text-center text-[11px] text-slate-400 sm:px-6 lg:px-8">
          © {new Date().getFullYear()} ChatInsight
        </footer>
      </div>
    </div>
  )
}