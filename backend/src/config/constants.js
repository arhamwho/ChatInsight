const CHANNELS = [
  'Email',
  'Website Reviews',
  'Live Chat',
  'Social Media',
  'Customer Support',
]

const SENTIMENTS = ['Positive', 'Negative', 'Neutral']

const TOPICS = [
  'Product Quality',
  'Delivery',
  'Pricing',
  'Customer Support',
  'Packaging',
  'Returns and Refunds',
  'Payment',
  'Website Experience',
  'Product Availability',
  'Other',
]

const BATCH_SIZE = parseInt(process.env.BATCH_SIZE, 10) || 5
const GEMINI_CONCURRENCY = parseInt(process.env.GEMINI_CONCURRENCY, 10) || 2

const ANALYSIS_STATUSES = ['pending', 'processing', 'completed', 'failed']

const EVALUATION_BENCHMARKS = {
  label: 'Case-study benchmarks (reference only — not computed from live data)',
  methods: {
    keyword: { sentimentAccuracy: 71, topicAccuracy: 65 },
    traditional: { sentimentAccuracy: 84, topicAccuracy: 79 },
    llm: { sentimentAccuracy: 93, topicAccuracy: 90 },
  },
}

module.exports = {
  CHANNELS,
  SENTIMENTS,
  TOPICS,
  BATCH_SIZE,
  GEMINI_CONCURRENCY,
  ANALYSIS_STATUSES,
  EVALUATION_BENCHMARKS,
}