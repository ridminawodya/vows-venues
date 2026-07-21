"use client";

/**
 * API wrapper for the `account_settings` Django app — backs the Settings
 * page. Same shared `apiInstance` (axios) as weddingApi.ts, so auth headers
 * / base URL are configured in exactly one place.
 *
 * Expected apiInstance baseURL example: http://127.0.0.1:8000/api
 * All calls below are relative to that base, e.g. "/settings/account/contact/".
 */

import apiInstance from "@/lib/api";

/* ─────────────────────────── Account management ─────────────────────────── */

export interface ContactInfo {
  email: string;
  phone: string;
}

export async function getContactInfo(): Promise<ContactInfo> {
  const res = await apiInstance.get("/settings/account/contact/");
  return res.data;
}

export async function updateContactInfo(data: { email?: string; phone?: string; current_password?: string }): Promise<ContactInfo> {
  const res = await apiInstance.patch("/settings/account/contact/", data);
  return res.data;
}

export async function deactivateAccount(password: string): Promise<{ detail: string }> {
  const res = await apiInstance.post("/settings/account/deactivate/", { password });
  return res.data;
}

export async function deleteAccount(password: string): Promise<{ detail: string }> {
  const res = await apiInstance.post("/settings/account/delete/", { password });
  return res.data;
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<{ detail: string }> {
  const res = await apiInstance.post("/settings/account/change-password/", {
    current_password: currentPassword,
    new_password: newPassword,
  });
  return res.data;
}

/* ─────────────────────────── Match preferences (Filter Settings) ─────────────────────────── */

export interface MatchFilterPreference {
  min_age: number;
  max_age: number;
  preferred_district: string;
  preferred_religion: string;
  updated_at: string;
}

export async function getMatchFilterPreference(): Promise<MatchFilterPreference> {
  const res = await apiInstance.get("/settings/match-preferences/");
  return res.data;
}

export async function updateMatchFilterPreference(
  data: Partial<Pick<MatchFilterPreference, "min_age" | "max_age" | "preferred_district" | "preferred_religion">>
): Promise<MatchFilterPreference> {
  const res = await apiInstance.patch("/settings/match-preferences/", data);
  return res.data;
}

/* ─────────────────────────── App preferences (theme / language) ─────────────────────────── */

export interface AccountPreference {
  language: "en" | "si" | "ta";
  theme: "light" | "dark";
  email_notifications: boolean;
  push_notifications: boolean;
  profile_visibility: "public" | "matches_only" | "hidden";
  updated_at: string;
}

export async function getAccountPreference(): Promise<AccountPreference> {
  const res = await apiInstance.get("/settings/preferences/");
  return res.data;
}

export async function updateAccountPreference(
  data: Partial<
    Pick<AccountPreference, "language" | "theme" | "email_notifications" | "push_notifications" | "profile_visibility">
  >
): Promise<AccountPreference> {
  const res = await apiInstance.patch("/settings/preferences/", data);
  return res.data;
}

/* ─────────────────────────── Subscriptions & billing ─────────────────────────── */

export interface Membership {
  plan: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
  is_paid: boolean;
}

export async function getMembership(): Promise<Membership> {
  const res = await apiInstance.get("/settings/membership/");
  return res.data;
}

export interface BillingHistoryItem {
  id: number;
  purpose: string;
  amount_lkr: string;
  status: string;
  created_at: string;
}

export async function getBillingHistory(): Promise<BillingHistoryItem[]> {
  const res = await apiInstance.get("/settings/billing-history/");
  return res.data?.results ?? res.data;
}

export interface SavedPaymentMethod {
  id: number;
  brand: "visa" | "mastercard" | "amex" | "other";
  last4: string;
  exp_month: number;
  exp_year: number;
  cardholder_name: string;
  is_default: boolean;
  created_at: string;
}

export async function listPaymentMethods(): Promise<SavedPaymentMethod[]> {
  const res = await apiInstance.get("/settings/payment-methods/");
  return res.data?.results ?? res.data;
}

export async function addPaymentMethod(data: {
  brand: SavedPaymentMethod["brand"];
  last4: string;
  exp_month: number;
  exp_year: number;
  cardholder_name?: string;
  is_default?: boolean;
}): Promise<SavedPaymentMethod> {
  const res = await apiInstance.post("/settings/payment-methods/", data);
  return res.data;
}

export async function removePaymentMethod(id: number) {
  await apiInstance.delete(`/settings/payment-methods/${id}/`);
}

/* ─────────────────────────── Help, support & legal ─────────────────────────── */

export interface FAQItem {
  id: number;
  question: string;
  answer: string;
  order: number;
}

export async function listFaqs(): Promise<FAQItem[]> {
  const res = await apiInstance.get("/settings/faqs/");
  return res.data?.results ?? res.data;
}

export interface SupportTicket {
  id: number;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "resolved";
  created_at: string;
}

export async function listSupportTickets(): Promise<SupportTicket[]> {
  const res = await apiInstance.get("/settings/support-tickets/");
  return res.data?.results ?? res.data;
}

export async function submitSupportTicket(data: { subject: string; message: string }): Promise<SupportTicket> {
  const res = await apiInstance.post("/settings/support-tickets/", data);
  return res.data;
}

export interface LegalDocument {
  doc_type: "terms" | "privacy";
  title: string;
  content: string;
  updated_at: string;
}

export async function listLegalDocuments(): Promise<LegalDocument[]> {
  const res = await apiInstance.get("/settings/legal/");
  return res.data?.results ?? res.data;
}
