'use client'
import { useState, useRef, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import AuthLayout from '@/components/layout/AuthLayout'
import apiInstance from '@/lib/api'

interface DocFile { file: File; name:string; size:string; status:'ready'|'uploading'|'done'|'error'; progress:number; errorMsg?:string }

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf']
const ALLOWED_EXT   = ['.jpg', '.jpeg', '.png', '.pdf']

function KYCUploadContent() {
  const router = useRouter()
  const params = useSearchParams()
  const next = params.get('next')
  const isVendor = params.get('role') === 'vendor'
  // Registration flows that auto-login just to authenticate this upload
  // step set requireSignIn=1 — they log the account out again below and
  // send the user through a real (pre-filled) sign-in before the
  // pending-review dashboard, instead of staying silently logged in.
  const requireSignIn = isVendor || params.get('requireSignIn') === '1'
  const [docType, setDocType]     = useState('nic')
  const [frontFile, setFrontFile] = useState<DocFile|null>(null)
  const [backFile,  setBackFile]  = useState<DocFile|null>(null)
  const [frontError, setFrontError] = useState('')
  const [backError,  setBackError]  = useState('')
  const [licenseFile, setLicenseFile]   = useState<DocFile|null>(null)
  const [licenseError, setLicenseError] = useState('')
  const [dob, setDob]             = useState('')
  const [dobError, setDobError]   = useState('')
  const [loading, setLoading]     = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const frontRef   = useRef<HTMLInputElement>(null)
  const backRef    = useRef<HTMLInputElement>(null)
  const licenseRef = useRef<HTMLInputElement>(null)

  const fmtSize = (b:number) => b < 1048576 ? (b/1024).toFixed(0)+' KB' : (b/1048576).toFixed(1)+' MB'

  // Returns an error message, or '' if the file is valid
  const validateFile = (file: File): string => {
    const ext = '.' + (file.name.split('.').pop()?.toLowerCase() || '')
    const typeOk = ALLOWED_TYPES.includes(file.type) || ALLOWED_EXT.includes(ext)
    if (!typeOk) return 'Only JPG, PNG or PDF files are allowed'
    if (file.size > MAX_FILE_SIZE) return 'File size must be under 5MB'
    if (file.size === 0) return 'File appears to be empty'
    return ''
  }

  const handleFile = (file:File, side:'front'|'back'|'license') => {
    const err = validateFile(file)
    if (err) {
      if (side === 'front') { setFrontError(err); setFrontFile(null) }
      else if (side === 'back') { setBackError(err); setBackFile(null) }
      else { setLicenseError(err); setLicenseFile(null) }
      // reset the input so re-selecting the same bad file re-triggers onChange
      if (side === 'front'   && frontRef.current)   frontRef.current.value   = ''
      if (side === 'back'    && backRef.current)    backRef.current.value    = ''
      if (side === 'license' && licenseRef.current) licenseRef.current.value = ''
      return
    }
    if (side === 'front') setFrontError('')
    else if (side === 'back') setBackError('')
    else setLicenseError('')

    const info:DocFile = { file, name:file.name, size:fmtSize(file.size), status:'ready', progress:0 }
    if (side === 'front') setFrontFile(info)
    else if (side === 'back') setBackFile(info)
    else setLicenseFile(info)
  }

  const docTypes = [
    { value:'nic',            icon:'🪪', label:'NIC',            sides:2 },
    { value:'passport',       icon:'📕', label:'Passport',       sides:1 },
    { value:'driver_license', icon:'🚗', label:'Driver License', sides:2 },
  ]
  const sel = docTypes.find(d => d.value === docType)!

  // Max date = 18 years ago from today
  const maxDob = (() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() - 18)
    return d.toISOString().split('T')[0]
  })()

  // Min date = a sane lower bound (120 years ago) so people can't pick absurd dates
  const minDob = (() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() - 120)
    return d.toISOString().split('T')[0]
  })()

  const validateAge = (dateStr: string): boolean => {
    if (!dateStr) { setDobError('Date of birth is required'); return false }
    const dobDate = new Date(dateStr)
    if (isNaN(dobDate.getTime())) { setDobError('Please enter a valid date'); return false }
    const today   = new Date()
    if (dobDate > today) { setDobError('Date of birth cannot be in the future'); return false }
    if (dobDate < new Date(minDob)) { setDobError('Please enter a valid date of birth'); return false }
    let age = today.getFullYear() - dobDate.getFullYear()
    const m = today.getMonth() - dobDate.getMonth()
    if (m < 0 || (m === 0 && today.getDate() < dobDate.getDate())) age--
    if (age < 18) {
      setDobError('You must be at least 18 years old to register.')
      return false
    }
    setDobError('')
    return true
  }

  const uploadSide = async (docFile: DocFile, side: 'front'|'back'|'license', includeDob: boolean) => {
    const setter = side === 'front' ? setFrontFile : side === 'back' ? setBackFile : setLicenseFile
    setter(f => f ? { ...f, status: 'uploading', progress: 0 } : null)

    const form = new FormData()
    form.append('doc_type', side === 'license' ? 'business_license' : docType)
    form.append('side', side === 'license' ? 'front' : side)
    form.append('document', docFile.file)
    if (includeDob) form.append('date_of_birth', dob)

    try {
      await apiInstance.post('/auth/kyc/upload/', form, {
        // The axios instance sets a default JSON Content-Type header — clear
        // it per-request so axios/the browser can set the real
        // multipart/form-data boundary for this FormData body instead.
        headers: { 'Content-Type': undefined },
        onUploadProgress: (evt) => {
          const pct = evt.total ? Math.round((evt.loaded / evt.total) * 100) : 0
          setter(f => f ? { ...f, progress: pct } : null)
        },
      })
      setter(f => f ? { ...f, status: 'done', progress: 100 } : null)
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Upload failed'
      setter(f => f ? { ...f, status: 'error', errorMsg: msg } : null)
      throw new Error(msg)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError('')
    if (!validateAge(dob)) return
    if (!frontFile || frontError) {
      setSubmitError(`Please upload a valid front ${sel.label} image before submitting.`)
      return
    }
    if (sel.sides === 2 && (!backFile || backError)) {
      setSubmitError(`Please upload a valid back ${sel.label} image before submitting.`)
      return
    }
    if (isVendor && (!licenseFile || licenseError)) {
      setSubmitError('Please upload your Business License before submitting.')
      return
    }
    setLoading(true)
    try {
      // Skip sides that already uploaded successfully on a prior attempt —
      // retrying a failed submission shouldn't re-send documents that are
      // already 'done' (wastes the hourly upload-rate budget and creates
      // duplicate pending KYCDocument rows on the backend).
      if (frontFile.status !== 'done') await uploadSide(frontFile, 'front', true)
      if (sel.sides === 2 && backFile && backFile.status !== 'done') {
        await uploadSide(backFile, 'back', false)
      }
      if (isVendor && licenseFile && licenseFile.status !== 'done') {
        await uploadSide(licenseFile, 'license', false)
      }
      // Show in-page confirmation instead of navigating away —
      // the account is now pending subadmin review, not yet usable.
      if (requireSignIn) {
        // Log out the session that was only kept alive to authenticate the
        // uploads above — the user now has to actually sign in (see the
        // "Continue" handler below) before landing on the pending-review
        // dashboard, rather than staying silently logged in.
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
      }
      setSubmitted(true)
    } catch (err: any) {
      setSubmitError(err?.message || 'Upload failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const UploadZone = ({ side, file, error, label }: { side:'front'|'back'|'license', file:DocFile|null, error:string, label?:string }) => {
    const ref = side === 'front' ? frontRef : side === 'back' ? backRef : licenseRef
    return (
    <div>
      <div className="upload-zone"
        onClick={() => ref.current?.click()}
        onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if(f) handleFile(f,side) }}
        onDragOver={e => e.preventDefault()}>
        <input ref={ref} type="file" accept="image/jpeg,image/png,application/pdf" className="hidden"
          onChange={e => { if(e.target.files?.[0]) handleFile(e.target.files[0],side) }}/>
        {file ? (
          <div style={{display:'flex',alignItems:'center',gap:'12px',textAlign:'left'}}>
            <div style={{width:'40px',height:'40px',borderRadius:'10px',flexShrink:0,
              background: file.status==='done'?'rgba(93,107,82,0.1)':file.status==='error'?'rgba(220,38,38,0.1)':'rgba(198,161,91,0.1)',
              display:'flex',alignItems:'center',justifyContent:'center',fontSize:'20px'}}>
              {file.status==='done'?'✅':file.status==='uploading'?'⏳':file.status==='error'?'❌':'📄'}
            </div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:'13px',fontWeight:500,color:'rgba(46,43,43,0.8)',
                overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{file.name}</div>
              <div style={{fontSize:'11px',color: file.status==='error'?'#dc2626':'rgba(198,161,91,0.4)',marginTop:'2px'}}>
                {file.status==='done' ? `${file.size} · Uploaded`
                  : file.status==='uploading' ? `${file.size} · Uploading… ${file.progress}%`
                  : file.status==='error' ? (file.errorMsg ? `${file.errorMsg} · click to retry` : 'Upload failed · click to retry')
                  : `${file.size} · Ready to submit`}
              </div>
              {file.status==='uploading' && (
                <div style={{height:'3px',borderRadius:'99px',background:'rgba(198,161,91,0.15)',marginTop:'6px',overflow:'hidden'}}>
                  <div style={{height:'100%',width:`${file.progress}%`,background:'var(--gold)',transition:'width 0.2s'}}/>
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            <div style={{fontSize:'32px',marginBottom:'8px'}}>☁️</div>
            <div style={{fontSize:'13px',fontWeight:500,color:'rgba(198,161,91,0.7)',marginBottom:'4px'}}>
              {label || `Upload ${side} of ${sel.label}`}
            </div>
            <div style={{fontSize:'11px',color:'rgba(198,161,91,0.35)'}}>Drag & drop or click · JPG PNG PDF · max 5MB</div>
          </>
        )}
      </div>
      {error && (
        <div style={{marginTop:'6px',fontSize:'12px',color:'#fca5a5',display:'flex',alignItems:'center',gap:'6px'}}>
          ⚠️ {error}
        </div>
      )}
    </div>
    )
  }

  // ── SUBMITTED / PENDING REVIEW STATE ──
  if (submitted) {
    const steps = [
      { label: 'Profile created',     done: true  },
      { label: 'Documents uploaded',  done: true  },
      { label: 'Under review by our team', done: false, active: true },
      { label: 'Account approved & ready to sign in', done: false },
    ]

    return (
      <AuthLayout step={3} quote="Almost there — our team just needs to verify a few details.">
        <div className="anim-fade-up" style={{textAlign:'center', padding:'8px 0 4px'}}>
          <div style={{
            width:'64px', height:'64px', borderRadius:'50%', margin:'0 auto 20px',
            background:'rgba(93,107,82,0.12)', border:'1px solid rgba(93,107,82,0.35)',
            display:'flex', alignItems:'center', justifyContent:'center', fontSize:'30px'
          }}>
            ✅
          </div>
          <h1 className="display-title cream-text" style={{fontSize:'32px', marginBottom:'8px'}}>
            Submitted for <span className="gold-text italic">review</span>
          </h1>
          <p style={{fontSize:'13px', color:'rgba(46,43,43,0.5)', fontWeight:300, lineHeight:1.7, maxWidth:'420px', margin:'0 auto'}}>
            Thanks — your profile and identity documents have been received.
            Our verification team reviews new accounts within <strong style={{color:'rgba(217,188,133,0.9)', fontWeight:500}}>24 hours</strong>.
          </p>
        </div>

        {/* Status stepper */}
        <div className="anim-fade-up-1" style={{
          margin:'26px 0', padding:'18px 16px', borderRadius:'12px',
          background:'rgba(198,161,91,0.05)', border:'1px solid rgba(198,161,91,0.15)'
        }}>
          {steps.map((s, i) => (
            <div key={s.label} style={{display:'flex', alignItems:'flex-start', gap:'12px', position:'relative'}}>
              <div style={{display:'flex', flexDirection:'column', alignItems:'center'}}>
                <div style={{
                  width:'22px', height:'22px', borderRadius:'50%', flexShrink:0,
                  display:'flex', alignItems:'center', justifyContent:'center', fontSize:'11px', fontWeight:600,
                  background: s.done ? 'rgba(93,107,82,0.2)' : s.active ? 'rgba(198,161,91,0.2)' : 'rgba(46,43,43,0.06)',
                  border: s.done ? '1px solid rgba(93,107,82,0.5)' : s.active ? '1px solid rgba(198,161,91,0.6)' : '1px solid rgba(46,43,43,0.15)',
                  color: s.done ? '#5D6B52' : s.active ? '#D8BE84' : 'rgba(46,43,43,0.3)',
                }}>
                  {s.done ? '✓' : i + 1}
                </div>
                {i < steps.length - 1 && (
                  <div style={{width:'1px', height:'28px', background: s.done ? 'rgba(93,107,82,0.35)' : 'rgba(46,43,43,0.12)'}} />
                )}
              </div>
              <div style={{paddingBottom:'22px'}}>
                <div style={{
                  fontSize:'13px', fontWeight: s.active ? 600 : 500,
                  color: s.done ? 'rgba(46,43,43,0.75)' : s.active ? '#D8BE84' : 'rgba(46,43,43,0.35)',
                }}>
                  {s.label}
                </div>
                {s.active && (
                  <div style={{fontSize:'11px', color:'rgba(198,161,91,0.45)', marginTop:'3px'}}>
                    A verification specialist is checking your details now
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="anim-fade-up-3">
          <button type="button" className="btn-gold" style={{marginBottom:'10px'}}
            onClick={() => {
              if (requireSignIn) {
                const email = sessionStorage.getItem('vv_pending_login_email') || ''
                router.push(`/registration/login?email=${encodeURIComponent(email)}&next=${encodeURIComponent(next || '/')}`)
                return
              }
              router.push(next || '/')
            }}>
            {requireSignIn ? 'Sign In to Continue →' : next ? 'Continue →' : 'Return to Homepage →'}
          </button>
          <p style={{textAlign:'center', fontSize:'11px', color:'rgba(198,161,91,0.3)'}}>
            Need help? Contact vowsvenueslaviola@gmail.com
          </p>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout step={2} quote="Your privacy is sacred — documents stay between you and our team.">
      <div className="anim-fade-up" style={{marginBottom:'20px'}}>
        <div style={{fontSize:'10px',letterSpacing:'0.2em',textTransform:'uppercase',color:'rgba(198,161,91,0.5)',marginBottom:'8px'}}>Step 3 of 3</div>
        <h1 className="display-title cream-text" style={{fontSize:'38px',marginBottom:'6px'}}>
          Verify your <span className="gold-text italic">identity</span>
        </h1>
        <p style={{fontSize:'13px',color:'rgba(46,43,43,0.35)',fontWeight:300}}>Required for matchmaking. Reviewed by our team only.</p>
      </div>

      {/* Security note */}
      <div className="anim-fade-up-1" style={{display:'flex',gap:'10px',padding:'12px 14px',borderRadius:'10px',marginBottom:'20px',
        background:'rgba(198,161,91,0.05)',border:'1px solid rgba(198,161,91,0.15)'}}>
        <span style={{fontSize:'16px',flexShrink:0,marginTop:'1px'}}>🔒</span>
        <p style={{fontSize:'12px',color:'rgba(198,161,91,0.5)',lineHeight:1.6,fontWeight:300}}>
          Documents are encrypted and stored securely. Never shared without your explicit consent.
        </p>
      </div>

      <form onSubmit={handleSubmit}>

        {/* ── DATE OF BIRTH ── */}
        <div className="anim-fade-up-1" style={{marginBottom:'20px'}}>
          <label className="field-label">
            Date of birth <span style={{color:'rgba(220,38,38,0.7)'}}>*</span>
          </label>
          <input
            type="date"
            className="vv-input"
            value={dob}
            max={maxDob}
            min={minDob}
            required
            style={{colorScheme:'light'}}
            onChange={e => {
              setDob(e.target.value)
              if (dobError) validateAge(e.target.value)
            }}
            onBlur={e => validateAge(e.target.value)}
          />
          {dobError && (
            <div style={{marginTop:'6px',fontSize:'12px',color:'#fca5a5',display:'flex',alignItems:'center',gap:'6px'}}>
              ⚠️ {dobError}
            </div>
          )}
          <p style={{fontSize:'11px',color:'rgba(198,161,91,0.3)',marginTop:'4px'}}>
            Must match your identity document · You must be 18 or older
          </p>
        </div>

        {/* ── DOCUMENT TYPE ── */}
        <div className="anim-fade-up-2" style={{marginBottom:'18px'}}>
          <label className="field-label">Document type</label>
          <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'8px'}}>
            {docTypes.map(d => (
              <div key={d.value}
                onClick={() => { setDocType(d.value); setFrontFile(null); setBackFile(null); setFrontError(''); setBackError('') }}
                className="role-card"
                style={docType===d.value ? {borderColor:'var(--gold)',background:'rgba(198,161,91,0.08)'} : {}}>
                <div style={{fontSize:'22px',marginBottom:'4px'}}>{d.icon}</div>
                <div style={{fontSize:'12px',color:docType===d.value?'#D8BE84':'rgba(198,161,91,0.45)'}}>{d.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── UPLOAD ZONES ── */}
        <div className="anim-fade-up-3" style={{display:'flex',flexDirection:'column',gap:'10px',marginBottom:'20px'}}>
          <UploadZone side="front" file={frontFile} error={frontError}/>
          {sel.sides === 2 && <UploadZone side="back" file={backFile} error={backError}/>}
        </div>

        {/* ── BUSINESS LICENSE (vendors only, compulsory) ── */}
        {isVendor && (
          <div className="anim-fade-up-3" style={{marginBottom:'20px'}}>
            <label className="field-label">
              Business license <span style={{color:'rgba(220,38,38,0.7)'}}>*</span>
            </label>
            <p style={{fontSize:'11px',color:'rgba(198,161,91,0.4)',marginBottom:'8px'}}>
              Required to verify your business is legally registered
            </p>
            <UploadZone side="license" file={licenseFile} error={licenseError} label="Upload your Business License"/>
          </div>
        )}

        {submitError && (
          <div className="anim-fade-up-3" style={{marginBottom:'16px',padding:'12px 14px',borderRadius:'10px',fontSize:'12px',color:'#fca5a5',
            background:'rgba(220,38,38,0.08)',border:'1px solid rgba(220,38,38,0.2)'}}>
            ⚠️ {submitError}
          </div>
        )}

        {/* ── SUBMIT ── */}
        <div className="anim-fade-up-4">
          <button
            type="submit"
            disabled={
              loading || !dob || !!dobError ||
              !frontFile || !!frontError ||
              (sel.sides === 2 && (!backFile || !!backError)) ||
              (isVendor && (!licenseFile || !!licenseError))
            }
            className="btn-gold"
            style={{marginBottom:'10px'}}>
            {loading ? 'Submitting…' : 'Submit for Review →'}
          </button>
          <p style={{textAlign:'center',fontSize:'11px',color:'rgba(198,161,91,0.3)'}}>Our team reviews within 24 hours</p>
        </div>

      </form>
    </AuthLayout>
  )
}

export default function KYCUploadPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#FCFBF7] flex items-center justify-center text-[#C6A15B]">
        Loading…
      </div>
    }>
      <KYCUploadContent />
    </Suspense>
  )
}
