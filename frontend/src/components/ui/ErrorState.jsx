import { AlertTriangle } from 'lucide-react'
import { cn } from '../../lib/utils'
import Button from './Button'

export default function ErrorState({
  title = 'Something went wrong',
  description = 'We could not load this section. Please try again.',
  onRetry,
  className,
}) {
  return (
    <div
      className={cn(
        'flex min-h-64 flex-col items-center justify-center rounded-2xl border border-rose-100 bg-rose-50/50 px-6 py-10 text-center',
        className,
      )}
      role="alert"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-rose-100">
        <AlertTriangle className="h-5 w-5 text-rose-600" />
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
        {description}
      </p>
      {onRetry ? (
        <Button className="mt-5" variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  )
}
