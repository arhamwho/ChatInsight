import Badge from './Badge'

/** Professional analysis-status chip (no demo labelling). */
export default function DataSourceBadge({ source, status }) {
  if (status === 'pending' || status === 'processing') {
    return <Badge tone="warning">Pending</Badge>
  }
  if (status === 'failed') {
    return <Badge tone="danger">Failed</Badge>
  }
  if (source === 'gemini') {
    return <Badge tone="brand">AI analysed</Badge>
  }
  if (status === 'completed' || source) {
    return <Badge tone="success">Analysed</Badge>
  }
  return null
}
