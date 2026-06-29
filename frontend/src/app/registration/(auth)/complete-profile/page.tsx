'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import AuthLayout from '@/components/layout/AuthLayout'
import api from '@/lib/api'

export default function CompleteProfilePage() {
  const router = useRouter()
  const [form, setForm] = useState({ role: '', phone: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const roles = [
    { value: 'seeker', icon: '💍', label: 'Marriage\nSeeker' },
    { value: 'couple', icon: '👫', label: 'Wedding\nCouple' },
    { value: 'agent',  icon: '🏪', label: 'Service\nAgent' },
    { value: 'family', icon: '👨‍👩‍👧', label: 'Family\nMember' },
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.role)  { setError('Please select a role'); return }
    if (!form.phone) { setError('Please enter your phone number'); return }
    setLoading(true)
    setError('')
    try {
      await api.patch('/auth/complete-profile/', {
        role:  form.role,
        phone: form.phone,
      })
      localStorage.setItem('user_role', form.role)
      router.push('/registration/kyc/upload')
    } catch {
      setError('Failed to save profile. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout step={1} quote="Tell us a little more about yourself.">

      {/* Title */}
      <div className="anim-fade-up mb-7">
        <div className="text-xs tracking-[0.2em] uppercase mb-2" style={{color:'rgba(197,160,89,0.5)'}}>Step 2 of 2</div>
        <h1 className="display-title text-4xl cream-text mb-2">
          Complete your <span className="gold-text italic">profile</span>
        </h1>
        <p className="text-sm font-light" style={{color:'rgba(253,248,240,0.4)'}}>
          Just two more things and you're all set
        </p>
      </div>

      <form onSubmit={handleSubmit}>

        {/* Role */}
        <div className="mb-5 anim-fade-up-1">
          <label className="field-label">I am registering as</label>
          <div className="grid grid-cols-4 gap-2">
            {roles.map(r => (
              <div key={r.value}
                className={`role-card relative cursor-pointer ${form.role === r.value ? 'selected' : ''}`}
                onClick={() => setForm({...form, role: r.value})}>
                <div className="text-2xl mb-2">{r.icon}</div>
                <div className="text-xs font-body whitespace-pre-line leading-tight"
                  style={{color: form.role === r.value ? '#D9BC85' : 'rgba(197,160,89,0.5)'}}>
                  {r.label}
                </div>
                {form.role === r.value && (
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full"
                    style={{background:'linear-gradient(90deg,transparent,#C5A059,transparent)'}} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Phone */}
        <div className="mb-6 anim-fade-up-2">
          <label className="field-label">Phone number</label>
          <input
            type="tel"
            className="vv-input"
            placeholder="+94 77 123 4567"
            value={form.phone}
            onChange={e => setForm({...form, phone: e.target.value})}
            required
          />
        </div>

        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl text-sm font-body anim-scale-in"
            style={{background:'rgba(220,38,38,0.1)',border:'1px solid rgba(220,38,38,0.3)',color:'#fca5a5'}}>
            {error}
          </div>
        )}

        <button type="submit" disabled={loading} className="btn-gold anim-fade-up-3">
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-maroon-900/40 border-t-maroon-900 rounded-full inline-block"
                style={{animation:'rotateSlow 0.8s linear infinite'}} />
              Saving…
            </span>
          ) : 'Continue to KYC →'}
        </button>

      </form>
    </AuthLayout>
  )
}