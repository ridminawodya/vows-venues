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