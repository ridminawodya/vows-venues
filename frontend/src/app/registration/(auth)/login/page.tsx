'use client'
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useGoogleLogin } from '@react-oauth/google'
import AuthLayout from '@/components/layout/AuthLayout'
import api from '@/lib/api'
import { useAuthStore } from '@/lib/auth'
import { listPendingCoupleProposals } from '@/app/proposal_consent/marriage_seeker/lib/matchApi'

// Ensure these keys match your exact backend role strings (case-sensitive)
const dashboardMap: Record<string, string> = {
  admin: '/bookings_admin/dashboard',
  subadmin: '/subadmin/kyc-queue',
  seeker: '/proposal_consent/marriage_seeker',
  couple: '/proposal_consent/marriage_seeker',
  agent: '/marketplace/vendor-dashboard',
  family: '/proposal_consent/family_member',
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// A seeker with a partner invite waiting for them lands directly on
// Wedding Services (where PartnerCard's Accept/Decline lives) instead of
// the generic dashboard root, so they don't have to go hunting the
// sidebar for it right after signing in.
async function resolveTargetRoute(role: string, fallback: string): Promise<string> {
  if (role !== 'seeker') return fallback
  try {
    const pending = await listPendingCoupleProposals()
    if (pending.length > 0) return '/proposal_consent/marriage_seeker/wedding-services'
  } catch {
    // If the check itself fails, don't block login over it.
  }
  return fallback
}

function LoginContent() {
  const router = useRouter()
  const params = useSearchParams()
  const nextParam = params.get('next')
  const setAuth = useAuthStore((s) => s.setAuth)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [remember, setRemember] = useState(false)
  const [loading, setLoading] = useState(false)
  const [gLoading, setGLoading] = useState(false)
  const [error, setError] = useState('')

  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({})

  // Pre-fills from the vendor KYC-upload handoff (registration -> KYC
  // upload -> here) so the vendor doesn't have to retype what they just
  // entered — but they still have to submit the form themselves, since
  // no tokens are carried forward from registration anymore. The stashed
  // password is read once and deleted immediately; it never touches a URL.
  useEffect(() => {
    const emailParam = params.get('email')
    if (emailParam) setEmail(emailParam)
    const stashedPassword = sessionStorage.getItem('vv_pending_login_password')
    if (stashedPassword) {
      setPassword(stashedPassword)
      sessionStorage.removeItem('vv_pending_login_password')
    }
    sessionStorage.removeItem('vv_pending_login_email')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const validateEmail = (value: string) => {
    if (!value.trim()) return 'Email is required'
    return EMAIL_RE.test(value) ? '' : 'Enter a valid email address'
  }

  const validatePassword = (value: string) => {
    return value.length === 0 ? 'Password is required' : ''
  }

  const handleEmailChange = (value: string) => {
    setEmail(value)
    if (touched.email) setFieldErrors(prev => ({ ...prev, email: validateEmail(value) }))
  }

  const handlePasswordChange = (value: string) => {
    setPassword(value)
    if (touched.password) setFieldErrors(prev => ({ ...prev, password: validatePassword(value) }))
  }

  const handleBlur = (field: 'email' | 'password') => {
    setTouched(prev => ({ ...prev, [field]: true }))
    setFieldErrors(prev => ({
      ...prev,
      [field]: field === 'email' ? validateEmail(email) : validatePassword(password),
    }))
  }

  // Email + password login
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const emailErr = validateEmail(email)
    const passwordErr = validatePassword(password)
    setFieldErrors({ email: emailErr, password: passwordErr })
    setTouched({ email: true, password: true })

    if (emailErr || passwordErr) {
      setError('Please fix the highlighted fields before continuing.')
      return
    }

    setLoading(true)
    try {
      const res = await api.post('auth/login/', { email, password })
      console.log('LOGIN ROLE:', res.data.role)

      // Save tokens and user session inside Zustand Auth Store
      setAuth(res.data.user, res.data.access, res.data.refresh)
      localStorage.setItem('user_role', res.data.role)

      // If we arrived here from the vendor KYC-upload handoff, honor that
      // explicit `next` (the vendor dashboard) instead of the role default —
      // KycGate there will show the pending-review screen until approved.
      const targetRoute = nextParam || await resolveTargetRoute(res.data.role, dashboardMap[res.data.role] || '/dashboard')
      console.log('TARGET ROUTE:', targetRoute)
      router.push(targetRoute)
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Incorrect email or password.')
    } finally {
      setLoading(false)
    }
  }

  // Google login
  const handleGoogle = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setGLoading(true)
      setError('')
      try {
        const userInfo = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        }).then(r => r.json())

        const res = await api.post('auth/google/', { userinfo: userInfo })

        // Save tokens and user session inside Zustand Auth Store
        setAuth(res.data.user, res.data.access, res.data.refresh)
        localStorage.setItem('user_role', res.data.role)

        if (!res.data.profile_complete) {
          router.push('/registration/complete-profile')
          return
        }

        // Same nextParam override as the email/password path above — honors
        // a pending KYC-upload handoff instead of the role default.
        const targetRoute = nextParam || await resolveTargetRoute(res.data.role, dashboardMap[res.data.role] || '/dashboard')
        router.push(targetRoute)
      } catch {
        setError('Google sign-in failed. Please try again.')
      } finally {
        setGLoading(false)
      }
    },
    onError: () => setError('Google sign-in was cancelled or failed.'),
  })

  const errStyle: React.CSSProperties = { color: '#fca5a5', fontSize: '11px', marginTop: '4px' }

  return (
    <AuthLayout quote="Thousands of Sri Lankan families trust us to find their perfect match.">
      <div className="anim-fade-up" style={{ marginBottom: '28px' }}>
        <div style={{ fontSize: '12px', letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(101,29,50,0.7)', marginBottom: '8px' }}>
          Welcome back
        </div>
        <h1 className="display-title cream-text" style={{ fontSize: '40px', marginBottom: '6px' }}>
          Sign <span className="gold-text italic">in</span>
        </h1>
        <p style={{ fontSize: '13px', color: 'rgba(92,85,77,0.68)', fontWeight: 300 }}>
          Access your Vows &amp; Venues account
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="anim-fade-up-1" style={{ marginBottom: '16px' }}>
          <label className="field-label">Email address</label>
          <input
            type="email"
            className="vv-input"
            style={fieldErrors.email ? { borderColor: '#dc2626' } : undefined}
            placeholder="nimal@email.com"
            value={email}
            onChange={e => handleEmailChange(e.target.value)}
            onBlur={() => handleBlur('email')}
            required
            autoFocus
          />
          {fieldErrors.email && <p style={errStyle}>{fieldErrors.email}</p>}
        </div>

        <div className="anim-fade-up-2" style={{ marginBottom: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <label className="field-label" style={{ marginBottom: 0 }}>Password</label>
            <Link href="/registration/forgot-password" style={{ fontSize: '12px', color: 'rgba(101,29,50,0.75)', textDecoration: 'none' }}>
              Forgot?
            </Link>
          </div>
          <div style={{ position: 'relative' }}>
            <input
              type={showPw ? 'text' : 'password'}
              className="vv-input"
              placeholder="........"
              style={{ paddingRight: '48px', ...(fieldErrors.password ? { borderColor: '#dc2626' } : {}) }}
              value={password}
              onChange={e => handlePasswordChange(e.target.value)}
              onBlur={() => handleBlur('password')}
              required
            />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(101,29,50,0.6)', fontSize: '16px' }}
            >
              {showPw ? '👁️' : '🙈'}
            </button>
          </div>
          {fieldErrors.password && <p style={errStyle}>{fieldErrors.password}</p>}
        </div>

        <div className="anim-fade-up-2" style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="checkbox"
            id="rem"
            checked={remember}
            onChange={e => setRemember(e.target.checked)}
            style={{ accentColor: '#651D32', width: '14px', height: '14px', cursor: 'pointer' }}
          />
          <label htmlFor="rem" style={{ fontSize: '13px', color: 'rgba(92,85,77,0.78)', cursor: 'pointer' }}>
            Remember me for 30 days
          </label>
        </div>

        {error && (
          <div className="anim-scale-in" style={{ marginBottom: '16px', padding: '12px 16px', borderRadius: '10px', fontSize: '13px', background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)', color: '#fca5a5' }}>
            {error}
          </div>
        )}

        <div className="anim-fade-up-3" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button type="submit" disabled={loading} className="btn-gold">
            {loading ? 'Signing in...' : 'Sign In →'}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="gold-rule" style={{ flex: 1 }} />
            <span style={{ fontSize: '12px', color: 'rgba(92,85,77,0.62)' }}>or continue with</span>
            <div className="gold-rule" style={{ flex: 1 }} />
          </div>

          <button
            type="button"
            onClick={() => handleGoogle()}
            disabled={gLoading}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
              gap: '10px', padding: '11px', borderRadius: '10px', fontSize: '13px',
              background: 'rgba(255,255,255,0.95)', color: '#1f1f1f',
              border: 'none', cursor: 'pointer', fontWeight: 500,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 48 48">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.61l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.36-8.16 2.36-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            {gLoading ? 'Connecting...' : 'Continue with Google'}
          </button>
        </div>

        <p className="anim-fade-up-4" style={{ textAlign: 'center', fontSize: '12px', color: 'rgba(92,85,77,0.58)', marginTop: '20px' }}>
          No account?{' '}
          <Link href="/registration/register" style={{ color: 'rgba(101,29,50,0.9)', textDecoration: 'none' }}>
            Register now
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  )
}