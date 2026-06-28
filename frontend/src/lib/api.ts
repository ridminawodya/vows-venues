<<<<<<< HEAD
import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8000',
  headers: { 'Content-Type': 'application/json' },
})

const PUBLIC_ENDPOINTS = [
  '/api/auth/register/',
  '/api/auth/google/',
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
=======
// ─── Vows & Venues — Axios API Client ────────────────────────────────────────
import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import type {
  User, PublicUser, LoginResponse, MatchScore, ProfileCompletion,
  Conversation, Message, Notification, SurveyWeight, AdminStats,
  AdminUser, FamilyDetails, ReligiousDetails, LifestyleDetails,
  PartnerPreferences, UserProfile, SearchParams,
} from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';

// ─── Axios instance ───────────────────────────────────────────────────────────
const api: AxiosInstance = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Request interceptor — attach JWT ────────────────────────────────────────
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// ─── Response interceptor — auto-refresh on 401 ──────────────────────────────
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config as AxiosRequestConfig & { _retry?: boolean };
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = localStorage.getItem('refresh_token');
        if (refresh) {
          const { data } = await axios.post(`${API_BASE}/auth/refresh/`, { refresh });
          localStorage.setItem('access_token', data.access);
          if (original.headers) {
            (original.headers as Record<string, string>).Authorization = `Bearer ${data.access}`;
          }
          return api(original);
        }
      } catch {
        // Refresh failed — clear tokens
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(err);
  }
);

// ─── Helper ───────────────────────────────────────────────────────────────────
function data<T>(res: AxiosResponse<T>): T {
  return res.data;
}

// ─── AUTH ─────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (payload: {
    email: string;
    username: string;
    password: string;
    confirm_password: string;
  }) => api.post<LoginResponse>('/auth/register/', payload).then(data),

  login: (email: string, password: string) =>
    api.post<LoginResponse>('/auth/login/', { email, password }).then(data),

  logout: (refresh: string) =>
    api.post('/auth/logout/', { refresh }).then(data),

  refresh: (refresh: string) =>
    api.post<{ access: string }>('/auth/refresh/', { refresh }).then(data),

  verifyEmail: (token: string) =>
    api.post('/auth/verify-email/', { token }).then(data),

  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password/', { email }).then(data),

  resetPassword: (token: string, password: string) =>
    api.post('/auth/reset-password/', { token, password }).then(data),

  me: () => api.get<User>('/auth/me/').then(data),
  patchMe: (d: Partial<User>) => api.patch<User>('/auth/me/', d).then(data),
};

// ─── PROFILE SECTIONS ─────────────────────────────────────────────────────────
export const profileApi = {
  getPersonal: () => api.get<UserProfile>('/auth/me/profile/').then(data),
  patchPersonal: (d: Partial<UserProfile>) =>
    api.patch<UserProfile>('/auth/me/profile/', d).then(data),

  getFamily: () => api.get<FamilyDetails>('/auth/me/family/').then(data),
  patchFamily: (d: Partial<FamilyDetails>) =>
    api.patch<FamilyDetails>('/auth/me/family/', d).then(data),

  getReligion: () => api.get<ReligiousDetails>('/auth/me/religion/').then(data),
  patchReligion: (d: Partial<ReligiousDetails>) =>
    api.patch<ReligiousDetails>('/auth/me/religion/', d).then(data),

  getLifestyle: () => api.get<LifestyleDetails>('/auth/me/lifestyle/').then(data),
  patchLifestyle: (d: Partial<LifestyleDetails>) =>
    api.patch<LifestyleDetails>('/auth/me/lifestyle/', d).then(data),

  getPreferences: () => api.get<PartnerPreferences>('/auth/me/preferences/').then(data),
  patchPreferences: (d: Partial<PartnerPreferences>) =>
    api.patch<PartnerPreferences>('/auth/me/preferences/', d).then(data),

  getPhotos: () => api.get<{ id: number; image: string; is_primary: boolean; order: number; uploaded_at: string }[]>('/auth/me/photos/').then(data),
  uploadPhoto: (formData: FormData) =>
    api.post('/auth/me/photos/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(data),
  deletePhoto: (id: number) => api.delete(`/auth/me/photos/${id}/`).then(data),
  patchPhoto: (id: number, d: { is_primary?: boolean }) =>
    api.patch(`/auth/me/photos/${id}/`, d).then(data),

  getCompletion: () => api.get<ProfileCompletion>('/auth/me/completion/').then(data),

  getPublic: (id: string) => api.get<PublicUser>(`/profiles/${id}/`).then(data),
};

// ─── MATCHES ──────────────────────────────────────────────────────────────────
export const matchApi = {
  suggestions: () => api.get<MatchScore[]>('/matches/suggestions/').then(data),
  compatibility: (id: string) =>
    api.get<MatchScore>(`/matches/${id}/compatibility/`).then(data),
  like: (id: string) => api.post(`/matches/${id}/like/`).then(data),
  shortlist: (id: string) => api.post(`/matches/${id}/shortlist/`).then(data),
  removeShortlist: (id: string) => api.delete(`/matches/${id}/shortlist/`).then(data),
  shortlisted: () => api.get<PublicUser[]>('/matches/shortlisted/').then(data),
  search: (params: SearchParams) =>
    api.get<PublicUser[]>('/search/', { params }).then(data),
};

// ─── MESSAGING ────────────────────────────────────────────────────────────────
export const msgApi = {
  list: () => api.get<Conversation[]>('/messages/').then(data),
  start: (userId: string) =>
    api.post<{ conversation_id: string }>('/messages/', { user_id: userId }).then(data),
  messages: (convoId: string) =>
    api.get<Message[]>(`/messages/${convoId}/`).then(data),
  send: (convoId: string, content: string) =>
    api.post<Message>(`/messages/${convoId}/`, { content }).then(data),
};

// ─── NOTIFICATIONS ────────────────────────────────────────────────────────────
export const notifApi = {
  list: () => api.get<Notification[]>('/notifications/').then(data),
  markRead: (id: number) =>
    api.patch(`/notifications/${id}/read/`).then(data),
  markAllRead: () => api.post('/notifications/mark-all-read/').then(data),
};

// ─── ADMIN ────────────────────────────────────────────────────────────────────
export const adminApi = {
  stats: () => api.get<AdminStats>('/admin-panel/stats/').then(data),
  users: (status?: string) =>
    api.get<AdminUser[]>('/admin-panel/users/', { params: { status } }).then(data),
  userAction: (id: string, action: 'approve' | 'reject' | 'ban' | 'unban') =>
    api.post(`/admin-panel/users/${id}/action/`, { action }).then(data),
  weights: () => api.get<SurveyWeight[]>('/admin-panel/weights/').then(data),
  updateWeights: (weights: { factor: string; weight: number }[]) =>
    api.patch<SurveyWeight[]>('/admin-panel/weights/', weights).then(data),
};

export default api;
>>>>>>> origin/feature/dev2-matchmaking
