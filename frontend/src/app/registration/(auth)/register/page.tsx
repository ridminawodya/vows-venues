'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useGoogleLogin } from '@react-oauth/google'
import AuthLayout from '@/components/layout/AuthLayout'
import api from '@/lib/api'

type FormState = {
  firstName: string
  lastName: string
  email: string
  phone: string
  role: string
  password: string
  confirm: string
}

type FieldErrors = Partial<Record<keyof FormState, string>>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Accepts +94771234567, 0771234567, 771234567 style Sri Lankan mobile numbers
const PHONE_RE = /^(?:\+94|0)?7\d{8}$/

// ── Eye icons ──
const EyeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

const EyeOffIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a20.3 20.3 0 0 1 5.06-5.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a20.3 20.3 0 0 1-3.22 4.43M14.12 14.12a3 3 0 1 1-4.24-4.24" />
    <path d="M1 1l22 22" />
  </svg>
)

export default function RegisterPage() {
  const router = useRouter()
  const [mode, setMode] = useState<'choose' | 'email'>('choose')
  const [form, setForm] = useState<FormState>({ firstName:'', lastName:'', email:'', phone:'', role:'', password:'', confirm:'' })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [touched, setTouched] = useState<Partial<Record<keyof FormState, boolean>>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const roles = [
    { value:'seeker', icon:'💍', label:'Marriage\nSeeker' },
    { value:'couple', icon:'👫', label:'Wedding\nCouple' },
    { value:'family', icon:'👨‍👩‍👧', label:'Family\nMember' },
  ]

  // ── Validation ──
  const validateField = (name: keyof FormState, values: FormState): string => {
    switch (name) {
      case 'firstName':
        return values.firstName.trim().length < 2 ? 'First name must be at least 2 characters' : ''
      case 'lastName':
        return values.lastName.trim().length < 2 ? 'Last name must be at least 2 characters' : ''
      case 'email':
        if (!values.email.trim()) return 'Email is required'
        return EMAIL_RE.test(values.email) ? '' : 'Enter a valid email address'
      case 'phone':
        if (!values.phone.trim()) return 'Phone number is required'
        return PHONE_RE.test(values.phone.replace(/\s|-/g, '')) ? '' : 'Enter a valid Sri Lankan mobile number (e.g. +94 77 123 4567)'
      case 'role':
        return values.role ? '' : 'Please select a registration role'
      case 'password':
        if (values.password.length < 8) return 'Password must be at least 8 characters'
        if (!/[A-Za-z]/.test(values.password) || !/[0-9]/.test(values.password)) return 'Password must include a letter and a number'
        return ''
      case 'confirm':
        return values.confirm !== values.password ? 'Passwords do not match' : ''
      default:
        return ''
    }
  }

  const validateAll = (values: FormState): FieldErrors => {
    const errs: FieldErrors = {}
    ;(Object.keys(values) as (keyof FormState)[]).forEach((key) => {
      const msg = validateField(key, values)
      if (msg) errs[key] = msg
    })
    return errs
  }

  const updateField = (name: keyof FormState, value: string) => {
    const next = { ...form, [name]: value }
    setForm(next)
    // live-validate fields that have already been touched (or interdependent ones)
    if (touched[name] || name === 'password') {
      setFieldErrors(prev => ({
        ...prev,
        [name]: validateField(name, next),
        // re-check confirm whenever password changes
        ...(name === 'password' ? { confirm: touched.confirm ? validateField('confirm', next) : prev.confirm } : {}),
      }))
    }
  }

  const handleBlur = (name: keyof FormState) => {
    setTouched(prev => ({ ...prev, [name]: true }))
    setFieldErrors(prev => ({ ...prev, [name]: validateField(name, form) }))
  }

  const selectRole = (value: string) => {
    const next = { ...form, role: value }
    setForm(next)
    setTouched(prev => ({ ...prev, role: true }))
    setFieldErrors(prev => ({ ...prev, role: '' }))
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
        localStorage.setItem('access_token', res.data.access)
        localStorage.setItem('refresh_token', res.data.refresh)

        if (!res.data.profile_complete) {
          router.push('/registration/complete-profile')
        } else {
          router.push('/registration/kyc/upload')
        }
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
    setError('')

    const errs = validateAll(form)
    setFieldErrors(errs)
    setTouched({ firstName:true, lastName:true, email:true, phone:true, role:true, password:true, confirm:true })

    if (Object.keys(errs).length > 0) {
      setError('Please fix the highlighted fields before continuing.')
      return
    }

    setLoading(true)
    try {
      const res = await api.post('/auth/register/', {
        first_name: form.firstName,
        last_name:  form.lastName,
        email:      form.email,
        phone:      form.phone,
        role:       form.role,
        password:   form.password,
        confirm:    form.confirm,
      })
      localStorage.setItem('access_token', res.data.access)
      localStorage.setItem('refresh_token', res.data.refresh)
      router.push('/registration/kyc/upload')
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

  const errStyle: React.CSSProperties = { color:'#fca5a5', fontSize:'11px', marginTop:'4px' }
  const inputClass = (name: keyof FormState) =>
    `vv-input${fieldErrors[name] ? ' border-red-500' : ''}`

  const eyeBtnStyle: React.CSSProperties = {
    position: 'absolute',
    right: '10px',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    padding: 0,
    cursor: 'pointer',
    color: 'rgba(204,45,113,0.72)',
    display: 'flex',
    alignItems: 'center',
  }

  return (
    <AuthLayout step={0} quote="Where Sri Lankan hearts find their perfect match.">

      {/* Title */}
      <div className="anim-fade-up mb-7">
        <div className="text-sm tracking-[0.16em] uppercase mb-2" style={{color:'rgba(204,45,113,0.72)'}}>
          {mode === 'choose' ? 'Step 1 of 2' : 'Step 1 of 2 — Email'}
        </div>
        <h1 className="display-title text-4xl cream-text mb-2">
          Create your <span className="gold-text italic">account</span>
        </h1>
        <p className="text-sm font-light" style={{color:'rgba(94,31,71,0.68)'}}>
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
            style={{background:'rgba(255,255,255,0.95)', color:'#1f1f1f', border:'1px solid rgba(255,255,255,0.2)', cursor:'pointer'}}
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
            <span className="text-sm" style={{color:'rgba(94,31,71,0.64)'}}>or</span>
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

          <p className="text-center text-sm" style={{color:'rgba(94,31,71,0.66)'}}>
            Already have an account?{' '}
            <Link href="/registration/login" className="hover:underline transition-all" style={{color:'rgba(204,45,113,0.85)'}}>Sign in</Link>
          </p>
        </div>
      )}

      {/* ── EMAIL FORM ── */}
      {mode === 'email' && (
        <form onSubmit={handleEmailSubmit} noValidate>

          {/* Back button */}
          <button type="button" onClick={() => { setError(''); setMode('choose') }}
            className="text-sm mb-5 flex items-center gap-1 hover:underline"
            style={{color:'rgba(204,45,113,0.75)', background:'none', border:'none', cursor:'pointer'}}>
            ← Back
          </button>

          {/* Name */}
          <div className="grid grid-cols-2 gap-3 mb-4 anim-fade-up-1">
            <div>
              <label className="field-label">First name</label>
              <input className={inputClass('firstName')} placeholder="Nimal" value={form.firstName}
                onChange={e=>updateField('firstName', e.target.value)}
                onBlur={()=>handleBlur('firstName')} required />
              {fieldErrors.firstName && <p style={errStyle}>{fieldErrors.firstName}</p>}
            </div>
            <div>
              <label className="field-label">Last name</label>
              <input className={inputClass('lastName')} placeholder="Perera" value={form.lastName}
                onChange={e=>updateField('lastName', e.target.value)}
                onBlur={()=>handleBlur('lastName')} required />
              {fieldErrors.lastName && <p style={errStyle}>{fieldErrors.lastName}</p>}
            </div>
          </div>

          {/* Email */}
          <div className="mb-4 anim-fade-up-2">
            <label className="field-label">Email address</label>
            <input type="email" className={inputClass('email')} placeholder="nimal@email.com" value={form.email}
              onChange={e=>updateField('email', e.target.value)}
              onBlur={()=>handleBlur('email')} required />
            {fieldErrors.email && <p style={errStyle}>{fieldErrors.email}</p>}
          </div>

          {/* Phone */}
          <div className="mb-4 anim-fade-up-2">
            <label className="field-label">Phone number</label>
            <input type="tel" className={inputClass('phone')} placeholder="+94 77 123 4567" value={form.phone}
              onChange={e=>updateField('phone', e.target.value)}
              onBlur={()=>handleBlur('phone')} required />
            {fieldErrors.phone && <p style={errStyle}>{fieldErrors.phone}</p>}
          </div>

          {/* Role */}
          <div className="mb-5 anim-fade-up-3">
            <label className="field-label">I am registering as</label>
            <div className="grid grid-cols-4 gap-2">
              {roles.map(r=>(
                <div key={r.value}
                  className={`role-card relative cursor-pointer ${form.role===r.value?'selected':''}`}
                  onClick={()=>selectRole(r.value)}>
                  <div className="text-2xl mb-2">{r.icon}</div>
                  <div className="text-xs font-body whitespace-pre-line leading-tight"
                      style={{color: form.role===r.value ? '#cc2d71' : 'rgba(94,31,71,0.65)'}}>
                    {r.label}
                  </div>
                  {form.role===r.value && (
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full"
                        style={{background:'linear-gradient(90deg,transparent,#e63f88,transparent)'}} />
                  )}
                </div>
              ))}
            </div>
            {fieldErrors.role && <p style={errStyle}>{fieldErrors.role}</p>}
          </div>

          {/* Password */}
          <div className="grid grid-cols-2 gap-3 mb-5 anim-fade-up-4">
            <div>
              <label className="field-label">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className={inputClass('password')}
                  style={{ paddingRight: '38px' }}
                  placeholder="Min. 8 chars"
                  value={form.password}
                  onChange={e=>updateField('password', e.target.value)}
                  onBlur={()=>handleBlur('password')}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  style={eyeBtnStyle}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
              {fieldErrors.password && <p style={errStyle}>{fieldErrors.password}</p>}
            </div>
            <div>
              <label className="field-label">Confirm</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showConfirm ? 'text' : 'password'}
                  className={inputClass('confirm')}
                  style={{ paddingRight: '38px' }}
                  placeholder="Repeat"
                  value={form.confirm}
                  onChange={e=>updateField('confirm', e.target.value)}
                  onBlur={()=>handleBlur('confirm')}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(v => !v)}
                  style={eyeBtnStyle}
                  tabIndex={-1}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                >
                  {showConfirm ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
              {fieldErrors.confirm && <p style={errStyle}>{fieldErrors.confirm}</p>}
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
            <p className="text-center text-sm" style={{color:'rgba(94,31,71,0.66)'}}>
              Already have an account?{' '}
              <Link href="/registration/login" className="hover:underline transition-all" style={{color:'rgba(204,45,113,0.85)'}}>Sign in</Link>
            </p>
          </div>
        </form>
      )}

    </AuthLayout>
  )
}