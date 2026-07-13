'use client'
import { useState } from 'react'
import Link from 'next/link'
import AuthLayout from '@/components/layout/AuthLayout'
import api from '@/lib/api'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ForgotPasswordPage() {
  const [email, setEmail]         = useState('')
  const [emailError, setEmailError] = useState('')
  const [sent, setSent]           = useState(false)
  const [loading, setLoading]     = useState(false)

  const validateEmail = (value: string): boolean => {
    if (!value.trim()) { setEmailError('Email address is required'); return false }
    if (!EMAIL_REGEX.test(value.trim())) { setEmailError('Please enter a valid email address'); return false }
    setEmailError('')
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateEmail(email)) return
    setLoading(true)
    try {
      await api.post('/auth/forgot-password/', { email: email.trim() })
      setSent(true)
    } catch {
      setSent(true) // Always show success (don't reveal if email exists)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout quote='"A fresh start is just one step away."'>
      <div className="fade-up mb-8">
        <h1 className="font-display text-4xl text-[#F8F6F1] font-light mb-1">Reset password</h1>
        <p className="text-[#D4AF37] font-body text-sm">
          Enter your email and we'll send a reset code
        </p>
      </div>

      {sent ? (
        <div className="fade-up text-center">
          <div className="w-20 h-20 rounded-full bg-[#6B21A8]/20 border border-[#D4AF37]/30 flex items-center justify-center mx-auto mb-5">
            <svg className="w-9 h-9 text-[#D4AF37]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="font-display text-2xl text-[#D4AF37] font-light mb-2">Email sent!</h2>
          <p className="text-[#F8F6F1]/60 font-body text-sm mb-6 leading-relaxed">
            We sent a password reset code to <strong className="text-[#D4AF37]">{email}</strong>. Check your inbox.
          </p>
          <Link
            href={`/registration/reset-password?email=${encodeURIComponent(email)}`}
            className="inline-block h-11 px-8 bg-[#6B21A8] text-[#D4AF37] font-body text-sm rounded-lg hover:bg-[#8B3FB5] transition-all leading-[44px] mb-3"
          >
            Enter reset code →
          </Link>
          <div>
            <Link href="/login" className="text-[#D4AF37] font-body text-sm hover:underline">
              Back to sign in
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="fade-up-1">
            <label className="block text-xs font-body font-medium text-[#D4AF37] mb-1.5 tracking-wide uppercase">
              Email address
            </label>
            <input
              type="email"
              className="vv-input"
              placeholder="nimal@email.com"
              value={email}
              onChange={e => {
                setEmail(e.target.value)
                if (emailError) validateEmail(e.target.value)
              }}
              onBlur={e => validateEmail(e.target.value)}
              required
              autoFocus
              aria-invalid={!!emailError}
            />
            {emailError && (
              <div className="mt-1.5 text-xs text-[#fca5a5] flex items-center gap-1.5">
                ⚠️ {emailError}
              </div>
            )}
          </div>
          <div className="fade-up-2 pt-2">
            <button
              type="submit"
              disabled={loading || !email || !!emailError}
              className="w-full h-12 bg-[#6B21A8] hover:bg-[#8B3FB5] text-[#D4AF37] font-body font-medium tracking-wide rounded-lg transition-all disabled:opacity-60"
            >
              {loading ? 'Sending…' : 'Send reset link'}
            </button>
          </div>
          <p className="text-center text-sm font-body text-[#F8F6F1]/60 fade-up-3">
            <Link href="/login" className="text-[#D4AF37] font-medium hover:text-[#E8D5A8] transition-colors">
              ← Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  )
}