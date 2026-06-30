'use client'
import { useState, useRef, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import AuthLayout from '@/components/layout/AuthLayout'
import api from '@/lib/api'
import { Suspense } from 'react'

function ResetPasswordContent() {
  const router = useRouter()
  const params = useSearchParams()
  const email  = params.get('email') || 'your email'

  const [otp, setOtp]               = useState(['','','','','',''])
  const [password, setPassword]     = useState('')
  const [confirm, setConfirm]       = useState('')
  const [seconds, setSeconds]       = useState(300)
  const [loading, setLoading]       = useState(false)
  const [error, setError]           = useState('')
  const [success, setSuccess]       = useState(false)
  const refs = useRef<(HTMLInputElement|null)[]>([])

  useEffect(()=>{
    if(seconds<=0) return
    const t = setTimeout(()=>setSeconds(s=>s-1),1000)
    return ()=>clearTimeout(t)
  },[seconds])

  const fmt=(s:number)=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`

  const handleChange=(val:string,i:number)=>{
    if(!/^\d?$/.test(val)) return
    const next=[...otp]; next[i]=val; setOtp(next)
    if(val&&i<5) refs.current[i+1]?.focus()
  }
  const handleKey=(e:React.KeyboardEvent,i:number)=>{
    if(e.key==='Backspace'&&!otp[i]&&i>0) refs.current[i-1]?.focus()
  }
  const handlePaste=(e:React.ClipboardEvent)=>{
    const text=e.clipboardData.getData('text').replace(/\D/g,'').slice(0,6)
    if(text.length===6){setOtp(text.split(''));refs.current[5]?.focus()}
  }

  const handleSubmit=async(e:React.FormEvent)=>{
    e.preventDefault()
    const code=otp.join('')
    setError('')

    if(code.length<6){setError('Please enter the complete 6-digit code');return}
    if(password.length<8){setError('Password must be at least 8 characters');return}
    if(password!==confirm){setError('Passwords do not match');return}

    setLoading(true)
    try {
      await api.post('/auth/reset-password/', { email, otp: code, password })
      setSuccess(true)
      setTimeout(()=>router.push('/registration/login'),1200)
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Invalid or expired code.')
    } finally{setLoading(false)}
  }

  return (
    <AuthLayout step={1} quote="A fresh start is just one step away.">
      <div className="anim-fade-up mb-6 text-center">
        <div className="w-20 h-20 mx-auto mb-5 rounded-full flex items-center justify-center relative anim-float"
          style={{background:'linear-gradient(135deg,rgba(197,160,89,0.15),rgba(197,160,89,0.05))',border:'1px solid rgba(197,160,89,0.3)',boxShadow:'0 0 40px rgba(197,160,89,0.15)'}}>
          <svg className="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2} style={{color:'rgba(197,160,89,0.8)'}}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
          </svg>
          <div className="absolute inset-0 rounded-full" style={{border:'1px solid rgba(197,160,89,0.2)',animation:'pulse-gold 2s ease-out infinite'}} />
        </div>

        <div className="text-xs tracking-[0.2em] uppercase mb-2" style={{color:'rgba(197,160,89,0.5)'}}>Reset password</div>
        <h1 className="display-title text-4xl cream-text mb-3">Enter code & <span className="gold-text italic">new password</span></h1>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm"
          style={{background:'rgba(197,160,89,0.08)',border:'1px solid rgba(197,160,89,0.2)',color:'rgba(197,160,89,0.8)'}}>
          <span>✉</span>
          <span style={{fontFamily:"'Jost',sans-serif",fontWeight:300}}>{email}</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} onPaste={handlePaste}>
        <div className="flex justify-center gap-2 mb-4 anim-fade-up-1">
          {otp.map((digit,i)=>(
            <input key={i}
              ref={el=>{refs.current[i]=el}}
              className={`otp-input ${digit?'filled':''}`}
              maxLength={1} value={digit}
              onChange={e=>handleChange(e.target.value,i)}
              onKeyDown={e=>handleKey(e,i)}
              inputMode="numeric" autoFocus={i===0} />
          ))}
        </div>

        <div className="mb-5 anim-fade-up-2">
          <div className="h-1 rounded-full mb-2 overflow-hidden" style={{background:'rgba(197,160,89,0.1)'}}>
            <div className="h-full rounded-full transition-all duration-1000"
              style={{
                width:`${(seconds/300)*100}%`,
                background: seconds>60
                  ? 'linear-gradient(90deg,#800020,#C5A059)'
                  : 'linear-gradient(90deg,#800020,#ef4444)'
              }} />
          </div>
          <p className="text-center text-xs" style={{color:'rgba(197,160,89,0.4)'}}>
            {seconds>0 ? <>Expires in <span style={{color:'#C5A059',fontWeight:500}}>{fmt(seconds)}</span></> : <span style={{color:'#ef4444'}}>Code expired</span>}
          </p>
        </div>

        <div className="space-y-3 mb-2 anim-fade-up-2">
          <div>
            <label className="block text-xs font-medium mb-1.5 tracking-wide uppercase" style={{color:'rgba(197,160,89,0.6)'}}>
              New password
            </label>
            <input
              type="password"
              className="vv-input"
              placeholder="At least 8 characters"
              value={password}
              onChange={e=>setPassword(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5 tracking-wide uppercase" style={{color:'rgba(197,160,89,0.6)'}}>
              Confirm password
            </label>
            <input
              type="password"
              className="vv-input"
              placeholder="Re-enter password"
              value={confirm}
              onChange={e=>setConfirm(e.target.value)}
              required
            />
          </div>
        </div>

        {success && (
          <div className="mb-4 px-4 py-3 rounded-xl text-sm text-center anim-scale-in"
            style={{background:'rgba(34,197,94,0.1)',border:'1px solid rgba(34,197,94,0.3)',color:'#86efac'}}>
            ✓ Password reset! Redirecting to sign in…
          </div>
        )}
        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl text-sm text-center anim-scale-in"
            style={{background:'rgba(220,38,38,0.1)',border:'1px solid rgba(220,38,38,0.3)',color:'#fca5a5'}}>
            {error}
          </div>
        )}

        <div className="space-y-3 anim-fade-up-3">
          <button type="submit" disabled={loading||otp.join('').length<6} className="btn-gold">
            {loading?'Resetting…':'Reset password →'}
          </button>
        </div>

        <p className="text-center text-xs mt-4" style={{color:'rgba(197,160,89,0.3)'}}>
          Didn't get a code?{' '}
          <a href="/registration/forgot-password" className="hover:underline" style={{color:'rgba(197,160,89,0.6)'}}>Request a new one</a>
        </p>
      </form>
    </AuthLayout>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#1a0008] flex items-center justify-center text-[#C5A059]">
        Loading…
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  )
}