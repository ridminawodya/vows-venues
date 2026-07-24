'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AuthLayout from '@/components/layout/AuthLayout'
import api from '@/lib/api'

const FALLBACK_CATEGORIES = [
  'Photography', 'Catering', 'Decoration', 'Music', 'Makeup',
  'Venue', 'Transport', 'Cake', 'Dress', 'Jewellery', 'Planning',
]

export default function VendorRegisterPage() {
  const router = useRouter()
  const [categories, setCategories] = useState<string[]>(FALLBACK_CATEGORIES)
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '', password: '', confirm: '',
    businessName: '', category: FALLBACK_CATEGORIES[0], description: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/vendors/categories/').then((res) => {
      const active = Array.isArray(res.data)
        ? res.data
            .filter((c: { is_active?: boolean }) => c.is_active)
            .map((c: { name: string }) => c.name)
        : []
      if (active.length > 0) {
        setCategories(active)
        setForm((f) => ({ ...f, category: active[0] }))
      }
    }).catch(() => {
      // Keep the static fallback list if the API call fails.
    })
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password !== form.confirm) { setError('Passwords do not match'); return }
    setLoading(true)
    setError('')
    try {
      const res = await api.post('/vendors/register/', {
        first_name: form.firstName,
        last_name: form.lastName,
        email: form.email,
        phone: form.phone,
        password: form.password,
        confirm: form.confirm,
        business_name: form.businessName,
        category: form.category,
        contact: form.phone,
        description: form.description,
      })
      localStorage.setItem('access_token', res.data.access)
      localStorage.setItem('refresh_token', res.data.refresh)
      router.push(`/registration/kyc/upload?role=vendor&next=${encodeURIComponent('/marketplace/vendor-dashboard')}`)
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
    <AuthLayout step={0} quote="Grow your wedding business with Vows & Venues.">

      <div className="anim-fade-up mb-7">
        <div className="text-xs tracking-[0.2em] uppercase mb-2" style={{ color: 'rgba(197,160,89,0.5)' }}>
          Vendor Sign Up
        </div>
        <h1 className="display-title text-4xl cream-text mb-2">
          List your <span className="gold-text italic">business</span>
        </h1>
        <p className="text-sm font-light" style={{ color: 'rgba(253,248,240,0.4)' }}>
          Connect with couples actively planning their wedding
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-2 gap-3 mb-4 anim-fade-up-1">
          <div>
            <label className="field-label">First name</label>
            <input className="vv-input" placeholder="Nimal" value={form.firstName}
              onChange={e => setForm({ ...form, firstName: e.target.value })} required />
          </div>
          <div>
            <label className="field-label">Last name</label>
            <input className="vv-input" placeholder="Perera" value={form.lastName}
              onChange={e => setForm({ ...form, lastName: e.target.value })} required />
          </div>
        </div>

        <div className="mb-4 anim-fade-up-2">
          <label className="field-label">Email address</label>
          <input type="email" className="vv-input" placeholder="nimal@business.com" value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })} required />
        </div>

        <div className="mb-4 anim-fade-up-2">
          <label className="field-label">Phone / business contact number</label>
          <input type="tel" className="vv-input" placeholder="+94 77 123 4567" value={form.phone}
            onChange={e => setForm({ ...form, phone: e.target.value })} required />
        </div>

        <div className="mb-4 anim-fade-up-2">
          <label className="field-label">Business name</label>
          <input className="vv-input" placeholder="Nimal Photography Studio" value={form.businessName}
            onChange={e => setForm({ ...form, businessName: e.target.value })} required />
        </div>

        <div className="mb-4 anim-fade-up-2">
          <label className="field-label">Category</label>
          <select className="vv-input" value={form.category}
            onChange={e => setForm({ ...form, category: e.target.value })} required>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="mb-4 anim-fade-up-2">
          <label className="field-label">Describe your business</label>
          <textarea className="vv-input" rows={3} placeholder="Tell couples what you offer…" value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })} required />
        </div>

        <div className="grid grid-cols-2 gap-3 mb-5 anim-fade-up-4">
          <div>
            <label className="field-label">Password</label>
            <input type="password" className="vv-input" placeholder="Min. 8 chars" value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })} required />
          </div>
          <div>
            <label className="field-label">Confirm</label>
            <input type="password" className="vv-input" placeholder="Repeat" value={form.confirm}
              onChange={e => setForm({ ...form, confirm: e.target.value })} required />
          </div>
        </div>

        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl text-sm font-body anim-scale-in"
            style={{ background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)', color: '#fca5a5' }}>
            {error}
          </div>
        )}

        <div className="anim-fade-up-5">
          <button type="submit" disabled={loading} className="btn-gold mb-3">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-maroon-900/40 border-t-maroon-900 rounded-full inline-block"
                  style={{ animation: 'rotateSlow 0.8s linear infinite' }} />
                Creating account…
              </span>
            ) : 'Create Vendor Account →'}
          </button>
        </div>
      </form>

    </AuthLayout>
  )
}
