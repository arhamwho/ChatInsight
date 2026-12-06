import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { MessageSquareHeart } from 'lucide-react'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function Login() {
  const { login, isAuthenticated, loading } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('admin@chatinsight.local')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (!loading && isAuthenticated) {
    const dest = location.state?.from || '/'
    return <Navigate to={dest} replace />
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password)
      toast.success('Welcome back')
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setError(err.message || 'Login failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen">
      <AuthPanel />
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <LoginForm
          onSubmit={handleSubmit}
          error={error}
          email={email}
          password={password}
          setEmail={setEmail}
          setPassword={setPassword}
          submitting={submitting}
        />
      </div>
    </div>
  )
}

function AuthPanel() {
  return (
    <div className="relative hidden w-[44%] overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 p-12 text-white lg:flex lg:flex-col lg:justify-between">
      <div>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
            <MessageSquareHeart className="h-6 w-6" strokeWidth={2.2} />
          </div>
          <div>
            <p className="text-xl font-bold tracking-tight">ChatInsight</p>
            <p className="text-sm text-brand-100">Feedback intelligence</p>
          </div>
        </div>
        <h1 className="mt-16 max-w-md font-display text-4xl font-semibold leading-tight">
          Turn Customer Feedback Into Business Intelligence
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-brand-100">
          Monitor sentiment, topics, and channels across millions of messages. Demo seed data is clearly separated from live Gemini analysis.
        </p>
      </div>
      <p className="text-xs text-brand-200">Demo: admin@chatinsight.local · password in README</p>
    </div>
  )
}

function LoginForm({ onSubmit, error, email, password, setEmail, setPassword, submitting }) {
  return (
    <div className="w-full max-w-md">
      <div className="mb-8 lg:hidden">
        <div className="flex items-center gap-2">
          <MessageSquareHeart className="h-8 w-8 text-brand-600" />
          <span className="text-xl font-bold text-slate-900">ChatInsight</span>
        </div>
        <p className="mt-2 text-sm text-slate-500">Turn Customer Feedback Into Business Intelligence</p>
      </div>
      <h2 className="text-2xl font-bold text-slate-900">Sign in</h2>
      <p className="mt-1 text-sm text-slate-500">Access your analytics dashboard</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <Input label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        New here?{' '}
        <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
          Create an account
        </Link>
      </p>
    </div>
  )
}