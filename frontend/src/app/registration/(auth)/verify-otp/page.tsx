'use client'
import { useState, useRef, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import AuthLayout from '@/components/layout/AuthLayout'
import api from '@/lib/api'
import { Suspense } from 'react'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// 1. Move all form behavior into an inner component so hooks evaluate inside Suspense
function VerifyOTPContent() {
  const router = useRouter()
  const params = useSearchParams()
  const rawEmail = params.get('email') || ''
  const emailIsValid = EMAIL_REGEX.test(rawEmail)
  const email  = emailIsValid ? rawEmail : ''
  const [otp, setOtp]         = useState(['','','','','',''])
  const [seconds, setSeconds] = useState(300)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [resendLoading, setResendLoading] = useState(false)
  const [success, setSuccess] = useState(false)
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
    if (!emailIsValid) {
      setError('We could not find a valid email for this verification. Please go back and try again.')
      return
    }
    const code=otp.join('')
    if(code.length<6 || !/^\d{6}$/.test(code)){setError('Please enter the complete 6-digit code');return}
    if(seconds<=0){setError('This code has expired. Please request a new one.');return}
    setLoading(true);setError('')
    try {
      const res = await api.post('/auth/verify-otp/', { email, otp: code })
      localStorage.setItem('access_token', res.data.access)
      localStorage.setItem('refresh_token', res.data.refresh)
      setSuccess(true)
      setTimeout(()=>router.push('/registration/kyc/upload'),1000)
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Invalid or expired code.')
    } finally{setLoading(false)}
  }

  const handleResend = async () => {
    if (!emailIsValid) {
      setError('We could not find a valid email for this verification. Please go back and try again.')
      return
    }
    setResendLoading(true)
    try {
      await api.post('/auth/resend-otp/', { email })
      setSeconds(300)
      setOtp(['','','','','',''])
      refs.current[0]?.focus()
      setError('')
    } catch {
      setError('Failed to resend code. Please try again.')
    } finally {
      setResendLoading(false)
    }
  }

  return (
    <AuthLayout step={1} quote="A moment of trust opens a lifetime of happiness.">
      <div className="anim-fade-up mb-6 text-center">
        <div className="w-20 h-20 mx-auto mb-5 rounded-full flex items-center justify-center relative anim-float"
          style={{background:'linear-gradient(135deg,rgba(197,160,89,0.15),rgba(197,160,89,0.05))',border:'1px solid rgba(197,160,89,0.3)',boxShadow:'0 0 40px rgba(197,160,89,0.15)'}}>
          <svg className="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2} style={{color:'rgba(197,160,89,0.8)'}}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
          </svg>
          <div className="absolute inset-0 rounded-full" style={{border:'1px solid rgba(197,160,89,0.2)',animation:'pulse-gold 2s ease-out infinite'}} />
        </div>

        <div className="text-xs tracking-[0.2em] uppercase mb-2" style={{color:'rgba(197,160,89,0.5)'}}>Step 2 of 3</div>
        <h1 className="display-title text-4xl cream-text mb-3">Verify your <span className="gold-text italic">email</span></h1>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm"
          style={{background:'rgba(197,160,89,0.08)',border:'1px solid rgba(197,160,89,0.2)',color:'rgba(197,160,89,0.8)'}}>
          <span>✉</span>
          <span style={{fontFamily:"'Jost',sans-serif",fontWeight:300}}>{emailIsValid ? email : 'your email'}</span>
        </div>

        {!emailIsValid && (
          <div className="mt-4 mx-auto max-w-sm px-4 py-3 rounded-xl text-sm text-center"
            style={{background:'rgba(220,38,38,0.1)',border:'1px solid rgba(220,38,38,0.3)',color:'#fca5a5'}}>
            We couldn't find a valid email for this verification link.{' '}
            <a href="/registration/register" className="underline">Go back and register again</a>.
          </div>
        )}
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
              disabled={!emailIsValid}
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

        {success && (
          <div className="mb-4 px-4 py-3 rounded-xl text-sm text-center anim-scale-in"
            style={{background:'rgba(34,197,94,0.1)',border:'1px solid rgba(34,197,94,0.3)',color:'#86efac'}}>
            ✓ Verified! Redirecting…
          </div>
        )}
        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl text-sm text-center anim-scale-in"
            style={{background:'rgba(220,38,38,0.1)',border:'1px solid rgba(220,38,38,0.3)',color:'#fca5a5'}}>
            {error}
          </div>
        )}

        <div className="space-y-3 anim-fade-up-3">
          <button type="submit" disabled={loading || !emailIsValid || otp.join('').length<6 || seconds<=0} className="btn-gold">
            {loading?'Verifying…':'Verify & Continue →'}
          </button>
          <button type="button" disabled={seconds>0 || resendLoading || !emailIsValid}
            onClick={handleResend}
            className="btn-ghost">
            {resendLoading ? 'Resending…' : 'Resend code'}
          </button>
        </div>

        <p className="text-center text-xs mt-4" style={{color:'rgba(197,160,89,0.3)'}}>
          Wrong email?{' '}
          <a href="/registration/register" className="hover:underline" style={{color:'rgba(197,160,89,0.6)'}}>Go back</a>
        </p>
      </form>
    </AuthLayout>
  )
}

// 2. Default export wrapped in a clean root fallback container
export default function VerifyOTPPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#1a0008] flex items-center justify-center text-[#C5A059]">
        Loading Verification Panel...
      </div>
    }>
      <VerifyOTPContent />
    </Suspense>
  )
}