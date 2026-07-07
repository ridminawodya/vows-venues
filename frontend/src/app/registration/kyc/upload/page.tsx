'use client'
import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import AuthLayout from '@/components/layout/AuthLayout'
import api from '@/lib/api'

interface DocFile { name:string; size:string; status:'uploading'|'done' }

export default function KYCUploadPage() {
  const router = useRouter()
  const [docType, setDocType]     = useState('nic')
  const [frontFile, setFrontFile] = useState<DocFile|null>(null)
  const [backFile,  setBackFile]  = useState<DocFile|null>(null)
  const [dob, setDob]             = useState('')
  const [dobError, setDobError]   = useState('')
  const [loading, setLoading]     = useState(false)
  const frontRef = useRef<HTMLInputElement>(null)
  const backRef  = useRef<HTMLInputElement>(null)

  const fmtSize = (b:number) => b < 1048576 ? (b/1024).toFixed(0)+' KB' : (b/1048576).toFixed(1)+' MB'

  const handleFile = (file:File, side:'front'|'back') => {
    const info:DocFile = { name:file.name, size:fmtSize(file.size), status:'uploading' }
    side === 'front' ? setFrontFile(info) : setBackFile(info)
    setTimeout(() => {
      side === 'front'
        ? setFrontFile(f => f ? {...f, status:'done'} : null)
        : setBackFile(f  => f ? {...f, status:'done'} : null)
    }, 1200)
  }

  const docTypes = [
    { value:'nic',      icon:'🪪', label:'NIC',      sides:2 },
    { value:'passport', icon:'📕', label:'Passport', sides:1 },
    { value:'licence',  icon:'🚗', label:'Licence',  sides:2 },
  ]
  const sel = docTypes.find(d => d.value === docType)!

  // Max date = 18 years ago from today
  const maxDob = (() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() - 18)
    return d.toISOString().split('T')[0]
  })()

  const validateAge = (dateStr: string): boolean => {
    if (!dateStr) { setDobError('Date of birth is required'); return false }
    const dobDate = new Date(dateStr)
    const today   = new Date()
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateAge(dob)) return
    if (!frontFile || frontFile.status !== 'done') return
    setLoading(true)
    try {
      // First upload — sends DOB
      await api.post('/auth/kyc/upload/', {
        doc_type:      docType,
        doc_url:       'https://placeholder-s3-url.com/' + frontFile.name,
        side:          'front',
        date_of_birth: dob,
      })
      // Back side if needed
      if (sel.sides === 2 && backFile) {
        await api.post('/auth/kyc/upload/', {
          doc_type: docType,
          doc_url:  'https://placeholder-s3-url.com/' + backFile.name,
          side:     'back',
        })
      }
      router.push('/registration/kyc/upload?submitted=true')
    } catch {
      alert('Upload failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const UploadZone = ({ side, file }: { side:'front'|'back', file:DocFile|null }) => (
    <div className="upload-zone"
      onClick={() => (side==='front'?frontRef:backRef).current?.click()}
      onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if(f) handleFile(f,side) }}
      onDragOver={e => e.preventDefault()}>
      <input ref={side==='front'?frontRef:backRef} type="file" accept="image/*,.pdf" className="hidden"
        onChange={e => { if(e.target.files?.[0]) handleFile(e.target.files[0],side) }}/>
      {file ? (
        <div style={{display:'flex',alignItems:'center',gap:'12px',textAlign:'left'}}>
          <div style={{width:'40px',height:'40px',borderRadius:'10px',flexShrink:0,
            background: file.status==='done'?'rgba(34,197,94,0.1)':'rgba(212,175,55,0.1)',
            display:'flex',alignItems:'center',justifyContent:'center',fontSize:'20px'}}>
            {file.status==='done'?'✅':'⏳'}
          </div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:'13px',fontWeight:500,color:'rgba(253,248,240,0.8)',
              overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{file.name}</div>
            <div style={{fontSize:'11px',color:'rgba(212,175,55,0.4)',marginTop:'2px'}}>
              {file.size} · {file.status==='done'?'Uploaded':'Uploading…'}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div style={{fontSize:'32px',marginBottom:'8px'}}>☁️</div>
          <div style={{fontSize:'13px',fontWeight:500,color:'rgba(212,175,55,0.7)',marginBottom:'4px'}}>
            Upload {side} of {sel.label}
          </div>
          <div style={{fontSize:'11px',color:'rgba(212,175,55,0.35)'}}>Drag & drop or click · JPG PNG PDF · max 5MB</div>
        </>
      )}
    </div>
  )

  return (
    <AuthLayout step={2} quote="Your privacy is sacred — documents stay between you and our team.">
      <div className="anim-fade-up" style={{marginBottom:'20px'}}>
        <div style={{fontSize:'10px',letterSpacing:'0.2em',textTransform:'uppercase',color:'rgba(212,175,55,0.5)',marginBottom:'8px'}}>Step 3 of 3</div>
        <h1 className="display-title cream-text" style={{fontSize:'38px',marginBottom:'6px'}}>
          Verify your <span className="gold-text italic">identity</span>
        </h1>
        <p style={{fontSize:'13px',color:'rgba(253,248,240,0.35)',fontWeight:300}}>Required for matchmaking. Reviewed by our team only.</p>
      </div>

      {/* Security note */}
      <div className="anim-fade-up-1" style={{display:'flex',gap:'10px',padding:'12px 14px',borderRadius:'10px',marginBottom:'20px',
        background:'rgba(212,175,55,0.05)',border:'1px solid rgba(212,175,55,0.15)'}}>
        <span style={{fontSize:'16px',flexShrink:0,marginTop:'1px'}}>🔒</span>
        <p style={{fontSize:'12px',color:'rgba(212,175,55,0.5)',lineHeight:1.6,fontWeight:300}}>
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
            required
            style={{colorScheme:'dark'}}
            onChange={e => {
              setDob(e.target.value)
              if (dobError) validateAge(e.target.value)
            }}
          />
          {dobError && (
            <div style={{marginTop:'6px',fontSize:'12px',color:'#fca5a5',display:'flex',alignItems:'center',gap:'6px'}}>
              ⚠️ {dobError}
            </div>
          )}
          <p style={{fontSize:'11px',color:'rgba(212,175,55,0.3)',marginTop:'4px'}}>
            Must match your identity document · You must be 18 or older
          </p>
        </div>

        {/* ── DOCUMENT TYPE ── */}
        <div className="anim-fade-up-2" style={{marginBottom:'18px'}}>
          <label className="field-label">Document type</label>
          <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'8px'}}>
            {docTypes.map(d => (
              <div key={d.value}
                onClick={() => { setDocType(d.value); setFrontFile(null); setBackFile(null) }}
                className="role-card"
                style={docType===d.value ? {borderColor:'var(--gold)',background:'rgba(212,175,55,0.08)'} : {}}>
                <div style={{fontSize:'22px',marginBottom:'4px'}}>{d.icon}</div>
                <div style={{fontSize:'12px',color:docType===d.value?'#D9BC85':'rgba(212,175,55,0.45)'}}>{d.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── UPLOAD ZONES ── */}
        <div className="anim-fade-up-3" style={{display:'flex',flexDirection:'column',gap:'10px',marginBottom:'20px'}}>
          <UploadZone side="front" file={frontFile}/>
          {sel.sides === 2 && <UploadZone side="back" file={backFile}/>}
        </div>

        {/* ── SUBMIT ── */}
        <div className="anim-fade-up-4">
          <button
            type="submit"
            disabled={
              loading || !dob || !!dobError ||
              !frontFile || frontFile.status !== 'done' ||
              (sel.sides === 2 && (!backFile || backFile.status !== 'done'))
            }
            className="btn-gold"
            style={{marginBottom:'10px'}}>
            {loading ? 'Submitting…' : 'Submit for Review →'}
          </button>
          <p style={{textAlign:'center',fontSize:'11px',color:'rgba(212,175,55,0.3)'}}>Our team reviews within 24 hours</p>
        </div>

      </form>
    </AuthLayout>
  )
}
