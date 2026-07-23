'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import AuthLayout from '@/components/layout/AuthLayout'
import api from '@/lib/api'

export default function ForgotPasswordPage() {
  const router = useRouter()
  const [email, setEmail]     = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email.trim()) { setError('Please enter your email address'); return }

    setLoading(true)
    try {
      await api.post('/auth/forgot-password/', { email: email.trim() })
      // Always show success, whether or not the account exists — never
      // reveal to the caller which emails are registered.
      setSuccess(true)
      setTimeout(() => router.push(`/registration/reset-password?email=${encodeURIComponent(email.trim())}`), 1200)
    } catch {
      // Even network/validation issues shouldn't leak account existence —
      // show a generic retry message instead.
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout step={1} quote="Every password can be reset. Every story can continue.">
      <div className="anim-fade-up mb-6 text-center">
        <div className="w-20 h-20 mx-auto mb-5 rounded-full flex items-center justify-center relative anim-float"
          style={{background:'linear-gradient(135deg,rgba(198,161,91,0.15),rgba(198,161,91,0.05))',border:'1px solid rgba(198,161,91,0.3)',boxShadow:'0 0 40px rgba(198,161,91,0.15)'}}>
          <svg className="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2} style={{color:'rgba(198,161,91,0.8)'}}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
          </svg>
          <div className="absolute inset-0 rounded-full" style={{border:'1px solid rgba(198,161,91,0.2)',animation:'pulse-gold 2s ease-out infinite'}} />
        </div>

        <div className="text-xs tracking-[0.2em] uppercase mb-2" style={{color:'rgba(198,161,91,0.5)'}}>Forgot password</div>
        <h1 className="display-title text-4xl cream-text mb-3">Reset your <span className="gold-text italic">password</span></h1>
        <p className="text-sm" style={{color:'rgba(46,43,43,0.45)',fontWeight:300}}>
          Enter your account email and we'll send you a 6-digit reset code.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="mb-5 anim-fade-up-1">
          <label className="field-label">Email address</label>
          <input
            type="email"
            className="vv-input"
            placeholder="you@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            autoFocus
            required
          />
        </div>

        {success && (
          <div className="mb-4 px-4 py-3 rounded-xl text-sm text-center anim-scale-in"
            style={{background:'rgba(34,197,94,0.1)',border:'1px solid rgba(34,197,94,0.3)',color:'#86efac'}}>
            ✓ If that email has an account, a reset code is on its way…
          </div>
        )}
        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl text-sm text-center anim-scale-in"
            style={{background:'rgba(220,38,38,0.1)',border:'1px solid rgba(220,38,38,0.3)',color:'#fca5a5'}}>
            {error}
          </div>
        )}

        <div className="space-y-3 anim-fade-up-2">
          <button type="submit" disabled={loading || success} className="btn-gold">
            {loading ? 'Sending…' : success ? 'Code sent →' : 'Send reset code →'}
          </button>
        </div>

        <p className="text-center text-xs mt-4" style={{color:'rgba(198,161,91,0.3)'}}>
          Remembered your password?{' '}
          <a href="/registration/login" className="hover:underline" style={{color:'rgba(198,161,91,0.6)'}}>Sign in</a>
        </p>
      </form>
    </AuthLayout>
  )
}
