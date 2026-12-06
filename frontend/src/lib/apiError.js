export function normalizeApiError(error) {
  if (error?.isApiError) return error
  const data = error?.response?.data
  const err = new Error(data?.message || error?.message || 'Request failed')
  err.status = error?.response?.status
  err.code = data?.code ?? null
  err.isApiError = true
  return err
}

export function isGeminiNotConfigured(error) {
  return error?.code === 'GEMINI_NOT_CONFIGURED'
}

export const GEMINI_CONFIG_MESSAGE =
  'AI analysis is unavailable. Configure the Gemini API key on the server, then try again.'
