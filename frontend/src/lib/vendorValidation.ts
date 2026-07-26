// Shared client-side validation helpers for the vendor registration & dashboard forms.

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const PHONE_RE = /^[0-9+\-\s()]{7,15}$/

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim())
}

export function isValidPhone(value: string): boolean {
  return PHONE_RE.test(value.trim())
}
