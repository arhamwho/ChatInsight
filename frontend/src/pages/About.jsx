import PageHeader from '../components/layout/PageHeader'
import Card, { CardHeader } from '../components/ui/Card'

const stats = [
  { label: 'Monthly volume (case study)', value: '2 lakh messages / month' },
  { label: 'Analysis window', value: '18 months' },
  { label: 'Total messages', value: '36,00,000' },
  { label: 'Channels', value: '5' },
  { label: 'Sentiment classes', value: '3 (Positive, Negative, Neutral)' },
  { label: 'Topic taxonomy', value: '10 curated topics' },
]

export default function About() {
  return (
    <div className="space-y-6">
      <PageHeader description="ChatInsight capstone case study — e-commerce customer experience at scale." />

      <Card>
        <CardHeader title="Project overview" />
        <p className="text-sm leading-relaxed text-slate-700">
          ChatInsight is a B.Tech CSE final-year platform that turns high-volume omni-channel customer feedback into
          actionable business intelligence. The case study models a large e-commerce retailer drowning in unstructured
          reviews, chats, emails, and social mentions — and uses AI-assisted sentiment and topic classification to
          surface quality, delivery, pricing, and support issues early.
        </p>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label} padding className="p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{s.label}</p>
            <p className="mt-2 text-lg font-bold text-slate-900">{s.value}</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title="Objectives" />
        <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
          <li>Ingest and normalise feedback from Email, Website Reviews, Live Chat, Social Media, and Customer Support.</li>
          <li>Classify sentiment and multi-label topics with transparent demo vs Gemini labelling.</li>
          <li>Provide executive dashboards, monthly reports, and model evaluation against case-study benchmarks.</li>
          <li>Support CSV import at capstone scale patterns with batch analysis jobs.</li>
        </ul>
      </Card>
    </div>
  )
}