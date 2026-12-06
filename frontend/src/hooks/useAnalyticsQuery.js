import { useMemo } from 'react'
import { rangeToQuery } from '../components/ui/DateRangeFilter'

export function useAnalyticsParams(preset, from, to, extra = {}) {
  return useMemo(() => ({ ...rangeToQuery(preset, from, to), ...extra }), [preset, from, to, extra])
}