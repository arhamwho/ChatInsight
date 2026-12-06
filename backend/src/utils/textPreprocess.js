const { CHANNELS } = require('../config/constants')

const channelMap = {
  email: 'Email',
  'website reviews': 'Website Reviews',
  'website review': 'Website Reviews',
  website: 'Website Reviews',
  review: 'Website Reviews',
  reviews: 'Website Reviews',
  amazon: 'Website Reviews',
  store: 'Website Reviews',
  'live chat': 'Live Chat',
  livechat: 'Live Chat',
  chat: 'Live Chat',
  'social media': 'Social Media',
  social: 'Social Media',
  twitter: 'Social Media',
  facebook: 'Social Media',
  instagram: 'Social Media',
  'customer support': 'Customer Support',
  support: 'Customer Support',
  helpdesk: 'Customer Support',
}

const ID_KEYS = [
  'feedbackid',
  'feedback id',
  'feedback_id',
  'id',
  'reviewid',
  'review id',
  'review_id',
  'asin',
]

const TEXT_KEYS = [
  'feedbacktext',
  'feedback text',
  'feedback_text',
  'text',
  'reviewtext',
  'review text',
  'review_text',
  'review',
  'comment',
  'comments',
  'message',
  'body',
  'content',
  'description',
  'feedback',
]

const TITLE_KEYS = [
  'reviewtitle',
  'review title',
  'review_title',
  'title',
  'subject',
  'headline',
  'summary',
]

const DATE_KEYS = [
  'date',
  'reviewdate',
  'review date',
  'review_date',
  'createdat',
  'created at',
  'created_at',
  'timestamp',
  'time',
  'date of experience',
  'dateofexperience',
  'postedat',
  'posted at',
]

const CHANNEL_KEYS = [
  'channel',
  'source',
  'platform',
  'origin',
  'medium',
]

function normalizeWhitespace(text) {
  if (typeof text !== 'string') return ''
  return text.replace(/\s+/g, ' ').trim()
}

function normalizeKey(key) {
  return String(key || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
}

/** Build a lowercase-key map so Amazon/Shopify/etc. headers all resolve. */
function normalizeRowKeys(row) {
  const out = {}
  for (const [key, value] of Object.entries(row || {})) {
    out[normalizeKey(key)] = value
  }
  return out
}

function pickField(row, keys) {
  for (const key of keys) {
    const val = row[normalizeKey(key)]
    if (val != null && String(val).trim() !== '') return val
  }
  return null
}

function normalizeChannel(raw) {
  if (!raw) return null
  const trimmed = String(raw).trim()
  if (CHANNELS.includes(trimmed)) return trimmed
  const key = trimmed.toLowerCase()
  return channelMap[key] || null
}

function parseFeedbackDate(raw) {
  if (!raw) return null
  const d = raw instanceof Date ? raw : new Date(raw)
  if (Number.isNaN(d.getTime())) return null
  return d
}

function isTooShort(text, minLen = 5) {
  return normalizeWhitespace(text).length < minLen
}

function isIrrelevantFeedback(text) {
  const t = normalizeWhitespace(text).toLowerCase()
  if (isTooShort(t)) return true
  const junk = ['n/a', 'na', 'none', 'no comment', 'test', 'asdf', 'xxx']
  return junk.includes(t)
}

function extractFeedbackText(row) {
  const body = normalizeWhitespace(String(pickField(row, TEXT_KEYS) || ''))
  const title = normalizeWhitespace(String(pickField(row, TITLE_KEYS) || ''))
  if (title && body) {
    if (body.toLowerCase().startsWith(title.toLowerCase())) return body
    return `${title}. ${body}`
  }
  return body || title
}

function preprocessFeedbackRow(row, { defaultChannel = 'Website Reviews' } = {}) {
  const normalized = normalizeRowKeys(row)

  const feedbackId = normalizeWhitespace(String(pickField(normalized, ID_KEYS) || ''))
  const feedbackText = extractFeedbackText(normalized)
  const date =
    parseFeedbackDate(pickField(normalized, DATE_KEYS)) || new Date()
  const channel =
    normalizeChannel(pickField(normalized, CHANNEL_KEYS)) || defaultChannel

  const errors = []
  if (!feedbackText) errors.push('Missing feedback text')
  if (isIrrelevantFeedback(feedbackText)) errors.push('Feedback text too short or irrelevant')
  if (!date) errors.push('Invalid or missing date')
  if (!channel) errors.push('Invalid or missing channel')

  return {
    feedbackId: feedbackId || null,
    feedbackText,
    date,
    channel,
    valid: errors.length === 0,
    errors,
  }
}

module.exports = {
  normalizeWhitespace,
  normalizeChannel,
  parseFeedbackDate,
  isTooShort,
  isIrrelevantFeedback,
  preprocessFeedbackRow,
  normalizeRowKeys,
  extractFeedbackText,
}
