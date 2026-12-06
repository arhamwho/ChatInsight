import { AlertTriangle } from 'lucide-react'
import { GEMINI_CONFIG_MESSAGE, isGeminiNotConfigured } from '../../lib/apiError'
import Card from './Card'

export default function GeminiConfigBanner({ error }) {
  if (!error || !isGeminiNotConfigured(error)) return null
  return (
    <Card className="border-amber-200/80 bg-amber-50/80">
      <div className="flex gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div>
          <p className="text-sm font-semibold text-amber-950">AI unavailable</p>
          <p className="mt-1 text-sm text-amber-900/80">{error.message || GEMINI_CONFIG_MESSAGE}</p>
        </div>
      </div>
    </Card>
  )
}
