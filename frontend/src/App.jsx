import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { JobProgressProvider } from './context/JobProgressContext'
import ProtectedRoute from './components/auth/ProtectedRoute'
import AppShell from './components/layout/AppShell'
import Login from './pages/Login'
import Register from './pages/Register'
import Overview from './pages/Overview'
import FeedbackExplorer from './pages/FeedbackExplorer'
import SentimentAnalysis from './pages/SentimentAnalysis'
import TopicAnalysis from './pages/TopicAnalysis'
import AIInsights from './pages/AIInsights'
import MonthlyReports from './pages/MonthlyReports'
import ImportDataset from './pages/ImportDataset'
import ModelEvaluation from './pages/ModelEvaluation'
import About from './pages/About'
import Settings from './pages/Settings'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <JobProgressProvider>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route element={<ProtectedRoute />}>
                <Route element={<AppShell />}>
                  <Route index element={<Overview />} />
                  <Route path="feedback" element={<FeedbackExplorer />} />
                  <Route path="sentiment" element={<SentimentAnalysis />} />
                  <Route path="topics" element={<TopicAnalysis />} />
                  <Route path="insights" element={<AIInsights />} />
                  <Route path="reports" element={<MonthlyReports />} />
                  <Route path="import" element={<ImportDataset />} />
                  <Route path="evaluation" element={<ModelEvaluation />} />
                  <Route path="about" element={<About />} />
                  <Route path="settings" element={<Settings />} />
                  <Route path="reports-old" element={<Navigate to="/reports" replace />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Route>
            </Routes>
          </JobProgressProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}