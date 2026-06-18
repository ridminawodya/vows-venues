'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AuthLayout from '@/components/ui/AuthLayout'
import api from '@/lib/api'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({ firstName:'', lastName:'', email:'', phone:'', role:'', password:'', confirm:'' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const roles = [
    { value:'seeker',  icon:'💍', label:'Marriage\nSeeker' },
    { value:'couple',  icon:'👫', label:'Wedding\nCouple' },
    { value:'agent',   icon:'🏪', label:'Service\nAgent' },
    { value:'family',  icon:'👨‍👩‍👧', label:'Family\nMember' },
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.role) { setError('Please select a registration role'); return }
    if (form.password !== form.confirm) { setError('Passwords do not match'); return }
    
    setLoading(true)
    setError('')
    
    try {
      await api.post('/api/auth/register/', {
        first_name: form.firstName,
        last_name:  form.lastName,
        email:      form.email,
        phone:      form.phone,
        role:       form.role,
        password:   form.password,
        confirm:    form.confirm,
      })
      
      // Successfully registered -> Send to verification
      router.push('/verify-otp?email=' + encodeURIComponent(form.email))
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
        <div className="text-xs tracking-[0.2em] uppercase mb-2" style={{color:'rgba(197,160,89,0.5)'}}>Step 1 of 3</div>
        <h1 className="display-title text-4xl cream-text mb-2">Create your <span className="gold-text italic">account</span></h1>
        <p className="text-sm font-light" style={{color:'rgba(253,248,240,0.4)'}}>Join Sri Lanka's most trusted wedding platform</p>
      </div>

      <form onSubmit={handleSubmit}>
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

        {/* Role */}
        <div className="mb-5 anim-fade-up-3">
          <label className="field-label">I am registering as</label>
          <div className="grid grid-cols-4 gap-2">
            {roles.map(r=>(
              <div key={r.value}
                className={`role-card relative cursor-pointer ${form.role===r.value?'selected':''}`}
                onClick={()=>setForm({...form,role:r.value})}>
                <div className="text-2xl mb-2">{r.icon}</div>
                <div className="text-xs font-body whitespace-pre-line leading-tight"
                  style={{color: form.role===r.value ? '#D9BC85' : 'rgba(197,160,89,0.5)'}}>
                  {r.label}
                </div>
                {form.role===r.value && (
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full"
                    style={{background:'linear-gradient(90deg,transparent,#C5A059,transparent)'}} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Password */}
        <div className="grid grid-cols-2 gap-3 mb-5 anim-fade-up-4">
          <div>
            <label className="field-label">Password</label>
            <input type="password" className="vv-input" placeholder="Min. 8 chars" value={form.password}
              onChange={e=>setForm({...form,password:e.target.value})} required />
          </div>
          <div>
            <label className="field-label">Confirm</label>
            <input type="password" className="vv-input" placeholder="Repeat" value={form.confirm}
              onChange={e=>setForm({...form,confirm:e.target.value})} required />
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
                <span className="w-4 h-4 border-2 border-maroon-900/40 border-t-maroon-900 rounded-full inline-block" style={{animation:'rotateSlow 0.8s linear infinite'}} />
                Creating account…
              </span>
            ) : 'Create Account & Send OTP →'}
          </button>
          <p className="text-center text-xs" style={{color:'rgba(197,160,89,0.35)'}}>
            Already have an account?{' '}
            <Link href="/login" className="hover:underline transition-all" style={{color:'rgba(197,160,89,0.7)'}}>Sign in</Link>
          </p>
        </div>
      </form>
    </AuthLayout>
  )
}