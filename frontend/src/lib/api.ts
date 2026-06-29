// ─── Vows & Venues — Axios API Instance ──────────────────────────────────────
import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

const PUBLIC_ENDPOINTS = [
  '/register/',
  '/google/',
  '/login/',
  '/forgot-password/',
  '/reset-password/',
]

// ─── Request interceptor: attach token for protected routes ───────────────────
api.interceptors.request.use(config => {
  const isPublic = PUBLIC_ENDPOINTS.some(ep => config.url?.includes(ep))
  if (!isPublic) {
    const token = typeof window !== 'undefined'
      ? localStorage.getItem('access_token')
      : null
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ─── Response interceptor: handle 401 unauthorized ───────────────────────────
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        window.location.href = '/registration/login'
      }
    }
    return Promise.reject(err)
  }
)

export default api