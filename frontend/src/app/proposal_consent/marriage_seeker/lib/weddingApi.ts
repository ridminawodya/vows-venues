"use client";

/**
 * API wrapper for the `wedding_services` Django app.
 * Uses the existing shared `apiInstance` (axios) from "@/lib/api" — the
 * same instance already used by useMatchInterface.tsx (apiInstance.get("/profiles/"))
 * so auth headers / base URL are configured in exactly one place.
 *
 * Expected apiInstance baseURL example: http://127.0.0.1:8000/api
 * All calls below are relative to that base, e.g. "/wedding-services/categories/".
 */

import apiInstance from "@/lib/api";

export interface CategoryPreferenceField {
  id: number;
  key: string;
  label: string;
  options: string[];
  order: number;
}

export interface ServiceCategory {
  id: number;
  key: string;
  label: string;
  icon: string;
  description: string;
  order: number;
  preference_fields: CategoryPreferenceField[];
}

export interface WeddingServiceRequestPayload {
  fullName: string;
  email: string;
  phone: string;
  weddingDate: string;
  location: string;
  guestCount: number;
  budget: number;
  weddingStyle: string;
  mealType: string;
  notes: string;
  services: string[]; // ServiceCategory.key values
}

export interface RequirementConflict {
  conflict: { wedding_date: boolean; budget: boolean };
  my_wedding_date: string;
  partner_wedding_date: string;
  my_budget: string;
  partner_budget: string;
}

export interface UnlockStatus {
  has_couple: boolean;
  is_unlocked: boolean;
  has_submitted_request: boolean;
  my_consent?: boolean;
  partner_consent?: boolean;
  partner_name?: string;
  message?: string;
  requirement_conflict?: RequirementConflict | null;
}

export interface ChatRequestItem {
  id: number;
  from_user: number;
  to_user: number;
  message: string;
  status: "pending" | "accepted" | "declined";
  created_at: string;
}

export interface FamilyMemberItem {
  id: number;
  name: string;
  email: string;
  relation: string;
  is_linked: boolean;
  created_at: string;
}

export interface FamilyDashboardData {
  linked: boolean;
  relation?: string;
  owner_name?: string;
  couple_status?: "pending" | "confirmed" | null;
  partner_name?: string | null;
  wedding_date?: string | null;
  wedding_services_unlocked?: boolean;
}

export interface BlockedProfileItem {
  id: number;
  blocked_user: number;
  blocked_user_name: string;
  reason: string;
  created_at: string;
}

/* ─────────────────────────── Service categories ─────────────────────────── */

export async function getServiceCategories(): Promise<ServiceCategory[]> {
  const res = await apiInstance.get("/wedding-services/categories/");
  return res.data?.results ?? res.data;
}

/* ─────────────────────────── Wedding requirement form ─────────────────────────── */

export async function submitWeddingServiceRequest(payload: WeddingServiceRequestPayload) {
  const res = await apiInstance.post("/wedding-services/requests/", {
    full_name: payload.fullName,
    email: payload.email,
    phone: payload.phone,
    wedding_date: payload.weddingDate,
    location: payload.location,
    guest_count: payload.guestCount,
    budget: payload.budget,
    wedding_style: payload.weddingStyle,
    meal_type: payload.mealType,
    notes: payload.notes,
    services: payload.services,
  });
  return res.data;
}

// Latest guest_count already given on the wedding requirement form — used
// to prefill the per-vendor "share your requirements" submission so the
// couple isn't asked to re-type a number they already gave once.
export async function getMyLatestGuestCount(): Promise<number | null> {
  const res = await apiInstance.get("/wedding-services/requests/");
  const list: { guest_count: number }[] = res.data?.results ?? res.data ?? [];
  return list.length > 0 ? list[0].guest_count : null;
}

/* ─────────────────────────── Unlock status / consent ─────────────────────────── */

export async function getUnlockStatus(): Promise<UnlockStatus> {
  const res = await apiInstance.get("/wedding-services/unlock-status/");
  return res.data;
}

export async function giveServiceConsent(): Promise<UnlockStatus> {
  const res = await apiInstance.post("/wedding-services/unlock-status/consent/");
  return res.data;
}

/* ─────────────────────────── Per-service preference matching ─────────────────────────── */

/**
 * Represents the user's selected preferences.
 * Because this is a Record<string, any>, it automatically accepts our dynamically
 * generated priority keys without needing strict schema updates. Widened beyond
 * plain strings so categories like Dowry Planning can store a list of asset
 * entries (see DowryAssetItem) instead of single-select choices.
 * Example payload:
 * { "district": "Kandy", "district_priority": "hard", "star_rating": "3 Star" }
 */
export type Choices = Record<string, any>;

// Dowry Planning stores a free-form list of assets (cash, vehicles, land, ...)
// each partner has, under choices.items — not a single-select field like
// other categories, so no vendor-package matching applies to it.
export interface DowryAssetItem {
  id: string;
  type: string;
  value: number;
  note?: string;
}

export interface ServicePreferenceEntry {
  you?: Choices;
  partner?: Choices;
}

export type ServicePreferenceMap = Record<string, ServicePreferenceEntry>;

export async function getServicePreferences(): Promise<ServicePreferenceMap> {
  const res = await apiInstance.get("/wedding-services/service-preferences/");
  return res.data;
}

export async function setServicePreference(
  categoryId: number | string,
  choices: Choices
): Promise<{ category_id: number; you: Choices; partner: Choices | null }> {
  const res = await apiInstance.put(`/wedding-services/service-preferences/${categoryId}/`, { choices });
  return res.data;
}

/* ─────────────────────────── Chat requests ─────────────────────────── */

export async function listChatRequests(): Promise<ChatRequestItem[]> {
  const res = await apiInstance.get("/wedding-services/chat-requests/");
  return res.data?.results ?? res.data;
}

export async function sendChatRequest(message: string): Promise<ChatRequestItem> {
  const res = await apiInstance.post("/wedding-services/chat-requests/", { message });
  return res.data;
}

export async function acceptChatRequest(id: number): Promise<ChatRequestItem> {
  const res = await apiInstance.post(`/wedding-services/chat-requests/${id}/accept/`);
  return res.data;
}

export async function declineChatRequest(id: number): Promise<ChatRequestItem> {
  const res = await apiInstance.post(`/wedding-services/chat-requests/${id}/decline/`);
  return res.data;
}

/* ─────────────────────────── Family members ─────────────────────────── */

export async function listFamilyMembers(): Promise<FamilyMemberItem[]> {
  const res = await apiInstance.get("/wedding-services/family-members/");
  return res.data?.results ?? res.data;
}

export async function addFamilyMember(data: { name: string; email: string; relation: string }) {
  const res = await apiInstance.post("/wedding-services/family-members/", data);
  return res.data;
}

export async function removeFamilyMember(id: number) {
  await apiInstance.delete(`/wedding-services/family-members/${id}/`);
}

export async function getFamilyDashboard(): Promise<FamilyDashboardData> {
  const res = await apiInstance.get("/wedding-services/family-dashboard/");
  return res.data;
}

/* ─────────────────────────── Blocked profiles ─────────────────────────── */

export async function listBlockedProfiles(): Promise<BlockedProfileItem[]> {
  const res = await apiInstance.get("/wedding-services/blocked-profiles/");
  return res.data?.results ?? res.data;
}

export async function blockProfile(blocked_user: number, reason = "") {
  const res = await apiInstance.post("/wedding-services/blocked-profiles/", { blocked_user, reason });
  return res.data;
}

export async function unblockProfile(id: number) {
  await apiInstance.delete(`/wedding-services/blocked-profiles/${id}/`);
}

/* ─────────────────────────── Availability dates ─────────────────────────── */

export interface AvailabilityDateItem {
  id: number;
  date: string; // ISO "YYYY-MM-DD"
  created_at: string;
}

export async function getAvailabilityDates(): Promise<AvailabilityDateItem[]> {
  const res = await apiInstance.get("/wedding-services/availability-dates/");
  return res.data?.results ?? res.data;
}

// Replaces the full set of availability dates with `dates` (ISO "YYYY-MM-DD" strings).
export async function saveAvailabilityDates(dates: string[]): Promise<AvailabilityDateItem[]> {
  const res = await apiInstance.put("/wedding-services/availability-dates/", { dates });
  return res.data;
}

// Removes a single date immediately (ISO "YYYY-MM-DD").
export async function deleteAvailabilityDate(date: string): Promise<void> {
  await apiInstance.delete(`/wedding-services/availability-dates/${date}/`);
}

/* ─────────────────────────── Wedding Event Calendar ─────────────────────── */

export type WeddingEventType =
  | "wedding" | "pre_shoot" | "engagement" | "registration"
  | "venue_booking" | "dress_fitting" | "vendor_meeting" | "custom";

export interface WeddingEvent {
  id: number;
  title: string;
  description: string;
  event_date: string; // "YYYY-MM-DD"
  event_type: WeddingEventType;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
}

export async function listWeddingEvents(): Promise<WeddingEvent[]> {
  const res = await apiInstance.get("/wedding-services/wedding-events/");
  return res.data?.results ?? res.data;
}

export async function createWeddingEvent(data: {
  title: string;
  event_date: string;
  event_type: WeddingEventType;
  description?: string;
  is_completed?: boolean;
}): Promise<WeddingEvent> {
  const res = await apiInstance.post("/wedding-services/wedding-events/", data);
  return res.data;
}

export async function updateWeddingEvent(id: number, data: Partial<WeddingEvent>): Promise<WeddingEvent> {
  const res = await apiInstance.patch(`/wedding-services/wedding-events/${id}/`, data);
  return res.data;
}

export async function deleteWeddingEvent(id: number): Promise<void> {
  await apiInstance.delete(`/wedding-services/wedding-events/${id}/`);
}

/* ─────────────────────────── Package Payment Transactions ───────────────── */

export interface PackagePaymentTransaction {
  id: number;
  package_id: number;
  package_name: string;
  category_name: string;
  amount: string;
  transaction_ref: string;
  card_last_four: string;
  card_type: "visa" | "mastercard" | "amex";
  card_holder_name: string;
  status: "pending" | "completed" | "failed" | "refunded";
  failure_reason: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface CreatePaymentPayload {
  package_id: number;
  package_name: string;
  category_name: string;
  amount: number;
  card_last_four: string;
  card_type: "visa" | "mastercard" | "amex";
  card_holder_name: string;
  status: "completed" | "failed";
  failure_reason?: string;
  notes?: string;
}

export async function createPackagePayment(data: CreatePaymentPayload): Promise<PackagePaymentTransaction> {
  const res = await apiInstance.post("/wedding-services/package-payments/", data);
  return res.data;
}

export async function listPackagePayments(): Promise<PackagePaymentTransaction[]> {
  const res = await apiInstance.get("/wedding-services/package-payments/");
  return res.data?.results ?? res.data;
}

/* ─────────────────────────── Digital Wedding Cards ──────────────────────── */

export interface DigitalWeddingCard {
  id: number;
  title: string;
  template: string;
  bride_name: string;
  groom_name: string;
  wedding_date: string | null;
  wedding_time: string;
  venue: string;
  venue_address: string;
  message: string;
  rsvp_email: string;
  rsvp_phone: string;
  primary_color: string;
  accent_color: string;
  card_data: Record<string, unknown>;
  share_token: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export async function listWeddingCards(): Promise<DigitalWeddingCard[]> {
  const res = await apiInstance.get("/wedding-services/wedding-cards/");
  return res.data?.results ?? res.data;
}

export async function createWeddingCard(data: Omit<DigitalWeddingCard, "id" | "share_token" | "created_at" | "updated_at">): Promise<DigitalWeddingCard> {
  const res = await apiInstance.post("/wedding-services/wedding-cards/", data);
  return res.data;
}

export async function updateWeddingCard(id: number, data: Partial<DigitalWeddingCard>): Promise<DigitalWeddingCard> {
  const res = await apiInstance.patch(`/wedding-services/wedding-cards/${id}/`, data);
  return res.data;
}

export async function deleteWeddingCard(id: number): Promise<void> {
  await apiInstance.delete(`/wedding-services/wedding-cards/${id}/`);
}

export async function getPublicWeddingCard(token: string): Promise<Partial<DigitalWeddingCard>> {
  const res = await apiInstance.get(`/wedding-services/wedding-cards/share/${token}/`);
  return res.data;
}

/* ─────────────────────────── Vendor packages (conflict-resolution search) ─────────────────────────── */

export interface VendorPackage {
  id: number;
  agent: number;
  name: string;
  category: string;
  category_details: string;
  price: string;
  image: string;
  description: string;
  inclusions: string;
  delivery_time: string;
  status: string;
}

// Shared with the marketplace vendor-browsing pages — same `/packages/`
// endpoint, no category filter server-side, so callers filter client-side.
// The endpoint is paginated (DRF PageNumberPagination), so a single request
// only returns one page — follow `next` until every package is collected,
// otherwise packages past page 1 silently never reach the client-side
// category/preference filters below.
export async function listAllVendorPackages(): Promise<VendorPackage[]> {
  const res = await apiInstance.get("/packages/");
  if (!res.data?.results) return res.data;

  let all: VendorPackage[] = res.data.results;
  let next: string | null = res.data.next;
  while (next) {
    const page = await apiInstance.get(next);
    all = all.concat(page.data.results ?? []);
    next = page.data.next;
  }
  return all;
}

// Real structured matching — filters ServicePackage.attributes on the
// backend (JSONField path lookup), not a client-side text search. `values`
// keys are CategoryPreferenceField.key (e.g. "district", "rating"), same
// keys ServicePreference.choices already uses. Same pagination-follow
// as listAllVendorPackages, since /packages/ is paginated either way.
export async function matchVendorPackages(
  categoryKey: string,
  values: Record<string, string>
): Promise<VendorPackage[]> {
  const params: Record<string, string> = { category: categoryKey };
  Object.entries(values).forEach(([key, value]) => {
    if (value) params[key] = value;
  });

  const res = await apiInstance.get("/packages/", { params });
  if (!res.data?.results) return res.data;

  let all: VendorPackage[] = res.data.results;
  let next: string | null = res.data.next;
  while (next) {
    const page = await apiInstance.get(next);
    all = all.concat(page.data.results ?? []);
    next = page.data.next;
  }
  return all;
}

/* ─────────────────────────── Package suggestion (wedding-only seekers) ─────────────────────────── */

export interface SuggestedPackage {
  key: "essential" | "signature" | "grand";
  name: string;
  tagline: string;
  priceRange: string;
  highlights: string[];
}

/**
 * Client-side heuristic that recommends a package the moment a "wedding
 * planning only" seeker submits their requirement form — no partner
 * consent needed, since there's no matchmaking couple in this flow.
 */
export function suggestWeddingPackage(input: {
  budget: number;
  guestCount: number;
  servicesCount: number;
}): SuggestedPackage {
  const { budget, guestCount, servicesCount } = input;

  let score = 0;
  if (budget >= 2_000_000) score += 3;
  else if (budget >= 750_000) score += 2;
  else score += 1;

  if (guestCount >= 300) score += 2;
  else if (guestCount >= 100) score += 1;

  if (servicesCount >= 6) score += 2;
  else if (servicesCount >= 3) score += 1;

  if (score >= 6) {
    return {
      key: "grand",
      name: "Grand Celebration Package",
      tagline: "A full-scale, all-inclusive wedding experience with premium vendors at every step.",
      priceRange: "LKR 2,000,000+",
      highlights: ["Premium venue & decor", "Full-service catering", "Dedicated wedding planner", "Photography + videography team"],
    };
  }
  if (score >= 3) {
    return {
      key: "signature",
      name: "Signature Wedding Package",
      tagline: "A well-rounded package balancing quality vendors with sensible budgeting.",
      priceRange: "LKR 750,000 – 2,000,000",
      highlights: ["Curated venue shortlist", "Catering with menu tasting", "Photography coverage", "Coordination on the day"],
    };
  }
  return {
    key: "essential",
    name: "Essential Celebration Package",
    tagline: "Everything you need for a beautiful, intimate celebration without the extras.",
    priceRange: "Up to LKR 750,000",
    highlights: ["Budget-friendly venues", "Essential catering", "Basic photography", "Simple decor setup"],
  };
}

/* ─────────────────────────── Testimonials ─────────────────────────── */

export interface Testimonial {
  id: number;
  rating: number;
  review_text: string;
  status: "pending" | "approved" | "rejected";
  couple_names: string | null;
  created_at: string;
}

export async function listMyTestimonials(): Promise<Testimonial[]> {
  const res = await apiInstance.get("/wedding-services/testimonials/");
  return res.data?.results ?? res.data;
}

export async function submitTestimonial(rating: number, reviewText: string): Promise<Testimonial> {
  const res = await apiInstance.post("/wedding-services/testimonials/", {
    rating,
    review_text: reviewText,
  });
  return res.data;
}