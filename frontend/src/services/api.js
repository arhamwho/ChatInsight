import axios from 'axios'
import { TOKEN_KEY } from '../constants'
import { normalizeApiError } from '../lib/apiError'

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api'

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

const api = axios.create({ baseURL })

let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

api.interceptors.request.use((config) => {
  const token = getStoredToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && unauthorizedHandler) {
      unauthorizedHandler()
    }
    return Promise.reject(normalizeApiError(error))
  },
)

function buildParams(params = {}) {
  const out = {}
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') out[key] = value
  }
  return out
}

export const authApi = {
  login: (email, password) => api.post('/auth/login', { email, password }).then((r) => r.data),
  register: (name, email, password) =>
    api.post('/auth/register', { name, email, password }).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
}

export const healthApi = {
  get: () => api.get('/health').then((r) => r.data),
}

export const feedbackApi = {
  list: (params) => api.get('/feedback', { params: buildParams(params) }).then((r) => r.data),
  get: (id) => api.get(`/feedback/${id}`).then((r) => r.data),
  create: (body) => api.post('/feedback', body).then((r) => r.data),
  remove: (id) => api.delete(`/feedback/${id}`).then((r) => r.data),
  analyze: (id, force = true) =>
    api.post(`/feedback/${id}/analyze`, { force }).then((r) => r.data),
}

export const analyticsApi = {
  overview: (params) => api.get('/analytics/overview', { params: buildParams(params) }).then((r) => r.data),
  sentiment: (params) => api.get('/analytics/sentiment', { params: buildParams(params) }).then((r) => r.data),
  topics: (params) => api.get('/analytics/topics', { params: buildParams(params) }).then((r) => r.data),
  channels: (params) => api.get('/analytics/channels', { params: buildParams(params) }).then((r) => r.data),
  trends: (params) => api.get('/analytics/trends', { params: buildParams(params) }).then((r) => r.data),
}

export const aiApi = {
  generateInsights: (body) => api.post('/ai/generate-insights', body).then((r) => r.data),
  analyze: (body) => api.post('/ai/analyze', body).then((r) => r.data),
}

export const importApi = {
  uploadCsv: (file) => {
    const form = new FormData()
    form.append('file', file)
    return api
      .post('/import/csv', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 10 * 60 * 1000, // large CSVs on free hosts can take a few minutes
      })
      .then((r) => r.data)
  },
  jobStatus: (jobId) => api.get(`/import/${jobId}/status`).then((r) => r.data),
  recentJobs: () => api.get('/import/jobs/recent').then((r) => r.data),
  startAnalysis: (jobId) =>
    api
      .post(`/import/${jobId}/start-analysis`, null, { timeout: 60 * 1000 })
      .then((r) => r.data),
  analyzePending: (limit = 500) =>
    api.post('/import/analyze-pending', { limit }, { timeout: 60 * 1000 }).then((r) => r.data),
}

export const reportsApi = {
  list: (limit = 20) => api.get('/reports', { params: { limit } }).then((r) => r.data),
  generate: (body) => api.post('/reports/generate', body).then((r) => r.data),
  get: (id) => api.get(`/reports/${id}`).then((r) => r.data),
  downloadPdf: async (id) => {
    const response = await api.get(`/reports/${id}/pdf`, { responseType: 'blob' })
    return response.data
  },
}

export const evaluationApi = {
  benchmarks: () => api.get('/evaluation/benchmarks').then((r) => r.data),
  samples: () => api.get('/evaluation/samples').then((r) => r.data),
  addSample: (body) => api.post('/evaluation/samples', body).then((r) => r.data),
  run: (repredict = false) => api.post('/evaluation/run', { repredict }).then((r) => r.data),
}

export default api