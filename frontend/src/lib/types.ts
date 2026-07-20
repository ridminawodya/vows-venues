// ─── Vows & Venues — Shared TypeScript Types ────────────────────────────────

// ══════════════════════════════════════════════════════════════════════════
// USER / PROFILE / MATCHING DOMAIN
// ══════════════════════════════════════════════════════════════════════════

export interface UserPhoto {
  id: number;
  image: string;
  is_primary: boolean;
  order: number;
  uploaded_at: string;
}

export interface UserProfile {
  id?: number;
  first_name: string;
  last_name: string;
  gender: string;
  date_of_birth: string | null;
  height: number | null;
  bio: string;
  district: string;
  province: string;
  religion: string;
  caste: string;
  denomination: string;
  education: string;
  profession: string;
  employer: string;
  income_range: string;
  migration_intent: string;
  personality_tags: string[];
  profile_visibility: string;
  age?: number | null;
  completion_percent?: number;
}

export interface FamilyDetails {
  id?: number;
  family_type: string;
  family_status: string;
  father_occupation: string;
  mother_occupation: string;
  siblings_count: number | null;
  family_values: string;
  about_family: string;
}

export interface ReligiousDetails {
  id?: number;
  nakshatra: string;
  rasi: string;
  lagnam: string;
  kuja_dosha: string;
  horoscope_chart_data: Record<string, unknown> | null;
  horoscope_matching_enabled: boolean;
}

export interface LifestyleDetails {
  id?: number;
  hobbies: string[];
  diet: string;
  smoking: string;
  drinking: string;
  exercise_freq: string;
  travel_freq: string;
  pets: boolean | null;
}

export interface PartnerPreferences {
  id?: number;
  min_age: number | null;
  max_age: number | null;
  min_height: number | null;
  max_height: number | null;
  preferred_religions: string[];
  preferred_castes: string[];
  preferred_districts: string[];
  preferred_education: string;
  preferred_income: string;
  preferred_diet: string[];
  migration_preference: string;
  religion_importance: number;
  caste_importance: number;
  education_importance: number;
  location_importance: number;
  age_importance: number;
  height_importance: number;
  lifestyle_importance: number;
  career_importance: number;
  family_importance: number;
}

export interface User {
  id: string;
  email: string;
  username: string;
  email_verified: boolean;
  is_admin_approved: boolean;
  is_banned: boolean;
  is_staff: boolean;
  created_at: string;
  profile: UserProfile | null;
  family_details: FamilyDetails | null;
  religious_details: ReligiousDetails | null;
  lifestyle_details: LifestyleDetails | null;
  partner_preferences: PartnerPreferences | null;
  photos: UserPhoto[];
}

export interface PublicUser {
  id: string;
  profile: UserProfile | null;
  religious_details: ReligiousDetails | null;
  lifestyle_details: LifestyleDetails | null;
  family_details: FamilyDetails | null;
  photos: UserPhoto[];
}

export interface SubScores {
  religion: number;
  caste: number;
  education: number;
  location: number;
  family_background: number;
  horoscope: number;
  lifestyle: number;
  career: number;
  age: number;
  height: number;
  personality: number;
  migration: number;
}

export interface MatchScore {
  id: number;
  candidate: PublicUser;
  overall_score: number;
  sub_scores: SubScores;
  reasons: string[];
  suggestions: string[];
  computed_at: string;
}

export interface Conversation {
  id: string;
  other_user: PublicUser;
  last_message: string | null;
  last_message_at: string | null;
  unread_count: number;
}

export interface Message {
  id: string;
  sender: string; // user id
  content: string;
  image: string | null;
  read_at: string | null;
  created_at: string;
}

export interface Notification {
  id: number;
  notification_type: string;
  title: string;
  body: string;
  is_read: boolean;
  related_user: string | null;
  created_at: string;
}

export interface SurveyWeight {
  id: number;
  factor: string;
  label: string;
  weight: number;
}

export interface ProfileCompletion {
  overall: number;
  sections: {
    personal: number;
    family: number;
    religion: number;
    lifestyle: number;
    preferences: number;
    photos: number;
  };
}

export interface AdminStats {
  total_users: number;
  pending_approval: number;
  banned: number;
  email_verified: number;
}

export interface AdminUser {
  id: string;
  email: string;
  username: string;
  email_verified: boolean;
  is_admin_approved: boolean;
  is_banned: boolean;
  created_at: string;
  profile: UserProfile | null;
}

// ─── Auth Tokens ─────────────────────────────────────────────────────────────
export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginResponse {
  user: User;
  access: string;
  refresh: string;
}

// ─── Search Params ───────────────────────────────────────────────────────────
export interface SearchParams {
  religion?: string;
  caste?: string;
  district?: string;
  education?: string;
  gender?: string;
  age_min?: string;
  age_max?: string;
  [key: string]: string | undefined;
}

// ══════════════════════════════════════════════════════════════════════════
// VENDOR / BOOKING / PAYMENTS DOMAIN
// ══════════════════════════════════════════════════════════════════════════

// ── Accounts (couples) ───────────────────────────────────────────────────────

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

// ── Matching (vendor side) ───────────────────────────────────────────────────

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