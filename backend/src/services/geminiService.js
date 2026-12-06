const { getGeminiClient, assertGeminiConfigured, getModelName } = require('../config/gemini')
const { TOPICS, SENTIMENTS } = require('../config/constants')
const { validateAiResponse } = require('../utils/validateAiResponse')
const logger = require('../utils/logger')

const ANALYSIS_SCHEMA = `Return JSON only with:
- sentiment: one of ${SENTIMENTS.join('|')} (dominant overall tone)
- confidence: number 0-1
- topics: array of 1-3 from exactly this list: ${TOPICS.join(', ')}
- positiveAspects: string array (may be empty)
- negativeAspects: string array (may be empty)
- explanation: brief string`

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function generateJson(prompt, systemHint) {
  assertGeminiConfigured()
  const client = getGeminiClient()
  const model = client.getGenerativeModel({
    model: getModelName(),
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2,
    },
  })

  const fullPrompt = systemHint ? `${systemHint}\n\n${prompt}` : prompt
  let lastError

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const result = await model.generateContent(fullPrompt)
      const text = result.response.text()
      const parsed = JSON.parse(text)
      return parsed
    } catch (err) {
      lastError = err
      logger.warn(`Gemini attempt ${attempt} failed:`, err.message)
      if (attempt < 3) await sleep(500 * attempt)
    }
  }

  throw new Error(`Gemini request failed after retries: ${lastError?.message}`)
}

async function analyzeFeedback(text) {
  const prompt = `Analyze this customer feedback for an e-commerce business.

${ANALYSIS_SCHEMA}

Feedback:
"""
${text}
"""`

  const raw = await generateJson(prompt)
  return validateAiResponse(raw)
}

async function generateInsights({ stats, examples }) {
  const systemHint =
    'You are a feedback analytics assistant. Use ONLY the statistics and example quotes provided. Do NOT invent counts, percentages, or trends not present in the data. If something is unknown, say so.'

  const prompt = `Based strictly on these aggregated stats and examples, write actionable insights as JSON:
{
  "summary": "string",
  "keyFindings": ["string"],
  "risks": ["string"],
  "opportunities": ["string"]
}

STATS (authoritative):
${JSON.stringify(stats, null, 2)}

EXAMPLE FEEDBACK SNIPPETS:
${JSON.stringify(examples, null, 2)}`

  return generateJson(prompt, systemHint)
}

async function generateMonthlyReport({ stats, examples, month, year }) {
  const systemHint =
    'You are generating a monthly customer feedback report. Use ONLY provided stats and examples. Never fabricate metrics or customer quotes.'

  const prompt = `Month: ${month}/${year}

Return JSON:
{
  "executiveSummary": "string",
  "complaints": ["string"],
  "positiveExperiences": ["string"],
  "emergingTrends": ["string"],
  "recommendations": {
    "productQuality": "string",
    "delivery": "string",
    "customerSupport": "string",
    "overall": "string"
  }
}

STATS:
${JSON.stringify(stats, null, 2)}

REPRESENTATIVE EXAMPLES:
${JSON.stringify(examples, null, 2)}`

  return generateJson(prompt, systemHint)
}

module.exports = {
  analyzeFeedback,
  generateInsights,
  generateMonthlyReport,
}