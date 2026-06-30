'use client'
import { useState } from 'react'
import Link from 'next/link'
import AuthLayout from '@/components/layout/AuthLayout'
import api from '@/lib/api'

export default function ForgotPasswordPage() {
  const [email, setEmail]     = useState('')
  const [sent, setSent]       = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault()
  setLoading(true)
  try {
    await api.post('/auth/forgot-password/', { email })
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
        <h1 className="font-display text-4xl text-maroon-800 font-light mb-1">Reset password</h1>
        <p className="text-maroon-400 font-body text-sm">
          Enter your email and we'll send a reset code
        </p>
      </div>

      {sent ? (
        <div className="fade-up text-center">
          <div className="w-20 h-20 rounded-full bg-green-50 border border-green-200 flex items-center justify-center mx-auto mb-5">
            <svg className="w-9 h-9 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="font-display text-2xl text-maroon-700 font-light mb-2">Email sent!</h2>
          <p className="text-maroon-400 font-body text-sm mb-6 leading-relaxed">
            We sent a password reset code to <strong className="text-maroon-700">{email}</strong>. Check your inbox.
          </p>
          <Link
            href={`/registration/reset-password?email=${encodeURIComponent(email)}`}
            className="inline-block h-11 px-8 bg-maroon-700 text-gold-300 font-body text-sm rounded-lg hover:bg-maroon-800 transition-all leading-[44px] mb-3"
          >
            Enter reset code →
          </Link>
          <div>
            <Link href="/login" className="text-maroon-700 font-body text-sm hover:underline">
              Back to sign in
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="fade-up-1">
            <label className="block text-xs font-body font-medium text-maroon-700 mb-1.5 tracking-wide uppercase">
              Email address
            </label>
            <input
              type="email"
              className="vv-input"
              placeholder="nimal@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div className="fade-up-2 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-maroon-700 hover:bg-maroon-800 text-gold-300 font-body font-medium tracking-wide rounded-lg transition-all disabled:opacity-60"
            >
              {loading ? 'Sending…' : 'Send reset link'}
            </button>
          </div>
          <p className="text-center text-sm font-body text-maroon-400 fade-up-3">
            <Link href="/login" className="text-maroon-700 font-medium hover:text-gold-600 transition-colors">
              ← Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  )
}