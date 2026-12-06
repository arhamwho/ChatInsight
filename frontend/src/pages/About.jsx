import PageHeader from '../components/layout/PageHeader'
import Card, { CardHeader } from '../components/ui/Card'
import Badge from '../components/ui/Badge'

const pillars = [
  { title: 'Sentiment', body: 'Classify each message as positive, negative or neutral with contextual understanding — including mixed feedback.' },
  { title: 'Topics', body: 'Map conversations to ten business themes such as delivery, pricing, support and product quality.' },
  { title: 'Intelligence', body: 'Turn aggregates into executive insights and monthly management reports your teams can act on.' },
]

const methods = [
  { name: 'Keyword-based', sentiment: '71%', topic: '65%' },
  { name: 'Traditional NLP', sentiment: '84%', topic: '79%' },
  { name: 'LLM-based', sentiment: '93%', topic: '90%', highlight: true },
]

export default function About() {
  return (
    <div className="space-y-6">
      <PageHeader description="Enterprise feedback intelligence for product, logistics and customer experience teams." />

      <Card className="overflow-hidden p-0">
        <div className="bg-slate-950 px-6 py-10 text-white sm:px-8">
          <div className="flex flex-wrap gap-2">
            <Badge tone="brand">Sentiment</Badge>
            <Badge tone="brand">Topics</Badge>
            <Badge tone="brand">LLM analytics</Badge>
          </div>
          <h2 className="mt-5 max-w-2xl font-display text-4xl leading-tight">
            From unstructured feedback to decisions
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300">
            ChatInsight ingests omni-channel customer feedback, cleans it, classifies sentiment and topics,
            then surfaces trends and recommendations for product quality, delivery and support.
          </p>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {pillars.map((p) => (
          <Card key={p.title}>
            <h3 className="text-sm font-semibold text-slate-900">{p.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{p.body}</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title="Method comparison" description="Industry benchmark accuracies used for evaluation planning." />
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-slate-500">
                <th className="py-2 pr-4 font-medium">Approach</th>
                <th className="py-2 pr-4 font-medium">Sentiment</th>
                <th className="py-2 font-medium">Topics</th>
              </tr>
            </thead>
            <tbody>
              {methods.map((m) => (
                <tr key={m.name} className="border-b border-border/70">
                  <td className={`py-2.5 pr-4 font-medium ${m.highlight ? 'text-brand-700' : 'text-slate-800'}`}>
                    {m.name}
                    {m.highlight ? ' · recommended' : ''}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-600">{m.sentiment}</td>
                  <td className="py-2.5 text-slate-600">{m.topic}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="How summaries are produced" />
          <p className="text-sm leading-relaxed text-slate-600">
            Numerical statistics are calculated in the database first. The language model then interprets those
            verified figures and representative quotes — it does not invent volumes or percentages.
          </p>
        </Card>
        <Card>
          <CardHeader title="Business impact" />
          <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600">
            <li>Improve product quality with recurring defect themes.</li>
            <li>Tighten delivery SLAs when late-shipment complaints rise.</li>
            <li>Coach support teams using refund and wait-time patterns.</li>
          </ul>
        </Card>
      </div>
    </div>
  )
}
