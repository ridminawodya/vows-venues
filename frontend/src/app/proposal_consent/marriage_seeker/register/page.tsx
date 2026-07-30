'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useGoogleLogin } from '@react-oauth/google'
import { Eye, EyeOff } from 'lucide-react'
import AuthLayout from '@/components/layout/AuthLayout'
import api from '@/lib/api'
import { useAppState } from '../../AppStateContext'
import { listPendingCoupleProposals } from '../lib/matchApi'

const WEDDING_ONLY_LANDING = '/proposal_consent/marriage_seeker/wedding-services/request'
const SHARED_DASHBOARD_LANDING = '/proposal_consent/marriage_seeker/wedding-services'

// If someone invited this exact email before this account existed, it's
// now linked (see accounts.views.register()/google_auth()) — land on the
// shared dashboard where the pending invite/Accept lives, instead of the
// solo wedding-requirement form meant for people with no partner yet.
async function resolveLandingAfterRegister(): Promise<string> {
  try {
    const pending = await listPendingCoupleProposals()
    if (pending.length > 0) return SHARED_DASHBOARD_LANDING
  } catch {
    // Fall through to the normal solo landing if the check itself fails.
  }
  return WEDDING_ONLY_LANDING
}

export default function RegisterPage() {
  const router = useRouter()
  const { chooseServiceMode } = useAppState()
  const [mode, setMode] = useState<'choose' | 'email'>('choose')
  const [form, setForm] = useState({ firstName:'', lastName:'', email:'', phone:'', password:'', confirm:'' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  // This page is reached exclusively via the "Join as a Wedding Seeker"
  // CTA — people who already have a partner and just want wedding
  // planning services, skipping matchmaking entirely. So the role and
  // service mode are fixed, not user-chosen.
  const markWeddingOnly = () => {
    chooseServiceMode('wedding_only')
  }

  // ── Google sign-up ──
  const handleGoogle = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setLoading(true)
      setError('')
      try {
        const userInfo = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        }).then(r => r.json())

        const res = await api.post('/auth/google/', { userinfo: userInfo })
        // Tokens are only kept alive so the KYC upload step (next) can
        // authenticate — the upload page logs this session out again once
        // documents are submitted, so the user still has to sign in for
        // real (see registration/login) before reaching their dashboard.
        localStorage.setItem('access_token', res.data.access)
        localStorage.setItem('refresh_token', res.data.refresh)
        markWeddingOnly()
        const landing = await resolveLandingAfterRegister()
        // Google sign-up has no password to stash for pre-fill — email only.
        sessionStorage.setItem('vv_pending_login_email', userInfo.email || '')
        router.push(`/registration/kyc/upload?requireSignIn=1&next=${encodeURIComponent(landing)}`)
      } catch {
        setError('Google sign-up failed. Please try again.')
      } finally {
        setLoading(false)
      }
    },
    onError: () => setError('Google sign-up was cancelled or failed.'),
  })

  // ── Email sign-up ──
  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password !== form.confirm) { setError('Passwords do not match'); return }
    setLoading(true)
    setError('')
    try {
      const res = await api.post('/auth/register/', {
        first_name: form.firstName,
        last_name:  form.lastName,
        email:      form.email,
        phone:      form.phone,
        role:       'seeker',
        password:   form.password,
        confirm:    form.confirm,
      })
      // Tokens are only kept alive so the KYC upload step (next) can
      // authenticate — the upload page logs this session out again once
      // documents are submitted, so the user still has to sign in for
      // real (see registration/login) before reaching their dashboard.
      localStorage.setItem('access_token', res.data.access)
      localStorage.setItem('refresh_token', res.data.refresh)
      markWeddingOnly()
      const landing = await resolveLandingAfterRegister()
      // Stashed only for pre-filling the login form after KYC upload —
      // read once and deleted there, never sent in a URL.
      sessionStorage.setItem('vv_pending_login_email', form.email)
      sessionStorage.setItem('vv_pending_login_password', form.password)
      router.push(`/registration/kyc/upload?requireSignIn=1&next=${encodeURIComponent(landing)}`)
    } catch (err: any) {
      const data = err?.response?.data
      if (data) {
        const firstError = Object.values(data)[0]
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError))
      } else {
        setError('Registration failed. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout step={0} quote="Where Sri Lankan hearts find their perfect match.">

      {/* Title */}
      <div className="anim-fade-up mb-7">
        <div className="text-xs tracking-[0.2em] uppercase mb-2" style={{color:'rgba(234,164,136,0.5)'}}>
          {mode === 'choose' ? 'Step 1 of 2' : 'Step 1 of 2 — Email'}
        </div>
        <h1 className="display-title text-4xl cream-text mb-2">
          Create your <span className="gold-text italic">account</span>
        </h1>
        <p className="text-sm font-light" style={{color:'rgba(254,238,197,0.4)'}}>
          Join Sri Lanka's most trusted wedding platform
        </p>
      </div>

      {/* ── CHOOSE MODE ── */}
      {mode === 'choose' && (
        <div className="space-y-4 anim-fade-up-1">

          {/* Google button */}
          <button
            onClick={() => handleGoogle()}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl font-medium text-sm transition-all"
            style={{background:'rgba(255,255,255,0.95)', color:'#240a0b', border:'1px solid rgba(255,255,255,0.2)', cursor:'pointer'}}
          >
            <svg width="18" height="18" viewBox="0 0 48 48">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.36-8.16 2.36-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            {loading ? 'Connecting…' : 'Continue with Google'}
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="gold-rule flex-1" />
            <span className="text-xs" style={{color:'rgba(234,164,136,0.4)'}}>or</span>
            <div className="gold-rule flex-1" />
          </div>

          {/* Email fallback */}
          <button onClick={() => { setError(''); setMode('email') }} className="btn-ghost w-full">
            Register with Email & Password
          </button>

          {error && (
            <div className="px-4 py-3 rounded-xl text-sm" style={{background:'rgba(220,38,38,0.1)',border:'1px solid rgba(220,38,38,0.3)',color:'#fca5a5'}}>
              {error}
            </div>
          )}
        </div>
      )}

      {/* ── EMAIL FORM ── */}
      {mode === 'email' && (
        <form onSubmit={handleEmailSubmit}>

          {/* Back button */}
          <button type="button" onClick={() => { setError(''); setMode('choose') }}
            className="text-xs mb-5 flex items-center gap-1 hover:underline"
            style={{color:'rgba(234,164,136,0.5)', background:'none', border:'none', cursor:'pointer'}}>
            ← Back
          </button>

          {/* Name */}
          <div className="grid grid-cols-2 gap-3 mb-4 anim-fade-up-1">
            <div>
              <label className="field-label">First name</label>
              <input className="vv-input" placeholder="Nimal" value={form.firstName}
                onChange={e=>setForm({...form,firstName:e.target.value})} required />
            </div>
            <div>
              <label className="field-label">Last name</label>
              <input className="vv-input" placeholder="Perera" value={form.lastName}
                onChange={e=>setForm({...form,lastName:e.target.value})} required />
            </div>
          </div>

          {/* Email */}
          <div className="mb-4 anim-fade-up-2">
            <label className="field-label">Email address</label>
            <input type="email" className="vv-input" placeholder="nimal@email.com" value={form.email}
              onChange={e=>setForm({...form,email:e.target.value})} required />
          </div>

          {/* Phone */}
          <div className="mb-4 anim-fade-up-2">
            <label className="field-label">Phone number</label>
            <input type="tel" className="vv-input" placeholder="+94 77 123 4567" value={form.phone}
              onChange={e=>setForm({...form,phone:e.target.value})} required />
          </div>

          {/* Password */}
          <div className="grid grid-cols-2 gap-3 mb-5 anim-fade-up-4">
            <div>
              <label className="field-label">Password</label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} className="vv-input pr-10" placeholder="Min. 8 chars" value={form.password}
                  onChange={e=>setForm({...form,password:e.target.value})} required />
                <button type="button" onClick={()=>setShowPassword(v=>!v)} tabIndex={-1}
                  className="absolute -translate-y-1/2 right-3 top-1/2"
                  style={{color:'rgba(234,164,136,0.5)', background:'none', border:'none', cursor:'pointer'}}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div>
              <label className="field-label">Confirm</label>
              <div className="relative">
                <input type={showConfirm ? 'text' : 'password'} className="vv-input pr-10" placeholder="Repeat" value={form.confirm}
                  onChange={e=>setForm({...form,confirm:e.target.value})} required />
                <button type="button" onClick={()=>setShowConfirm(v=>!v)} tabIndex={-1}
                  className="absolute -translate-y-1/2 right-3 top-1/2"
                  style={{color:'rgba(234,164,136,0.5)', background:'none', border:'none', cursor:'pointer'}}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}>
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl text-sm font-body anim-scale-in"
              style={{background:'rgba(220,38,38,0.1)',border:'1px solid rgba(220,38,38,0.3)',color:'#fca5a5'}}>
              {error}
            </div>
          )}

          <div className="anim-fade-up-5">
            <button type="submit" disabled={loading} className="btn-gold mb-3">
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-maroon-900/40 border-t-maroon-900 rounded-full inline-block"
                    style={{animation:'rotateSlow 0.8s linear infinite'}} />
                  Creating account…
                </span>
              ) : 'Create Account →'}
            </button>
          </div>
        </form>
      )}

    </AuthLayout>
  )
}
