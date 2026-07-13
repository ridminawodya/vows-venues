/**
 * api.ts
 * ------
 * Axios-backed wrapper over the Django REST backend.
 * All functions throw ApiError on non-2xx responses.
 * Base URL reads from NEXT_PUBLIC_API_URL env var (falls back to '/api' proxy).
 */

import axios, { AxiosError } from "axios";
import type {
  CoupleProfile, CoupleProfileUpdate,
  Vendor, VendorCategory,
  Proposal, Payment,
  CouplePreference, VendorScore,
  PaginatedResponse,
} from "./types";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api";

// ── Axios instance ───────────────────────────────────────────────────────────

const axiosClient = axios.create({
  baseURL: BASE,
  headers: { "Content-Type": "application/json" },
})

const PUBLIC_ENDPOINTS = [
  '/register/',
  '/google/',
  '/login/',
  '/forgot-password/',
  '/reset-password/',
]

// Attach token for protected routes
axiosClient.interceptors.request.use(config => {
  const isPublic = PUBLIC_ENDPOINTS.some(ep => config.url?.includes(ep))
  if (!isPublic) {
    const token = typeof window !== 'undefined'
      ? localStorage.getItem('access_token')
      : null
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle 401 unauthorized globally
axiosClient.interceptors.response.use(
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

export default axiosClient

// ── Error type ───────────────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor(public status: number, message: string, public body?: unknown) {
    super(message);
    this.name = "ApiError";
  }
}

// ── Core request helper (now backed by axios) ───────────────────────────────

async function request<T>(
  path: string,
  options: { method?: string; body?: string; headers?: Record<string, string> } = {}
): Promise<T> {
  try {
    const res = await axiosClient.request<T>({
      url: path,
      method: options.method ?? "GET",
      data: options.body ? JSON.parse(options.body) : undefined,
      headers: options.headers,
    });

    // 204 No Content
    if (res.status === 204) return undefined as T;
    return res.data;
  } catch (err) {
    const axiosErr = err as AxiosError;
    if (axiosErr.response) {
      throw new ApiError(
        axiosErr.response.status,
        `API ${axiosErr.response.status} at ${path}`,
        axiosErr.response.data
      );
    }
    throw new ApiError(0, `Network error at ${path}`, axiosErr.message);
  }
}

// ── Accounts ─────────────────────────────────────────────────────────────────

export const accountsApi = {
  getProfile: (coupleId: string) =>
    request<CoupleProfile>(`/accounts/profile/${coupleId}/`),

  updateProfile: (coupleId: string, data: CoupleProfileUpdate) =>
    request<CoupleProfile>(`/accounts/profile/${coupleId}/update/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  listCouples: () =>
    request<PaginatedResponse<CoupleProfile>>(`/accounts/couples/`),
};

// ── Vendors ──────────────────────────────────────────────────────────────────

export const vendorsApi = {
  listCategories: () =>
    request<VendorCategory[]>(`/vendors/categories/`),

  list: (params?: { category?: string; district?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set("category", params.category);
    if (params?.district) qs.set("district",  params.district);
    if (params?.search)   qs.set("search",    params.search);
    const query = qs.toString() ? `?${qs}` : "";
    return request<Vendor[]>(`/vendors/${query}`);
  },

  getDetail: (id: number) =>
    request<Vendor>(`/vendors/${id}/`),

  availableOnDate: (date: string) =>
    request<Vendor[]>(`/vendors/available/?date=${date}`),
};

// ── Proposals ────────────────────────────────────────────────────────────────

export const proposalsApi = {
  list: (coupleId: string) =>
    request<PaginatedResponse<Proposal>>(`/proposals/?couple_id=${coupleId}`),

  getDetail: (id: number) =>
    request<Proposal>(`/proposals/${id}/`),

  create: (payload: { couple_id: string; package_ids: number[]; couple_notes?: string }) =>
    request<Proposal>(`/proposals/create/`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  accept: (id: number) =>
    request<Proposal>(`/proposals/${id}/accept/`, { method: "POST" }),

  reject: (id: number) =>
    request<Proposal>(`/proposals/${id}/reject/`, { method: "POST" }),

  updateStatus: (id: number, status: string, adminNotes?: string) =>
    request<Proposal>(`/proposals/${id}/status/`, {
      method: "PATCH",
      body: JSON.stringify({ status, admin_notes: adminNotes ?? "" }),
    }),
};

// ── Payments ─────────────────────────────────────────────────────────────────

export const paymentsApi = {
  list: (proposalId: number) =>
    request<PaginatedResponse<Payment>>(`/payments/?proposal_id=${proposalId}`),

  getDetail: (id: number) =>
    request<Payment>(`/payments/${id}/`),

  initiate: (payload: {
    proposal_id: number;
    payment_type: "advance" | "balance";
    method: "ezcash" | "bank" | "card";
    reference: string;
    notes?: string;
  }) =>
    request<Payment>(`/payments/initiate/`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  confirm: (id: number, gatewayRef: string) =>
    request<Payment>(`/payments/${id}/confirm/`, {
      method: "POST",
      body: JSON.stringify({ gateway_ref: gatewayRef }),
    }),
};

// ── Matching (legacy axios-based, keyed by coupleId) ─────────────────────────

export const matchingApi = {
  getPreferences: (coupleId: string) =>
    request<CouplePreference>(`/matchmaking/preferences/${coupleId}/`),

  updatePreferences: (coupleId: string, data: Partial<CouplePreference>) =>
    request<CouplePreference>(`/matchmaking/preferences/${coupleId}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  runMatching: (coupleId: string) =>
    request<{ couple_id: string; results: VendorScore[] }>(
      `/matchmaking/run/${coupleId}/`,
      { method: "POST" }
    ),

  getResults: (coupleId: string, category?: string) => {
    const qs = category ? `?category=${category}` : "";
    return request<PaginatedResponse<VendorScore>>(
      `/matchmaking/results/${coupleId}/${qs}`
    );
  },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

export function formatLKR(value: string | number): string {
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(n)) return "LKR 0";
  return "LKR " + n.toLocaleString("en-LK", { maximumFractionDigits: 0 });
}

export function daysUntil(dateStr: string | null): number {
  if (!dateStr) return 0;
  const d = new Date(dateStr).getTime() - Date.now();
  return Math.max(0, Math.ceil(d / 86_400_000));
}

export function hoursUntil(dateStr: string | null): number {
  if (!dateStr) return 0;
  const d = new Date(dateStr).getTime() - Date.now();
  return Math.max(0, Math.ceil(d / 3_600_000));
}

export function pencilPct(expiresAt: string | null, totalHours = 72): number {
  if (!expiresAt) return 0;
  const elapsed = totalHours - hoursUntil(expiresAt);
  return Math.min(100, Math.max(0, Math.round((elapsed / totalHours) * 100)));
}

export function formatDate(dateStr: string | null, opts?: Intl.DateTimeFormatOptions): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-LK", opts ?? {
    day: "numeric", month: "long", year: "numeric",
  });
}

// ── Fetch-based API (used by matchmaking preferences/constraints screens) ────
// Session-scoped (no coupleId param) — the backend derives the user from the
// JWT, unlike matchingApi above which is keyed by coupleId explicitly.

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

async function requestFetch(path: string, options: RequestInit = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  getProfile: () => requestFetch("/profile/"),
  updateProfile: (data: any) =>
    requestFetch("/profile/", { method: "PATCH", body: JSON.stringify(data) }),

  getConstraints: () => requestFetch("/constraints/"),
  saveConstraint: (data: any) =>
    requestFetch("/constraints/", { method: "POST", body: JSON.stringify(data) }),
  updateConstraint: (id: number, data: any) =>
    requestFetch(`/constraints/${id}/`, { method: "PATCH", body: JSON.stringify(data) }),

  getPreferences: () => requestFetch("/preferences/"),
  savePreference: (data: any) =>
    requestFetch("/preferences/", { method: "POST", body: JSON.stringify(data) }),
  updatePreference: (id: number, data: any) =>
    requestFetch(`/preferences/${id}/`, { method: "PATCH", body: JSON.stringify(data) }),

  getHoroscope: () => requestFetch("/horoscope/"),
  updateHoroscope: (data: { matching_enabled?: boolean; file?: File }) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    const form = new FormData();
    if (data.file) form.append("file", data.file);
    if (data.matching_enabled !== undefined) form.append("matching_enabled", String(data.matching_enabled));
    return fetch(`${API_BASE}/horoscope/`, {
      method: "PATCH",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form, // browser sets multipart Content-Type automatically; don't set it manually
    }).then((res) => {
      if (!res.ok) throw new Error(`API error ${res.status}`);
      return res.json();
    });
  },

  estimatePoolSize: (constraints: any[]) =>
    requestFetch("/constraints/estimate-pool/", { method: "POST", body: JSON.stringify({ constraints }) }),

  getTeaserCount: () => requestFetch("/matchmaking/teaser-count/"),

  logAction: (targetId: number, action: "viewed" | "saved" | "skipped" | "reported") =>
    requestFetch("/actions/", { method: "POST", body: JSON.stringify({ target_id: targetId, action }) }),

  getMatches: (minScore = 0) => requestFetch(`/matches/?min_score=${minScore}`),
  recomputeMatches: () => requestFetch("/matches/recompute/", { method: "POST" }),
};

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
  list: () => api.get<{ unread_count: number; notifications: Notification[] }>('/notifications/').then(data),
  markRead: (id: string) =>
    api.post(`/notifications/${id}/read/`).then(data),
  markAllRead: () => api.post('/notifications/read-all/').then(data),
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

