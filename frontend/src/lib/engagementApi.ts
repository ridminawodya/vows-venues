"use client";

/**
 * API wrapper for the `engagements` Django app — a couple browses vendor
 * packages for an unlocked wedding-services category (see `/packages/` in
 * weddingApi.ts), requests one with customization notes, the vendor sends
 * back a final offer, and the couple either pencil-books it (72h exclusive
 * hold) or pays straight away. Payments/checklist/milestone progress
 * follow from there. Shared between the marriage-seeker side
 * (proposal_consent/marriage_seeker/engagements) and the vendor dashboard
 * side (marketplace/vendor-dashboard/engagements) since the same
 * `/engagements/` endpoints serve both roles.
 */

import apiInstance from "@/lib/api";

export interface EngagementCategory {
  id: number;
  key: string;
  label: string;
  icon: string;
}

export interface EngagementVendor {
  id: number;
  name: string;
  category: string;
  contact: string;
  description: string;
  verified: boolean;
  user_id: number | null;
}

export interface EngagementPackage {
  id: number;
  name: string;
  price: string;
  description: string;
  inclusions: string;
  delivery_time: string;
  image: string;
}

export interface Milestone {
  id: number;
  title: string;
  order: number;
  due_offset_days: number;
  due_date: string | null;
  status: "pending" | "done";
  completed_at: string | null;
}

export interface EngagementCouple {
  id: number;
  partner_one_name: string;
  partner_two_name: string;
  wedding_date: string | null;
}

export interface ChecklistItem {
  id: number;
  title: string;
  kind: "task" | "payment_advance" | "payment_balance";
  responsible: "couple" | "vendor";
  added_by: "couple" | "vendor" | "system";
  is_done: boolean;
  done_at: string | null;
  comment: string;
  created_at: string;
  // Only set on the system-generated "share your requirements" item — see
  // submitChecklistDetails.
  requires_details: boolean;
  guest_count: number | null;
  details_notes: string;
}

export type EngagementStatus =
  | "requested"
  | "offered"
  | "held"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "expired";

export interface ChecklistRequest {
  id: number;
  message: string;
  status: "pending" | "actioned" | "dismissed";
  resulting_item_id: number | null;
  created_at: string;
}

export interface EngagementReview {
  id: number;
  rating: number;
  comment: string;
  customer_name: string;
  created_at: string;
}

export interface Engagement {
  id: number;
  category: EngagementCategory;
  agent: EngagementVendor;
  package: EngagementPackage | null;
  couple: EngagementCouple;
  status: EngagementStatus;
  customization_notes: string;
  offer_notes: string;
  hold_expires_at: string | null;
  total_amount: string;
  advance_amount: string;
  balance_amount: string;
  advance_paid: boolean;
  balance_paid: boolean;
  timeline_days: number;
  start_date: string | null;
  due_date: string | null;
  created_at: string;
  milestones: Milestone[];
  checklist_items: ChecklistItem[];
  requests: ChecklistRequest[];
  review: EngagementReview | null;
  viewer_role: "couple" | "vendor" | "staff";
}

export async function getHeldPackageIds(categoryId: number | string): Promise<number[]> {
  const res = await apiInstance.get("/engagements/held-packages/", { params: { category_id: categoryId } });
  return res.data?.held_package_ids ?? [];
}

export async function requestPackage(
  categoryId: number | string,
  packageId: number | string,
  customizationNotes = ""
): Promise<Engagement> {
  const res = await apiInstance.post("/engagements/request-package/", {
    category_id: categoryId,
    package_id: packageId,
    customization_notes: customizationNotes,
  });
  return res.data;
}

export async function sendOffer(
  id: number | string,
  finalPrice: string | number,
  timelineDays?: number,
  offerNotes = ""
): Promise<Engagement> {
  const res = await apiInstance.post(`/engagements/${id}/send-offer/`, {
    final_price: finalPrice,
    ...(timelineDays ? { timeline_days: timelineDays } : {}),
    offer_notes: offerNotes,
  });
  return res.data;
}

export async function pencilBook(id: number | string): Promise<Engagement> {
  const res = await apiInstance.post(`/engagements/${id}/pencil-book/`);
  return res.data;
}

export async function cancelRequest(id: number | string): Promise<void> {
  await apiInstance.post(`/engagements/${id}/cancel/`);
}

export async function listEngagements(): Promise<Engagement[]> {
  const res = await apiInstance.get("/engagements/");
  return res.data?.results ?? res.data;
}

export async function getEngagement(id: number | string): Promise<Engagement> {
  const res = await apiInstance.get(`/engagements/${id}/`);
  return res.data;
}

export async function payAdvance(id: number | string, transactionId = ""): Promise<Engagement> {
  const res = await apiInstance.post(`/engagements/${id}/pay-advance/`, { transaction_id: transactionId });
  return res.data;
}

export async function payBalance(id: number | string, transactionId = ""): Promise<Engagement> {
  const res = await apiInstance.post(`/engagements/${id}/pay-balance/`, { transaction_id: transactionId });
  return res.data;
}

export async function completeMilestone(
  engagementId: number | string,
  milestoneId: number | string
): Promise<Engagement> {
  const res = await apiInstance.post(`/engagements/${engagementId}/milestones/${milestoneId}/complete/`);
  return res.data;
}

export async function addChecklistItem(
  engagementId: number | string,
  title: string,
  responsible: "couple" | "vendor"
): Promise<Engagement> {
  const res = await apiInstance.post(`/engagements/${engagementId}/checklist/`, { title, responsible });
  return res.data;
}

export async function toggleChecklistItem(
  engagementId: number | string,
  itemId: number | string
): Promise<Engagement> {
  const res = await apiInstance.post(`/engagements/${engagementId}/checklist/${itemId}/toggle/`);
  return res.data;
}

// For the system-generated "share your requirements" item — replaces a
// plain toggle with an actual submission (guest count + any other notes for
// the vendor), which is what marks the item done.
export async function submitChecklistDetails(
  engagementId: number | string,
  itemId: number | string,
  guestCount: number,
  notes: string
): Promise<Engagement> {
  const res = await apiInstance.post(`/engagements/${engagementId}/checklist/${itemId}/submit-details/`, {
    guest_count: guestCount,
    notes,
  });
  return res.data;
}

export async function deleteChecklistItem(
  engagementId: number | string,
  itemId: number | string
): Promise<Engagement> {
  const res = await apiInstance.delete(`/engagements/${engagementId}/checklist/${itemId}/`);
  return res.data;
}

export async function setChecklistComment(
  engagementId: number | string,
  itemId: number | string,
  comment: string
): Promise<Engagement> {
  const res = await apiInstance.post(`/engagements/${engagementId}/checklist/${itemId}/comment/`, { comment });
  return res.data;
}

// Not a chat (there isn't one) and not a checklist item (only the vendor
// authors those) — a one-way note from the couple that lands in the
// vendor's dashboard for them to turn into a checklist task, or dismiss.
export async function sendRequest(engagementId: number | string, message: string): Promise<Engagement> {
  const res = await apiInstance.post(`/engagements/${engagementId}/requests/`, { message });
  return res.data;
}

export async function addRequestToChecklist(
  engagementId: number | string,
  requestId: number | string
): Promise<Engagement> {
  const res = await apiInstance.post(`/engagements/${engagementId}/requests/${requestId}/add-to-checklist/`);
  return res.data;
}

export async function dismissRequest(
  engagementId: number | string,
  requestId: number | string
): Promise<Engagement> {
  const res = await apiInstance.post(`/engagements/${engagementId}/requests/${requestId}/dismiss/`);
  return res.data;
}

export async function submitReview(
  engagementId: number | string,
  rating: number,
  comment: string
): Promise<Engagement> {
  const res = await apiInstance.post(`/engagements/${engagementId}/review/`, { rating, comment });
  return res.data;
}
