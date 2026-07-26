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
    businessName: '', categories: [] as string[], description: '',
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
      }
    }).catch(() => {
      // Keep the static fallback list if the API call fails.
    })
  }, [])

  const [highlightAvailable, setHighlightAvailable] = useState<string | null>(null)
  const [highlightSelected, setHighlightSelected] = useState<string | null>(null)

  const availableCategories = categories.filter((c) => !form.categories.includes(c))

  const moveToSelected = (name: string) => {
    setForm((f) => ({ ...f, categories: [...f.categories, name] }))
    setHighlightAvailable(null)
  }

  const moveToAvailable = (name: string) => {
    setForm((f) => ({ ...f, categories: f.categories.filter((c) => c !== name) }))
    setHighlightSelected(null)
  }

  const moveAllToSelected = () => {
    setForm((f) => ({ ...f, categories: [...categories] }))
    setHighlightAvailable(null)
  }

  const moveAllToAvailable = () => {
    setForm((f) => ({ ...f, categories: [] }))
    setHighlightSelected(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password !== form.confirm) { setError('Passwords do not match'); return }
    if (form.categories.length === 0) { setError('Select at least one category'); return }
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
        category: form.categories.join(', '),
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
          <label className="field-label">Categories</label>

          <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center">
            <div className="overflow-hidden border rounded-xl" style={{ borderColor: 'rgba(198,161,91,0.35)' }}>
              <div className="flex items-center justify-between px-3 py-2"
                style={{ background: 'linear-gradient(120deg,#ff8bb6 0%, #e63f88 55%, #cc2d71 100%)' }}>
                <span className="text-xs font-semibold tracking-wide text-white">AVAILABLE</span>
                <span className="px-2 py-0.5 text-xs text-white rounded-full bg-white/20">{availableCategories.length}</span>
              </div>
              <div className="overflow-y-auto" style={{ height: '160px', background: 'rgba(255,255,255,0.9)' }}>
                {availableCategories.length === 0 ? (
                  <p className="mt-6 text-xs italic text-center" style={{ color: 'rgba(101,29,50,0.5)' }}>
                    All categories selected
                  </p>
                ) : (
                  availableCategories.map((c) => (
                    <div key={c}
                      onClick={() => setHighlightAvailable(c)}
                      onDoubleClick={() => moveToSelected(c)}
                      className="px-3 py-2 text-sm cursor-pointer select-none border-b transition-colors"
                      style={{
                        borderColor: 'rgba(198,161,91,0.2)',
                        background: highlightAvailable === c ? 'linear-gradient(120deg,#ff8bb6 0%, #e63f88 55%, #cc2d71 100%)' : 'transparent',
                        color: highlightAvailable === c ? '#fff' : '#2E2B2B',
                      }}>
                      {c}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex flex-col items-center gap-2">
              <button type="button" disabled={!highlightAvailable}
                onClick={() => highlightAvailable && moveToSelected(highlightAvailable)}
                className="text-sm font-bold text-white transition-all rounded-full shadow-md w-8 h-8 disabled:opacity-30 disabled:cursor-not-allowed"
                style={{ background: 'linear-gradient(120deg,#ff8bb6 0%, #e63f88 55%, #cc2d71 100%)' }}
                title="Move to Selected">&gt;</button>
              <button type="button" onClick={moveAllToSelected} disabled={availableCategories.length === 0}
                className="text-xs font-bold text-white transition-all rounded-full shadow-md w-8 h-8 disabled:opacity-30 disabled:cursor-not-allowed opacity-80"
                style={{ background: 'linear-gradient(120deg,#ff8bb6 0%, #e63f88 55%, #cc2d71 100%)' }}
                title="Move All to Selected">&raquo;</button>
              <div className="w-6 my-0.5 border-t" style={{ borderColor: 'rgba(198,161,91,0.35)' }} />
              <button type="button" onClick={moveAllToAvailable} disabled={form.categories.length === 0}
                className="text-xs font-bold text-white transition-all rounded-full shadow-md w-8 h-8 disabled:opacity-30 disabled:cursor-not-allowed"
                style={{ background: '#991B1B' }}
                title="Move All to Available">&laquo;</button>
              <button type="button" disabled={!highlightSelected}
                onClick={() => highlightSelected && moveToAvailable(highlightSelected)}
                className="text-sm font-bold text-white transition-all rounded-full shadow-md w-8 h-8 disabled:opacity-30 disabled:cursor-not-allowed"
                style={{ background: '#991B1B' }}
                title="Move to Available">&lt;</button>
            </div>

            <div className="overflow-hidden border rounded-xl" style={{ borderColor: 'rgba(198,161,91,0.35)' }}>
              <div className="flex items-center justify-between px-3 py-2"
                style={{ background: 'linear-gradient(120deg,#ff8bb6 0%, #e63f88 55%, #cc2d71 100%)' }}>
                <span className="text-xs font-semibold tracking-wide text-white">SELECTED</span>
                <span className="px-2 py-0.5 text-xs text-white rounded-full bg-white/20">{form.categories.length}</span>
              </div>
              <div className="overflow-y-auto" style={{ height: '160px', background: 'rgba(255,255,255,0.9)' }}>
                {form.categories.length === 0 ? (
                  <p className="mt-6 text-xs italic text-center" style={{ color: 'rgba(101,29,50,0.5)' }}>
                    No categories selected yet
                  </p>
                ) : (
                  form.categories.map((c) => (
                    <div key={c}
                      onClick={() => setHighlightSelected(c)}
                      onDoubleClick={() => moveToAvailable(c)}
                      className="flex items-center justify-between px-3 py-2 text-sm cursor-pointer select-none border-b transition-colors"
                      style={{
                        borderColor: 'rgba(198,161,91,0.2)',
                        background: highlightSelected === c ? 'linear-gradient(120deg,#ff8bb6 0%, #e63f88 55%, #cc2d71 100%)' : 'transparent',
                        color: highlightSelected === c ? '#fff' : '#2E2B2B',
                      }}>
                      <span>{c}</span>
                      <span style={{ color: highlightSelected === c ? '#fff' : '#2f9e44' }}>✓</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <p className="mt-2 text-xs" style={{ color: 'rgba(101,29,50,0.6)' }}>
            Click an item to select it, then use the arrows — or double-click to move it instantly.
          </p>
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
