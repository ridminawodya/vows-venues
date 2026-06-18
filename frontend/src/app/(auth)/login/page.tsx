'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AuthLayout from '@/components/ui/AuthLayout'
import api from '@/lib/api'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [remember, setRemember] = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError('')
    try {
      const res = await api.post('/api/auth/login/', { email, password })
      localStorage.setItem('access_token', res.data.access)
      localStorage.setItem('refresh_token', res.data.refresh)
      localStorage.setItem('user_role', res.data.role)

      // 1. Define the dashboard map matching your registration fields
      const dashboardMap: Record<string, string> = {
        admin: '/admin/dashboard',
        subadmin: '/subadmin/kyc-queue',
        seeker: '/seeker/dashboard',
        couple: '/couple/dashboard',
        agent: '/agent/dashboard',
        family: '/family/dashboard',
      }

      // 2. Fetch target route or fallback to uploading KYC documents
      const targetRoute = dashboardMap[res.data.role] || '/kyc/upload'
      
      router.push(targetRoute)
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Incorrect email or password.')
    } finally { 
      setLoading(false) 
    }
  }

  return (
    <AuthLayout quote="Thousands of Sri Lankan families trust us to find their perfect match.">
      <div className="anim-fade-up" style={{marginBottom:'28px'}}>
        <div style={{fontSize:'10px',letterSpacing:'0.2em',textTransform:'uppercase',color:'rgba(197,160,89,0.5)',marginBottom:'8px'}}>Welcome back</div>
        <h1 className="display-title cream-text" style={{fontSize:'40px',marginBottom:'6px'}}>
          Sign <span className="gold-text italic">in</span>
        </h1>
        <p style={{fontSize:'13px',color:'rgba(253,248,240,0.35)',fontWeight:300}}>Access your Vows &amp; Venues account</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="anim-fade-up-1" style={{marginBottom:'16px'}}>
          <label className="field-label">Email address</label>
          <input type="email" className="vv-input" placeholder="nimal@email.com"
            value={email} onChange={e=>setEmail(e.target.value)} required autoFocus/>
        </div>

        <div className="anim-fade-up-2" style={{marginBottom:'8px'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'8px'}}>
            <label className="field-label" style={{marginBottom:0}}>Password</label>
            <Link href="/forgot-password" style={{fontSize:'11px',color:'rgba(197,160,89,0.5)',textDecoration:'none'}}>Forgot?</Link>
          </div>
          <div style={{position:'relative'}}>
            <input type={showPw?'text':'password'} className="vv-input" placeholder="••••••••"
              style={{paddingRight:'48px'}} value={password} onChange={e=>setPassword(e.target.value)} required/>
            <button type="button" onClick={()=>setShowPw(!showPw)}
              style={{position:'absolute',right:'14px',top:'50%',transform:'translateY(-50%)',
                background:'none',border:'none',cursor:'pointer',color:'rgba(197,160,89,0.4)',fontSize:'16px'}}>
              {showPw?'🙈':'👁'}
            </button>
          </div>
        </div>

        <div className="anim-fade-up-2" style={{marginBottom:'24px',display:'flex',alignItems:'center',gap:'8px'}}>
          <input type="checkbox" id="rem" checked={remember} onChange={e=>setRemember(e.target.checked)}
            style={{accentColor:'#C5A059',width:'14px',height:'14px',cursor:'pointer'}}/>
          <label htmlFor="rem" style={{fontSize:'12px',color:'rgba(197,160,89,0.4)',cursor:'pointer'}}>Remember me for 30 days</label>
        </div>

        {error&&(
          <div className="anim-scale-in" style={{marginBottom:'16px',padding:'12px 16px',borderRadius:'10px',fontSize:'13px',
            background:'rgba(220,38,38,0.1)',border:'1px solid rgba(220,38,38,0.3)',color:'#fca5a5'}}>{error}</div>
        )}

        <div className="anim-fade-up-3" style={{display:'flex',flexDirection:'column',gap:'10px'}}>
          <button type="submit" disabled={loading} className="btn-gold">
            {loading?'Signing in…':'Sign In →'}
          </button>

          <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
            <div className="gold-rule" style={{flex:1}}/>
            <span style={{fontSize:'11px',color:'rgba(197,160,89,0.3)'}}>or continue with</span>
            <div className="gold-rule" style={{flex:1}}/>
          </div>

          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'10px'}}>
            {[['✉ OTP Login','/login/otp'],['📱 Phone','/login/phone']].map(([l,h])=>(
              <Link key={h} href={h} className="btn-ghost" style={{display:'flex',alignItems:'center',justifyContent:'center',
                textDecoration:'none',height:'44px',borderRadius:'10px'}}>
                {l}
              </Link>
            ))}
          </div>
        </div>

        <p className="anim-fade-up-4" style={{textAlign:'center',fontSize:'12px',color:'rgba(197,160,89,0.3)',marginTop:'20px'}}>
          No account?{' '}
          <Link href="/register" style={{color:'rgba(197,160,89,0.65)',textDecoration:'none'}}>Register now</Link>
        </p>
      </form>
    </AuthLayout>
  )
}