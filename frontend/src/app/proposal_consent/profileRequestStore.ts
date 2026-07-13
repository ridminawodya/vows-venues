"use client";

/**
 * Cross-account store for the "profile view request" flow between the two
 * Marriage Seeker accounts (marriageseeker@gmail.com <-> marriageseeker02@gmail.com).
 *
 * IMPORTANT: This is a frontend-only simulation built on localStorage because
 * no Django backend/auth files were included in this upload. ProfileRequestsPanel
 * pulls the real logged-in identity from /auth/me/ (or /profiles/me/) when that
 * endpoint is reachable, so on real devices each account sees its own name and
 * its own incoming/outgoing requests. The request records themselves still live
 * in localStorage, which is shared per-browser, not per-account — so today this
 * only behaves correctly across two different browsers/devices (or one normal
 * window + one incognito window), not two accounts open in the same browser
 * profile at once. For true cross-device sync, move ProfileViewRequest storage
 * server-side: a model + endpoints in your Django app, called here instead of
 * localStorage.
 */

export interface DemoAccount {
  email: string;
  password: string;
  fullName: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { email: "marriageseeker@gmail.com", password: "marriageseeker", fullName: "Marriage Seeker" },
  { email: "marriageseeker02@gmail.com", password: "marriageseeker02", fullName: "Marriage Seeker 02" },
];

/**
 * Real display names get cached here (keyed by email) the moment a real
 * logged-in user's name is known (e.g. from /auth/me/ or /profiles/me/),
 * so both sides of the request flow show the actual name the person set
 * in their profile instead of the generic placeholder above.
 */
const NAME_CACHE_KEY = "vv_identity_names";

function readNameCache(): Record<string, string> {
  if (!isBrowser()) return {};
  try {
    const raw = localStorage.getItem(NAME_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function cacheDisplayName(email: string, fullName: string) {
  if (!isBrowser() || !email || !fullName) return;
  const map = readNameCache();
  if (map[email] === fullName) return;
  map[email] = fullName;
  localStorage.setItem(NAME_CACHE_KEY, JSON.stringify(map));
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function getDisplayName(email: string): string {
  const cached = readNameCache()[email];
  if (cached) return cached;
  return getAccountByEmail(email).fullName;
}

export type RequestStatus = "pending" | "accepted" | "declined" | "paid";

export interface ProfileViewRequest {
  id: string;
  fromEmail: string;
  fromName: string;
  toEmail: string;
  toName: string;
  message: string;
  status: RequestStatus;
  createdAt: string;
}

const ACTIVE_ACCOUNT_KEY = "vv_demo_active_email";
const REQUESTS_KEY = "vv_profile_requests";
const EVENT_NAME = "vv_requests_updated";

function isBrowser() {
  return typeof window !== "undefined";
}

export function getActiveDemoEmail(): string {
  if (!isBrowser()) return DEMO_ACCOUNTS[0].email;
  return localStorage.getItem(ACTIVE_ACCOUNT_KEY) || DEMO_ACCOUNTS[0].email;
}

export function setActiveDemoEmail(email: string) {
  if (!isBrowser()) return;
  localStorage.setItem(ACTIVE_ACCOUNT_KEY, email);
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function getAccountByEmail(email: string): DemoAccount {
  return DEMO_ACCOUNTS.find((a) => a.email === email) || DEMO_ACCOUNTS[0];
}

export function getOtherAccounts(email: string): DemoAccount[] {
  return DEMO_ACCOUNTS.filter((a) => a.email !== email);
}

function readRequests(): ProfileViewRequest[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(REQUESTS_KEY);
    return raw ? (JSON.parse(raw) as ProfileViewRequest[]) : [];
  } catch {
    return [];
  }
}

function writeRequests(requests: ProfileViewRequest[]) {
  if (!isBrowser()) return;
  localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function getAllRequests(): ProfileViewRequest[] {
  return readRequests();
}

export function getIncomingRequests(email: string): ProfileViewRequest[] {
  return readRequests().filter((r) => r.toEmail === email);
}

export function getOutgoingRequests(email: string): ProfileViewRequest[] {
  return readRequests().filter((r) => r.fromEmail === email);
}

export function sendRequest(fromEmail: string, toEmail: string, message: string): ProfileViewRequest {
  const requests = readRequests();

  const existing = requests.find(
    (r) => r.fromEmail === fromEmail && r.toEmail === toEmail && r.status !== "declined"
  );
  if (existing) return existing;

  const newRequest: ProfileViewRequest = {
    id: `req_${Date.now()}`,
    fromEmail,
    fromName: getDisplayName(fromEmail),
    toEmail,
    toName: getDisplayName(toEmail),
    message,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  writeRequests([newRequest, ...requests]);
  return newRequest;
}

export function acceptRequest(id: string) {
  const requests = readRequests().map((r) => (r.id === id ? { ...r, status: "accepted" as RequestStatus } : r));
  writeRequests(requests);
}

export function declineRequest(id: string) {
  const requests = readRequests().map((r) => (r.id === id ? { ...r, status: "declined" as RequestStatus } : r));
  writeRequests(requests);
}

export function payForRequest(id: string) {
  const requests = readRequests().map((r) => (r.id === id ? { ...r, status: "paid" as RequestStatus } : r));
  writeRequests(requests);
}

export function subscribeToRequestChanges(callback: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handler = () => callback();
  window.addEventListener(EVENT_NAME, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(EVENT_NAME, handler);
    window.removeEventListener("storage", handler);
  };
}
