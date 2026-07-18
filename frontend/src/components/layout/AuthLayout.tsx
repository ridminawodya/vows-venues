'use client'
import { useEffect, useRef, useState } from 'react'
import Logo from './Logo' // Importing your dedicated Logo component

interface AuthLayoutProps {
  children: React.ReactNode
  step?: number
  quote?: string
}

const steps = ['Create account', 'Complete Profile', 'KYC docs']

const LANGS: Record<string, Record<string, string>> = {
  EN: {
    step1: 'Create account', step2: 'Verify email', step3: 'KYC docs',
    trusted: 'Trusted by Sri Lankan Families',
    matches: '2,400+ Matches', services: '11 Services', kyc: 'KYC Verified',
  },
  SI: {
    step1: 'ගිණුම සාදන්න', step2: 'විද්‍යුත් තැපෑල', step3: 'KYC ලේඛන',
    trusted: 'ශ්‍රී ලාංකිකයන් විශ්වාස කරයි',
    matches: '2,400+ ගැළපීම්', services: 'සේවා 11', kyc: 'KYC සත්‍යාපිත',
  },
  TA: {
    step1: 'கணக்கு உருவாக்கு', step2: 'மின்னஞ்சல்', step3: 'KYC ஆவணம்',
    trusted: 'இலங்கை குடும்பங்கள் நம்புகின்றனர்',
    matches: '2,400+ பொருத்தங்கள்', services: '11 சேவைகள்', kyc: 'KYC சரிபார்க்கப்பட்டது',
  },
}

function Particles() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const spawn = () => {
      const p = document.createElement('div')
      p.style.cssText = `position:absolute;border-radius:50%;pointer-events:none;
        left:${Math.random()*100}%;bottom:0;opacity:0;
        width:${1+Math.random()*3}px;height:${1+Math.random()*3}px;
        background:rgba(230,63,136,${0.2+Math.random()*0.5});
        animation:particleFly ${2+Math.random()*4}s ${Math.random()*2}s ease-out forwards`
      el.appendChild(p); setTimeout(()=>p.remove(),7000)
    }
    const id = setInterval(spawn,500); return ()=>clearInterval(id)
  },[])
  return <div ref={ref} className="absolute inset-0 overflow-hidden pointer-events-none"/>
}

export default function AuthLayout({ children, step, quote }: AuthLayoutProps) {
  const [lang, setLang] = useState<'EN'|'SI'|'TA'>('EN')
  const t = LANGS[lang]
  const stepLabels = [t.step1, t.step2, t.step3]

  return (
    <div
      className="vv-bg vv-auth-theme min-h-screen flex items-center justify-center p-4 relative"
      style={{
        background: "radial-gradient(circle at 16% 22%, rgba(255,145,195,0.28) 0%, transparent 30%), radial-gradient(circle at 86% 80%, rgba(230,63,136,0.24) 0%, transparent 33%), radial-gradient(circle at 50% 8%, rgba(255,191,220,0.2) 0%, transparent 28%), linear-gradient(135deg, #fff1f8 0%, #ffd9ea 45%, #ffc6e1 100%)",
      }}
    >
      <div className="pattern-overlay"/>

      {/* ambient blobs */}
      <div className="fixed pointer-events-none" style={{top:'-10%',left:'-10%',width:'500px',height:'500px',borderRadius:'50%',background:'radial-gradient(circle,rgba(255,142,178,0.2) 0%,transparent 70%)',animation:'orbFloat 12s ease-in-out infinite'}}/>
      <div className="fixed pointer-events-none" style={{bottom:'-15%',right:'-10%',width:'600px',height:'600px',borderRadius:'50%',background:'radial-gradient(circle,rgba(230,63,136,0.22) 0%,transparent 70%)',animation:'orbFloat 9s ease-in-out infinite reverse'}}/>

      <div className="relative z-10 w-full max-w-5xl mx-auto">
        <div className="grid lg:grid-cols-[1fr_1.15fr] glass-card overflow-hidden" style={{minHeight:'700px'}}>

          {/* ── LEFT panel ── */}
          <div className="relative flex flex-col items-center justify-between py-14 px-10 overflow-hidden"
            style={{background:'linear-gradient(165deg, rgba(255,206,230,0.92) 0%, rgba(247,172,211,0.9) 45%, rgba(229,133,191,0.88) 100%)'}}>
            <Particles/>
            <div className="gold-corner gold-corner-tl"/><div className="gold-corner gold-corner-bl"/>

            {/* Rotating mandala bg */}
            <div className="absolute inset-0 flex items-center justify-center opacity-[0.025] pointer-events-none" style={{animation:'rotateSlow 80s linear infinite'}}>
              <svg viewBox="0 0 300 300" width="300" height="300">
                <g stroke="#e63f88" strokeWidth="0.5" fill="none">
                  {[...Array(16)].map((_,i)=>(
                    <g key={i} transform={`rotate(${i*22.5} 150 150)`}>
                      <line x1="150" y1="20" x2="150" y2="80"/>
                      <ellipse cx="150" cy="50" rx="4" ry="8"/>
                    </g>
                  ))}
                  {[130,100,70,40].map(r=><circle key={r} cx="150" cy="150" r={r}/>)}
                </g>
              </svg>
            </div>

            {/* Logo Section Refactored to use Component */}
            <div className="relative z-10 text-center">
              <Logo size="lg" />
              <div className="gold-rule w-20 mx-auto mt-4"/>
            </div>

            {/* Quote */}
            <div className="relative z-10 text-center px-2">
              <div style={{color:'rgba(183,40,106,0.25)',fontFamily:"'Cormorant Garamond',serif",fontSize:'80px',lineHeight:'0.5',marginBottom:'10px'}}>"</div>
              <p style={{fontFamily:"'Cormorant Garamond',serif",fontStyle:'italic',color:'rgba(80,24,58,0.72)',fontSize:'19px',lineHeight:'1.65'}}>
                {quote||'Every great love story begins with a single step.'}
              </p>
              <div style={{color:'rgba(183,40,106,0.25)',fontFamily:"'Cormorant Garamond',serif",fontSize:'80px',lineHeight:'0.5',marginTop:'6px',textAlign:'right'}}>"</div>
            </div>

            {/* Stats */}
            <div className="relative z-10 w-full">
              <div className="gold-rule mb-5"/>
              <div className="grid grid-cols-3 gap-1 text-center">
                {[[t.matches,''],[ t.services,''],[ t.kyc,'']].map(([n],i)=>(
                  <div key={i}>
                    <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'18px',
                      background:'linear-gradient(135deg,#cc2d71,#e63f88)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text'}}>{n}</div>
                  </div>
                ))}
              </div>
              <p className="text-center mt-3" style={{fontSize:'10px',letterSpacing:'0.2em',color:'rgba(183,40,106,0.55)',textTransform:'uppercase'}}>{t.trusted}</p>
            </div>
          </div>

          {/* ── RIGHT form panel ── */}
          <div
            className="relative flex flex-col"
            style={{
              background: 'linear-gradient(180deg, rgba(255,246,252,0.95) 0%, rgba(248,224,240,0.96) 100%)',
            }}
          >

            {/* Top bar */}
            <div
              className="flex items-center justify-between px-8 py-4 border-b"
              style={{
                borderColor:'rgba(230,63,136,0.2)',
                background: 'linear-gradient(90deg, rgba(235,121,180,0.22) 0%, rgba(255,230,244,0.25) 100%)',
              }}
            >
              {/* Step indicator */}
              {step!==undefined ? (
                <div className="flex items-center gap-0">
                  {stepLabels.map((s,i)=>(
                    <div key={s} className="flex items-center">
                      <div className="flex flex-col items-center gap-1.5">
                        <div className={`flex items-center justify-center rounded-full font-medium transition-all
                          ${i<step?'step-dot-done':''}
                          ${i===step?'step-dot-active':''}
                          ${i>step?'step-dot-todo':''}`}
                          style={{
                            width:'34px',height:'34px',fontSize:'13px',
                            color: i===step?'#ffffff': i<step?'#fff':'rgba(183,40,106,0.28)',
                            fontFamily:"'Jost',sans-serif",fontWeight: i===step?600:400
                          }}>
                          {i<step?'✓':i+1}
                        </div>
                        <span style={{
                          fontSize:'10px',whiteSpace:'nowrap',fontFamily:"'Jost',sans-serif",fontWeight:400,
                          color: i===step?'#cc2d71': i<step?'rgba(183,40,106,0.72)':'rgba(183,40,106,0.35)'
                        }}>{s}</span>
                      </div>
                      {i<stepLabels.length-1&&(
                        <div className="mb-5 mx-2" style={{width:'28px',height:'1px',background:i<step?'rgba(230,63,136,0.52)':'rgba(230,63,136,0.2)'}}/>
                      )}
                    </div>
                  ))}
                </div>
              ):<div/>}

              {/* Language switcher */}
              <div className="flex gap-0.5 p-1 rounded-full" style={{background:'rgba(230,63,136,0.06)',border:'1px solid rgba(230,63,136,0.2)'}}>
                {(['EN','SI','TA'] as const).map((l,i)=>(
                  <button key={l} onClick={()=>setLang(l)}
                    className="px-3 py-1 rounded-full text-xs transition-all font-body"
                    style={lang===l
                      ? {background:'linear-gradient(135deg,#ff8eb2,#e63f88)',color:'#fff',fontWeight:600}
                      : {color:'rgba(183,40,106,0.55)',cursor:'pointer'}}>
                    {l==='SI'?'සි':l==='TA'?'த':l}
                  </button>
                ))}
              </div>
            </div>

            {/* Form */}
            <div className="flex-1 overflow-y-auto px-8 py-6">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}