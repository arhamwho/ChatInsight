import { AlertTriangle } from 'lucide-react'
import { GEMINI_CONFIG_MESSAGE, isGeminiNotConfigured } from '../../lib/apiError'
import Card from './Card'

export default function GeminiConfigBanner({ error }) {
  if (!error || !isGeminiNotConfigured(error)) return null
  return (
    <Card className="border-amber-200 bg-amber-50">
      <div className="flex gap-3">
        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="text-sm font-semibold text-amber-900">Gemini not configured</p>
          <p className="mt-1 text-sm text-amber-800">{error.message || GEMINI_CONFIG_MESSAGE}</p>
        </div>
      </div>
    </Card>
  )
}