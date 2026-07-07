"use client";

/**
 * DEMO cross-account store for the "profile view request" flow between two
 * Marriage Seeker accounts (e.g. marriageseeker01 <-> marriageseeker02).
 *
 * IMPORTANT: This is a frontend-only simulation built on localStorage because
 * no Django backend/auth files were included in this upload. It lets you test
 * the full request -> accept -> pay -> unlock flow in one browser using the
 * account switcher, and will keep working across browser tabs of the same
 * browser. For real cross-device / cross-account behaviour (two different
 * people, two different devices) this logic needs to move server-side:
 * a ProfileViewRequest model + endpoints in your Django app, called here
 * instead of localStorage.
 */

export interface DemoAccount {
  email: string;
  password: string;
  fullName: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { email: "marriageseeker01@gmail.com", password: "marriageseeker01", fullName: "Oshi Perera" },
  { email: "marriageseeker02@gmail.com", password: "marriageseeker02", fullName: "Imesha Senanayake" },
];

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
  const from = getAccountByEmail(fromEmail);
  const to = getAccountByEmail(toEmail);
  const requests = readRequests();

  const existing = requests.find(
    (r) => r.fromEmail === fromEmail && r.toEmail === toEmail && r.status !== "declined"
  );
  if (existing) return existing;

  const newRequest: ProfileViewRequest = {
    id: `req_${Date.now()}`,
    fromEmail,
    fromName: from.fullName,
    toEmail,
    toName: to.fullName,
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
