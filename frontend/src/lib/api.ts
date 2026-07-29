import axios, { AxiosError } from "axios";
import type {
  CoupleProfile, CoupleProfileUpdate,
  Vendor, VendorCategory,
  Proposal, Payment,
  CouplePreference, VendorScore,
  PaginatedResponse,
  AdminStats,
  AdminUser,
  Conversation,
  FamilyDetails,
  LifestyleDetails,
  MatchScore,
  Message,
  PartnerPreferences,
  ProfileCompletion,
  PublicUser,
  ReligiousDetails,
  SearchParams,
  SurveyWeight,
  UserProfile,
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
  '/token/refresh/',
]

// Set true the first time this session actually attaches a token to a
// request. Distinct from checking the per-request Authorization header at
// error time: if an earlier 401 in the same burst already cleared
// access_token from localStorage, later requests in that burst would have
// gone out with no header and look "anonymous" even though this was a real,
// now-expired session — this flag remembers that a token was seen so the
// login redirect still fires for the rest of the burst.
let hadStoredTokenThisSession = false

// Access tokens are short-lived (60 min) — this silently exchanges the
// stored refresh_token for a new access token so a long-idle tab doesn't
// just die with 401s. Shared across concurrent 401s via `inflight` so a
// burst of requests failing at once triggers exactly one refresh call
// instead of one per request.
let inflightRefresh: Promise<string | null> | null = null

async function refreshAccessToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null
  const refreshToken = localStorage.getItem('refresh_token')
  if (!refreshToken) return null

  if (!inflightRefresh) {
    inflightRefresh = fetch(`${BASE}/auth/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: refreshToken }),
    })
      .then(async res => {
        if (!res.ok) return null
        const data = await res.json()
        if (data.access) localStorage.setItem('access_token', data.access)
        if (data.refresh) localStorage.setItem('refresh_token', data.refresh)
        return data.access ?? null
      })
      .catch(() => null)
      .finally(() => {
        inflightRefresh = null
      })
  }
  return inflightRefresh
}

function clearSessionAndRedirect(hadAuthHeader: boolean) {
  if (typeof window === 'undefined') return
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
  if ((hadAuthHeader || hadStoredTokenThisSession) && !window.location.pathname.startsWith('/registration/login')) {
    window.location.href = '/registration/login'
  }
}

// Attach token for protected routes
axiosClient.interceptors.request.use(config => {
  const isPublic = PUBLIC_ENDPOINTS.some(ep => config.url?.includes(ep))
  if (!isPublic) {
    const token = typeof window !== 'undefined'
      ? localStorage.getItem('access_token')
      : null
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
      hadStoredTokenThisSession = true
    }
  }
  return config
})

// Handle 401 unauthorized globally — try one silent refresh-and-retry
// before treating it as "your session expired".
// Transaction-mode Supabase pooler occasionally drops the connection
// mid-request (psycopg2.OperationalError), which surfaces to the client as
// a plain 500 with no useful body. That's transient infra flakiness, not a
// real server error, so one silent retry clears it instead of the vendor
// seeing a broken page.
const RETRYABLE_STATUSES = [500, 502, 503, 504]
// GET/PUT/PATCH resend the exact same request body and produce the same
// end state either way, so replaying them after a dropped connection is
// safe. POST (creates a new record) and DELETE are excluded — retrying
// those risks a duplicate create or masking a real "already gone" state.
const RETRYABLE_METHODS = ['get', 'put', 'patch']

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

axiosClient.interceptors.response.use(
  res => res,
  async err => {
    const original = err.config as (typeof err.config & { _retried?: boolean; _retriedServerError?: boolean }) | undefined
    const isPublic = PUBLIC_ENDPOINTS.some(ep => original?.url?.includes(ep))

    if (
      original &&
      !original._retriedServerError &&
      err.response?.status &&
      RETRYABLE_STATUSES.includes(err.response.status) &&
      RETRYABLE_METHODS.includes((original.method ?? 'get').toLowerCase())
    ) {
      original._retriedServerError = true
      await delay(600)
      return axiosClient(original)
    }

    if (
      err.response?.status === 401 &&
      typeof window !== 'undefined' &&
      original &&
      !original._retried &&
      !isPublic &&
      localStorage.getItem('refresh_token')
    ) {
      original._retried = true
      const newAccess = await refreshAccessToken()
      if (newAccess) {
        original.headers = { ...original.headers, Authorization: `Bearer ${newAccess}` }
        return axiosClient(original)
      }
    }

    if (err.response?.status === 401 && typeof window !== 'undefined') {
      // Only treat this as "your session expired" if a token was involved:
      // either THIS request carried one, or an earlier request this session
      // did (hadStoredTokenThisSession) — covers the case where an earlier
      // 401 in the same burst already cleared access_token, which would
      // otherwise make this request look anonymous and swallow the redirect.
      // A 401 with no token anywhere in the session just means an
      // anonymous/public page hit a protected endpoint — not something to
      // redirect for (that would infinite-loop: hard reload remounts the
      // app, which re-fires the same anonymous call).
      const hadAuthHeader = !!(original?.headers as Record<string, unknown> | undefined)?.Authorization
      clearSessionAndRedirect(hadAuthHeader)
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

async function requestFetch(path: string, options: RequestInit = {}, isRetry = false): Promise<any> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (res.status === 401 && !isRetry && typeof window !== "undefined" && localStorage.getItem("refresh_token")) {
    const newAccess = await refreshAccessToken();
    if (newAccess) return requestFetch(path, options, true);
    // Reaching here means a refresh_token existed but the refresh failed —
    // a real (not anonymous) session that's now invalid, so redirect.
    clearSessionAndRedirect(true);
  }

  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  if (res.status === 204) return null;
  return res.json();
}

// Builds a query string from a plain params object, skipping undefined values.
function toQueryString(params?: Record<string, unknown>): string {
  if (!params) return "";
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) qs.set(key, String(value));
  });
  const str = qs.toString();
  return str ? `?${str}` : "";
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

  // ── Generic verb methods ──────────────────────────────────────────────
  // Added so profileApi/matchApi/msgApi/notifApi/adminApi below actually
  // compile. `params` support added for matchApi.search's usage.
  // NOTE: the endpoints these are called against below (e.g.
  // /matches/suggestions/, /admin-panel/stats/) do not exist in the
  // Django backend yet — see the file-level note at the top.
  get: <T = any>(path: string, opts?: { params?: Record<string, unknown> }): Promise<T> =>
    requestFetch(`${path}${toQueryString(opts?.params)}`),

  post: <T = any>(path: string, body?: any, opts?: { headers?: Record<string, string> }): Promise<T> => {
    const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
    return requestFetch(path, {
      method: "POST",
      body: isFormData ? (body as any) : body !== undefined ? JSON.stringify(body) : undefined,
      headers: isFormData ? { "Content-Type": undefined as any, ...opts?.headers } : opts?.headers,
    });
  },

  patch: <T = any>(path: string, body?: any): Promise<T> =>
    requestFetch(path, { method: "PATCH", body: body !== undefined ? JSON.stringify(body) : undefined }),

  delete: <T = any>(path: string): Promise<T> =>
    requestFetch(path, { method: "DELETE" }),
};

export const profileApi = {
  getPersonal: () => api.get<UserProfile>('/auth/me/profile/'),
  patchPersonal: (d: Partial<UserProfile>) =>
    api.patch<UserProfile>('/auth/me/profile/', d),

  getFamily: () => api.get<FamilyDetails>('/auth/me/family/'),
  patchFamily: (d: Partial<FamilyDetails>) =>
    api.patch<FamilyDetails>('/auth/me/family/', d),

  getReligion: () => api.get<ReligiousDetails>('/auth/me/religion/'),
  patchReligion: (d: Partial<ReligiousDetails>) =>
    api.patch<ReligiousDetails>('/auth/me/religion/', d),

  getLifestyle: () => api.get<LifestyleDetails>('/auth/me/lifestyle/'),
  patchLifestyle: (d: Partial<LifestyleDetails>) =>
    api.patch<LifestyleDetails>('/auth/me/lifestyle/', d),

  getPreferences: () => api.get<PartnerPreferences>('/auth/me/preferences/'),
  patchPreferences: (d: Partial<PartnerPreferences>) =>
    api.patch<PartnerPreferences>('/auth/me/preferences/', d),

  getPhotos: () => api.get<{ id: number; image: string; is_primary: boolean; order: number; uploaded_at: string }[]>('/auth/me/photos/'),
  uploadPhoto: (formData: FormData) => api.post('/auth/me/photos/', formData),
  deletePhoto: (id: number) => api.delete(`/auth/me/photos/${id}/`),
  patchPhoto: (id: number, d: { is_primary?: boolean }) =>
    api.patch(`/auth/me/photos/${id}/`, d),

  getCompletion: () => api.get<ProfileCompletion>('/auth/me/completion/'),

  getPublic: (id: string) => api.get<PublicUser>(`/profiles/${id}/`),
};

// NOTE: this `matchApi` is a DIFFERENT export from the one in
// proposal_consent/marriage_seeker/lib/matchApi.ts — same name, two
// unrelated modules. That naming collision is worth resolving (rename
// one of them) before it causes an import mix-up.
export const matchApi = {
  suggestions: () => api.get<MatchScore[]>('/matches/suggestions/'),
  compatibility: (id: string) =>
    api.get<MatchScore>(`/matches/${id}/compatibility/`),
  like: (id: string) => api.post(`/matches/${id}/like/`),
  shortlist: (id: string) => api.post(`/matches/${id}/shortlist/`),
  removeShortlist: (id: string) => api.delete(`/matches/${id}/shortlist/`),
  shortlisted: () => api.get<PublicUser[]>('/matches/shortlisted/'),
  search: (params: SearchParams) =>
    api.get<PublicUser[]>('/search/', { params }),
};

// ─── MESSAGING ────────────────────────────────────────────────────────────────
export const msgApi = {
  list: () => api.get<Conversation[]>('/messages/'),
  start: (userId: string) =>
    api.post<{ conversation_id: string }>('/messages/', { user_id: userId }),
  messages: (convoId: string) =>
    api.get<Message[]>(`/messages/${convoId}/`),
  send: (convoId: string, content: string) =>
    api.post<Message>(`/messages/${convoId}/`, { content }),
};

// ─── NOTIFICATIONS ────────────────────────────────────────────────────────────
export interface AppNotification {
  id: string;
  notification_type: "like" | "message" | "match" | "system" | "approval" | "engagement";
  title: string;
  body: string;
  is_read: boolean;
  related_user_data?: { id: number; first_name: string; last_name: string; email: string } | null;
  created_at: string;
}

export const notifApi = {
  list: () => api.get<{ unread_count: number; notifications: AppNotification[] }>('/user-notifications/'),
  markRead: (id: string) =>
    api.post(`/user-notifications/${id}/read/`),
  markAllRead: () => api.post('/user-notifications/read-all/'),
};

// ─── ADMIN ────────────────────────────────────────────────────────────────────
export const adminApi = {
  stats: () => api.get<AdminStats>('/admin-panel/stats/'),
  users: (status?: string) =>
    api.get<AdminUser[]>('/admin-panel/users/', { params: { status } }),
  userAction: (id: string, action: 'approve' | 'reject' | 'ban' | 'unban') =>
    api.post(`/admin-panel/users/${id}/action/`, { action }),
  weights: () => api.get<SurveyWeight[]>('/admin-panel/weights/'),
  updateWeights: (weights: { factor: string; weight: number }[]) =>
    api.patch<SurveyWeight[]>('/admin-panel/weights/', weights),
};