import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8000',
  headers: { 'Content-Type': 'application/json' },
})

const PUBLIC_ENDPOINTS = [
  '/api/auth/register/',
  '/api/auth/verify-otp/',
  '/api/auth/resend-otp/',
  '/api/auth/login/',
  '/api/auth/forgot-password/',
  '/api/auth/reset-password/',
]

api.interceptors.request.use(config => {
  const isPublic = PUBLIC_ENDPOINTS.some(ep => config.url?.includes(ep))
  if (!isPublic) {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default api