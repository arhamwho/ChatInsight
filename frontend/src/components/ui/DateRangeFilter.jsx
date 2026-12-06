import { RANGE_PRESETS } from '../../constants'
import Input from './Input'
import { cn } from '../../lib/utils'

export default function DateRangeFilter({ preset, onPresetChange, from, to, onFromChange, onToChange }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="flex flex-wrap gap-2">
        {RANGE_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPresetChange(p.id)}
            className={cn(
              'rounded-xl px-3 py-2 text-sm font-medium transition',
              preset === p.id
                ? 'bg-brand-600 text-white shadow-sm'
                : 'border border-border bg-white text-slate-600 hover:bg-slate-50',
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      {preset === 'custom' ? (
        <div className="flex flex-wrap gap-3">
          <Input type="date" label="From" value={from} onChange={(e) => onFromChange(e.target.value)} className="w-40" />
          <Input type="date" label="To" value={to} onChange={(e) => onToChange(e.target.value)} className="w-40" />
        </div>
      ) : null}
    </div>
  )
}

export function rangeToQuery(preset, from, to) {
  if (preset === 'custom') {
    return { from: from || undefined, to: to || undefined }
  }
  return { range: preset }
}