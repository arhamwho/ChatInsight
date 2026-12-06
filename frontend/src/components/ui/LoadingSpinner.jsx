import { cn } from '../../lib/utils'

export default function LoadingSpinner({ label = 'Loading…', className }) {
  return (
    <div
      className={cn(
        'flex min-h-48 flex-col items-center justify-center gap-3 text-slate-500',
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-brand-100 border-t-brand-600" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  )
}
