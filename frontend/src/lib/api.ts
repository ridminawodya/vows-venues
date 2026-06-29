/**
 * api.ts
 * ------
 * Thin fetch wrapper over the Django REST backend.
 * All functions throw ApiError on non-2xx responses.
 * Base URL reads from NEXT_PUBLIC_API_URL env var.
 */

import type {
  CoupleProfile, CoupleProfileUpdate,
  Vendor, VendorCategory,
  Proposal, Payment,
  CouplePreference, VendorScore,
  PaginatedResponse,
} from "./types";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// ── Error type ───────────────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor(public status: number, message: string, public body?: unknown) {
    super(message);
    this.name = "ApiError";
  }
}

// ── Core fetch helper ────────────────────────────────────────────────────────

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE}${path}`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options.headers },
    credentials: "include",
    ...options,
  });

  if (!res.ok) {
    let body: unknown;
    try { body = await res.json(); } catch { body = await res.text(); }
    throw new ApiError(res.status, `API ${res.status} at ${path}`, body);
  }

  // 204 No Content
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ── Accounts ─────────────────────────────────────────────────────────────────

export const accountsApi = {
  getProfile: (coupleId: string) =>
    request<CoupleProfile>(`/api/accounts/profile/${coupleId}/`),

  updateProfile: (coupleId: string, data: CoupleProfileUpdate) =>
    request<CoupleProfile>(`/api/accounts/profile/${coupleId}/update/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  listCouples: () =>
    request<PaginatedResponse<CoupleProfile>>(`/api/accounts/couples/`),
};

// ── Vendors ──────────────────────────────────────────────────────────────────

export const vendorsApi = {
  listCategories: () =>
    request<VendorCategory[]>(`/api/vendors/categories/`),

  list: (params?: { category?: string; district?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set("category", params.category);
    if (params?.district) qs.set("district",  params.district);
    if (params?.search)   qs.set("search",    params.search);
    const query = qs.toString() ? `?${qs}` : "";
    return request<Vendor[]>(`/api/vendors/${query}`);
  },

  getDetail: (id: number) =>
    request<Vendor>(`/api/vendors/${id}/`),

  availableOnDate: (date: string) =>
    request<Vendor[]>(`/api/vendors/available/?date=${date}`),
};

// ── Proposals ────────────────────────────────────────────────────────────────

export const proposalsApi = {
  list: (coupleId: string) =>
    request<PaginatedResponse<Proposal>>(`/api/proposals/?couple_id=${coupleId}`),

  getDetail: (id: number) =>
    request<Proposal>(`/api/proposals/${id}/`),

  create: (payload: { couple_id: string; package_ids: number[]; couple_notes?: string }) =>
    request<Proposal>(`/api/proposals/create/`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  accept: (id: number) =>
    request<Proposal>(`/api/proposals/${id}/accept/`, { method: "POST" }),

  reject: (id: number) =>
    request<Proposal>(`/api/proposals/${id}/reject/`, { method: "POST" }),

  updateStatus: (id: number, status: string, adminNotes?: string) =>
    request<Proposal>(`/api/proposals/${id}/status/`, {
      method: "PATCH",
      body: JSON.stringify({ status, admin_notes: adminNotes ?? "" }),
    }),
};

// ── Payments ─────────────────────────────────────────────────────────────────

export const paymentsApi = {
  list: (proposalId: number) =>
    request<PaginatedResponse<Payment>>(`/api/payments/?proposal_id=${proposalId}`),

  getDetail: (id: number) =>
    request<Payment>(`/api/payments/${id}/`),

  initiate: (payload: {
    proposal_id: number;
    payment_type: "advance" | "balance";
    method: "ezcash" | "bank" | "card";
    reference: string;
    notes?: string;
  }) =>
    request<Payment>(`/api/payments/initiate/`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  confirm: (id: number, gatewayRef: string) =>
    request<Payment>(`/api/payments/${id}/confirm/`, {
      method: "POST",
      body: JSON.stringify({ gateway_ref: gatewayRef }),
    }),
};

// ── Matching ─────────────────────────────────────────────────────────────────

export const matchingApi = {
  getPreferences: (coupleId: string) =>
    request<CouplePreference>(`/api/matching/preferences/${coupleId}/`),

  updatePreferences: (coupleId: string, data: Partial<CouplePreference>) =>
    request<CouplePreference>(`/api/matching/preferences/${coupleId}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  runMatching: (coupleId: string) =>
    request<{ couple_id: string; results: VendorScore[] }>(
      `/api/matching/run/${coupleId}/`,
      { method: "POST" }
    ),

  getResults: (coupleId: string, category?: string) => {
    const qs = category ? `?category=${category}` : "";
    return request<PaginatedResponse<VendorScore>>(
      `/api/matching/results/${coupleId}/${qs}`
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
