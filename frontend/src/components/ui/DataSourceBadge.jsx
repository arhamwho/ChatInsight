import Badge from './Badge'

/**
 * Makes the demo vs Gemini boundary visible in the UI.
 */
export default function DataSourceBadge({ source = 'demo' }) {
  if (source === 'gemini') {
    return <Badge tone="brand">Gemini analysis</Badge>
  }

  return <Badge tone="neutral">Demo dataset</Badge>
}
