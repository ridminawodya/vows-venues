// ── Accounts ────────────────────────────────────────────────────────────────

export interface CoupleProfile {
  id: number;
  couple_id: string;
  groom_name: string;
  groom_email: string;
  bride_name: string;
  bride_email: string;
  wedding_date: string | null;       // "2026-02-14"
  guest_count: number;
  budget_min: string;                // Decimal as string from DRF
  budget_max: string;
  special_notes: string;
  district: string;
  verified: boolean;
  display_name: string;
  created_at: string;
  updated_at: string;
}

export interface CoupleProfileUpdate {
  bride_name?: string;
  bride_email?: string;
  wedding_date?: string;
  guest_count?: number;
  budget_min?: string;
  budget_max?: string;
  special_notes?: string;
  district?: string;
}

// ── Vendors ─────────────────────────────────────────────────────────────────

export interface VendorCategory {
  id: number;
  name: string;
  icon: string;
}

export interface VendorPackage {
  id: number;
  name: string;
  description: string;
  detail: string;
  price: string;                     // Decimal as string
  pax_count: number | null;
  duration_hrs: number | null;
  is_active: boolean;
}

export interface Vendor {
  id: number;
  category: VendorCategory;
  name: string;
  description: string;
  district: string;
  phone: string;
  email: string;
  rating: string;
  is_active: boolean;
  packages: VendorPackage[];
}

// ── Proposals ────────────────────────────────────────────────────────────────

export type ProposalStatus =
  | "pending"
  | "under_review"
  | "accepted"
  | "rejected"
  | "pencil_booked"
  | "confirmed"
  | "cancelled";

export type ProposalSource = "system" | "couple";

export interface ProposalItem {
  id: number;
  package: number;
  package_detail: VendorPackage;
  vendor_name: string;
  category_name: string;
  category_icon: string;
  price_snapshot: string;
}

export interface Proposal {
  id: number;
  couple: number;
  couple_id_code: string;
  source: ProposalSource;
  status: ProposalStatus;
  couple_notes: string;
  admin_notes: string;
  subtotal: string;
  service_fee: string;
  total: string;
  advance_amount: string;
  balance_amount: string;
  pencil_booked_at: string | null;
  pencil_expires_at: string | null;
  hours_remaining: number | null;
  is_expired: boolean;
  items: ProposalItem[];
  created_at: string;
  updated_at: string;
}

// ── Payments ─────────────────────────────────────────────────────────────────

export type PaymentType   = "advance" | "balance";
export type PaymentMethod = "ezcash" | "bank" | "card";
export type PaymentStatus = "pending" | "success" | "failed" | "refunded";

export interface Payment {
  id: number;
  proposal: number;
  payment_type: PaymentType;
  method: PaymentMethod;
  amount: string;
  status: PaymentStatus;
  reference: string;
  gateway_ref: string;
  paid_at: string | null;
  notes: string;
  created_at: string;
}

// ── Matching ─────────────────────────────────────────────────────────────────

export interface CouplePreference {
  id: number;
  couple: number;
  req_religion: string;
  req_caste: string;
  req_age_min: number | null;
  req_age_max: number | null;
  req_district: string;
  w_venue_capacity: number;
  w_photography: number;
  w_catering_style: number;
  w_music_type: number;
  w_decor_style: number;
  w_budget_strict: number;
  prefers_outdoor: boolean;
  prefers_traditional: boolean;
  prefers_vegetarian: boolean;
  prefers_live_music: boolean;
  updated_at: string;
}

export interface VendorScore {
  id: number;
  package: number;
  package_name: string;
  vendor_name: string;
  category_name: string;
  price: string;
  hard_pass: boolean;
  soft_score: number;
  final_score: number;
  score_breakdown: Record<string, { score: number; weight: number; weighted: number }>;
  computed_at: string;
}

// ── Pagination wrapper ────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
