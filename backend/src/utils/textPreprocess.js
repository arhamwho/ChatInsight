const { CHANNELS } = require('../config/constants')

const channelMap = {
  email: 'Email',
  'website reviews': 'Website Reviews',
  'website review': 'Website Reviews',
  website: 'Website Reviews',
  'live chat': 'Live Chat',
  livechat: 'Live Chat',
  chat: 'Live Chat',
  'social media': 'Social Media',
  social: 'Social Media',
  twitter: 'Social Media',
  facebook: 'Social Media',
  'customer support': 'Customer Support',
  support: 'Customer Support',
}

function normalizeWhitespace(text) {
  if (typeof text !== 'string') return ''
  return text.replace(/\s+/g, ' ').trim()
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

function preprocessFeedbackRow(row) {
  const feedbackId = normalizeWhitespace(
    row.feedbackId || row['Feedback ID'] || row.id || '',
  )
  const feedbackText = normalizeWhitespace(
    row.feedbackText || row['Feedback Text'] || row.text || '',
  )
  const date = parseFeedbackDate(row.date || row.Date)
  const channel = normalizeChannel(row.channel || row.Channel)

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
}