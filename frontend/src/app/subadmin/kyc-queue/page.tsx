'use client'
import { useState, useEffect } from 'react'
import api from '@/lib/api'

type Status = 'pending'|'approved'|'rejected'
type Section = 'kyc'|'reported'|'users'|'fraud'

/* ── DATA ── */
const KYC_DATA = [
  { id:1, name:'Nimal Perera',      initials:'NP', role:'Marriage seeker', docType:'NIC',      docs:['NIC_front.jpg','NIC_back.jpg'],                       submitted:'2 hours ago',  status:'pending'  as Status, color:'#C5A059' },
  { id:2, name:'Amali Silva',       initials:'AS', role:'Marriage seeker', docType:'Passport', docs:['Passport_scan.pdf'],                                  submitted:'5 hours ago',  status:'approved' as Status, color:'#5DCAA5' },
  { id:3, name:'Ruwan Jayawardena', initials:'RJ', role:'Service agent',   docType:'NIC',      docs:['NIC_front.jpg','NIC_back.jpg','Business_reg.pdf'],    submitted:'1 day ago',    status:'pending'  as Status, color:'#D9BC85' },
  { id:4, name:'Dilani Fernando',   initials:'DF', role:'Marriage seeker', docType:'NIC',      docs:['NIC_front.jpg','NIC_back.jpg'],                       submitted:'3 hours ago',  status:'rejected' as Status, color:'#E24B4A' },
  { id:5, name:'Kasun Bandara',     initials:'KB', role:'Service agent',   docType:'Licence',  docs:['Licence_front.jpg','Licence_back.jpg'],               submitted:'4 hours ago',  status:'pending'  as Status, color:'#A78BFA' },
  { id:6, name:'Nethmi Rathnayake', initials:'NR', role:'Marriage seeker', docType:'NIC',      docs:['NIC_front.jpg','NIC_back.jpg'],                       submitted:'6 hours ago',  status:'approved' as Status, color:'#F472B6' },
]

const REPORTED_DATA = [
  { id:1, reporter:'Amali Silva',    reported:'Unknown User #4421', reason:'Fake profile — photos appear stolen from social media', time:'1 hour ago',   severity:'high',   status:'under_review' },
  { id:2, reporter:'Kasun Bandara',  reported:'Priya Fernando',     reason:'Harassment through messaging after proposal declined',  time:'3 hours ago',  severity:'high',   status:'under_review' },
  { id:3, reporter:'Nethmi R.',      reported:'Roshan Kumara',      reason:'Providing false information about occupation and income',time:'5 hours ago',  severity:'medium', status:'resolved' },
  { id:4, reporter:'System Auto',    reported:'Anonymous #8820',    reason:'Multiple failed login attempts detected — possible bot', time:'2 hours ago',  severity:'low',    status:'monitoring' },
  { id:5, reporter:'Dilani Fernando',reported:'Service Agent #112', reason:'Quoted price significantly higher than listed amount',  time:'1 day ago',    severity:'medium', status:'resolved' },
]

const USERS_DATA = [
  { id:1,  name:'Nimal Perera',      email:'nimal@email.com',     role:'Marriage seeker', joined:'2026-05-20', status:'active',   kyc:'verified',  lastLogin:'2h ago' },
  { id:2,  name:'Amali Silva',       email:'amali@gmail.com',     role:'Marriage seeker', joined:'2026-05-18', status:'active',   kyc:'verified',  lastLogin:'5h ago' },
  { id:3,  name:'Ruwan Jayawardena', email:'ruwan@biz.lk',        role:'Service agent',   joined:'2026-05-15', status:'active',   kyc:'pending',   lastLogin:'1d ago' },
  { id:4,  name:'Dilani Fernando',   email:'dilani@email.com',    role:'Marriage seeker', joined:'2026-05-22', status:'suspended',kyc:'rejected',  lastLogin:'3d ago' },
  { id:5,  name:'Kasun Bandara',     email:'kasun@photo.lk',      role:'Service agent',   joined:'2026-05-10', status:'active',   kyc:'pending',   lastLogin:'4h ago' },
  { id:6,  name:'Nethmi Rathnayake', email:'nethmi@email.com',    role:'Marriage seeker', joined:'2026-05-25', status:'active',   kyc:'verified',  lastLogin:'1h ago' },
  { id:7,  name:'Priya Fernando',    email:'priya@yahoo.com',     role:'Marriage seeker', joined:'2026-05-12', status:'suspended',kyc:'verified',  lastLogin:'2d ago' },
  { id:8,  name:'Chamara Perera',    email:'chamara@biz.lk',      role:'Service agent',   joined:'2026-04-30', status:'active',   kyc:'verified',  lastLogin:'3h ago' },
]

const FRAUD_DATA = [
  { id:1, type:'Duplicate Account',   user:'Unknown #4421', detail:'Same NIC number used across 3 different profiles', risk:'critical', time:'30 min ago',   action:'auto_flagged' },
  { id:2, type:'Suspicious Login',    user:'Priya Fernando', detail:'Login from 4 different countries within 2 hours', risk:'high',     time:'2 hours ago',  action:'account_locked' },
  { id:3, type:'Photo Mismatch',      user:'Unknown #8820',  detail:'Profile photo reverse-matched to Indian actress',  risk:'high',     time:'3 hours ago',  action:'under_review' },
  { id:4, type:'Payment Anomaly',     user:'Agent #112',     detail:'Refund requested 8 times in 30 days across users', risk:'medium',   time:'5 hours ago',  action:'monitoring' },
  { id:5, type:'Rapid Messaging',     user:'Roshan Kumara',  detail:'1,200+ messages sent in under 10 minutes (bot)',   risk:'medium',   time:'1 day ago',    action:'rate_limited' },
  { id:6, type:'KYC Forgery Attempt', user:'Unknown #2291',  detail:'Photoshopped NIC detected by document scanner',    risk:'critical', time:'6 hours ago',  action:'banned' },
]

const ADMIN = {
  name: 'Min Admin',
  role: 'Sub Admin',
  email: 'minadmin@vowsandvenues.lk',
  phone: '+94 77 456 7890',
  since: 'January 2026',
  avatar: 'SW',
  status: 'online',
  reviewed: 142,
  approved: 118,
  rejected: 24,
}

/* ── HELPERS ── */
const riskColor: Record<string,string> = {
  critical:'rgba(220,38,38,0.9)', high:'rgba(234,88,12,0.9)',
  medium:'rgba(202,138,4,0.9)', low:'rgba(34,197,94,0.8)'
}
const riskBg: Record<string,string> = {
  critical:'rgba(220,38,38,0.1)', high:'rgba(234,88,12,0.1)',
  medium:'rgba(197,160,89,0.1)', low:'rgba(34,197,94,0.08)'
}
const sevColor: Record<string,string> = { high:'rgba(220,38,38,0.9)', medium:'rgba(197,160,89,0.9)', low:'rgba(34,197,94,0.8)' }
const sevBg: Record<string,string>    = { high:'rgba(220,38,38,0.08)', medium:'rgba(197,160,89,0.08)', low:'rgba(34,197,94,0.06)' }

const Pill=({label,color,bg}:{label:string,color:string,bg:string})=>(
  <span style={{fontSize:'10px',fontWeight:600,letterSpacing:'0.08em',textTransform:'uppercase',
    color,background:bg,border:`1px solid ${color}30`,borderRadius:'99px',padding:'2px 10px'}}>
    {label}
  </span>
)

export default function SubAdminPage() {
  const [section, setSection] = useState<Section>('kyc')
  const [kyc, setKyc]         = useState<any[]>([])
const [loadingKyc, setLoadingKyc] = useState(true)

useEffect(() => {
  const fetchQueue = async () => {
    try {
      const res = await api.get('/api/auth/kyc/queue/')
      const mapped = res.data.map((doc: any) => ({
        id: doc.id,
        name: doc.user_name,
        initials: doc.user_name.split(' ').map((n: string) => n[0]).join('').slice(0,2).toUpperCase(),
        role: doc.user_role === 'seeker' ? 'Marriage seeker' : doc.user_role === 'agent' ? 'Service agent' : doc.user_role,
        docType: doc.doc_type.toUpperCase(),
        docs: [doc.doc_type + '_' + doc.side + '.jpg'],
        submitted: new Date(doc.submitted_at).toLocaleString(),
        status: doc.status,
        color: '#C5A059',
      }))
      setKyc(mapped)
    } catch (err) {
      console.error('Failed to fetch KYC queue', err)
    } finally {
      setLoadingKyc(false)
    }
  }
  fetchQueue()
}, [])
  const [kycFilter, setKycFilter] = useState<'all'|Status>('all')
  const [expanded, setExpanded]   = useState<number|null>(null)
  const [userSearch, setUserSearch] = useState('')
  const [showProfile, setShowProfile] = useState(false)

  const counts = {
    kyc:      kyc.filter(e=>e.status==='pending').length,
    reported: REPORTED_DATA.filter(e=>e.status==='under_review').length,
    users:    USERS_DATA.filter(e=>e.status==='suspended').length,
    fraud:    FRAUD_DATA.filter(e=>e.risk==='critical').length,
  }

  const nav = [
    { id:'kyc'      as Section, icon:'🪪', label:'KYC Queue',     badge:counts.kyc },
    { id:'reported' as Section, icon:'🚩', label:'Reported Users', badge:counts.reported },
    { id:'users'    as Section, icon:'👥', label:'All Users',      badge:counts.users },
    { id:'fraud'    as Section, icon:'⚠️', label:'Fraud Monitor',  badge:counts.fraud },
  ]

  const visibleKyc = kyc.filter(e=>kycFilter==='all'||e.status===kycFilter)
  const visibleUsers = USERS_DATA.filter(u=>
    u.name.toLowerCase().includes(userSearch.toLowerCase())||
    u.email.toLowerCase().includes(userSearch.toLowerCase())
  )

  const kycCounts = { all:kyc.length, pending:kyc.filter(e=>e.status==='pending').length,
    approved:kyc.filter(e=>e.status==='approved').length, rejected:kyc.filter(e=>e.status==='rejected').length }

  return (
    <div style={{minHeight:'100vh',background:'linear-gradient(135deg,#0d0000 0%,#1a0000 50%,#0d0000 100%)',display:'flex',fontFamily:"'Jost',sans-serif"}}>
      <div className="pattern-overlay"/>

      {/* ── SIDEBAR ── */}
      <aside style={{width:'220px',background:'rgba(0,0,0,0.6)',backdropFilter:'blur(20px)',
        borderRight:'1px solid rgba(197,160,89,0.12)',display:'flex',flexDirection:'column',
        padding:'24px 12px',gap:'4px',flexShrink:0,position:'relative',zIndex:10}}>

        {/* Logo */}
        <div style={{padding:'0 8px 20px',marginBottom:'4px',borderBottom:'1px solid rgba(197,160,89,0.1)'}}>
          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'22px',fontWeight:300,
            background:'linear-gradient(135deg,#C5A059,#D9BC85)',WebkitBackgroundClip:'text',
            WebkitTextFillColor:'transparent',backgroundClip:'text'}}>V&amp;V</div>
          <div style={{fontSize:'9px',letterSpacing:'0.2em',color:'rgba(197,160,89,0.4)',textTransform:'uppercase',marginTop:'2px'}}>Sub Admin</div>
        </div>

        {/* Nav */}
        {nav.map(item=>(
          <button key={item.id} onClick={()=>setSection(item.id)}
            className="sidebar-item" style={{border:'none',background:'none',width:'100%',textAlign:'left',
              ...(section===item.id ? {
                background:'linear-gradient(135deg,rgba(197,160,89,0.12),rgba(197,160,89,0.04))',
                color:'#D9BC85',border:'1px solid rgba(197,160,89,0.2)',borderRadius:'10px'
              } : {})}}>
            <span style={{fontSize:'16px'}}>{item.icon}</span>
            <span style={{flex:1}}>{item.label}</span>
            {item.badge>0&&(
              <span style={{fontSize:'10px',fontWeight:600,padding:'1px 7px',borderRadius:'99px',
                background:'rgba(220,38,38,0.8)',color:'#fff'}}>{item.badge}</span>
            )}
          </button>
        ))}

        {/* Profile at bottom */}
        <div style={{marginTop:'auto',paddingTop:'16px',borderTop:'1px solid rgba(197,160,89,0.1)'}}>
          <button onClick={()=>setShowProfile(!showProfile)}
            style={{width:'100%',background:'none',border:'none',cursor:'pointer',
              display:'flex',alignItems:'center',gap:'10px',padding:'8px',
              borderRadius:'10px',transition:'background 0.2s'}}
            onMouseEnter={e=>(e.currentTarget.style.background='rgba(197,160,89,0.06)')}
            onMouseLeave={e=>(e.currentTarget.style.background='none')}>
            <div style={{width:'36px',height:'36px',borderRadius:'50%',flexShrink:0,
              background:'linear-gradient(135deg,#660019,#A0002A)',
              display:'flex',alignItems:'center',justifyContent:'center',
              fontSize:'12px',fontWeight:600,color:'#C5A059',
              boxShadow:'0 0 12px rgba(128,0,32,0.4)'}}>
              {ADMIN.avatar}
            </div>
            <div style={{textAlign:'left',flex:1,minWidth:0}}>
              <div style={{fontSize:'12px',fontWeight:500,color:'rgba(197,160,89,0.8)',
                overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{ADMIN.name.split(' ')[0]}</div>
              <div style={{fontSize:'10px',color:'rgba(197,160,89,0.35)',display:'flex',alignItems:'center',gap:'4px'}}>
                <span style={{width:'5px',height:'5px',borderRadius:'50%',background:'#4ade80',display:'inline-block'}}/>
                Online
              </div>
            </div>
          </button>

          {/* Profile dropdown */}
          {showProfile&&(
            <div style={{position:'absolute',bottom:'90px',left:'12px',right:'12px',
              background:'rgba(13,0,4,0.95)',backdropFilter:'blur(20px)',
              border:'1px solid rgba(197,160,89,0.2)',borderRadius:'14px',padding:'16px',zIndex:100,
              boxShadow:'0 20px 60px rgba(0,0,0,0.8)'}}>
              <div style={{textAlign:'center',marginBottom:'14px'}}>
                <div style={{width:'56px',height:'56px',borderRadius:'50%',margin:'0 auto 8px',
                  background:'linear-gradient(135deg,#660019,#A0002A)',
                  display:'flex',alignItems:'center',justifyContent:'center',
                  fontSize:'20px',fontWeight:600,color:'#C5A059',
                  boxShadow:'0 0 20px rgba(128,0,32,0.5)'}}>
                  {ADMIN.avatar}
                </div>
                <div style={{fontSize:'14px',fontWeight:500,color:'#D9BC85'}}>{ADMIN.name}</div>
                <div style={{fontSize:'11px',color:'rgba(197,160,89,0.45)',marginTop:'2px'}}>{ADMIN.role}</div>
              </div>
              <div className="gold-rule" style={{marginBottom:'12px'}}/>
              {[
                ['✉', ADMIN.email],['📱', ADMIN.phone],['📅','Since '+ADMIN.since],
              ].map(([ic,val])=>(
                <div key={val} style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'7px'}}>
                  <span style={{fontSize:'12px'}}>{ic}</span>
                  <span style={{fontSize:'11px',color:'rgba(197,160,89,0.55)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{val}</span>
                </div>
              ))}
              <div className="gold-rule" style={{margin:'12px 0 10px'}}/>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:'6px',textAlign:'center'}}>
                {[['Reviewed',ADMIN.reviewed],['Approved',ADMIN.approved],['Rejected',ADMIN.rejected]].map(([l,v])=>(
                  <div key={String(l)} style={{background:'rgba(197,160,89,0.05)',borderRadius:'8px',padding:'6px 2px',border:'1px solid rgba(197,160,89,0.1)'}}>
                    <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'18px',
                      background:'linear-gradient(135deg,#C5A059,#D9BC85)',WebkitBackgroundClip:'text',
                      WebkitTextFillColor:'transparent',backgroundClip:'text'}}>{v}</div>
                    <div style={{fontSize:'9px',color:'rgba(197,160,89,0.35)',letterSpacing:'0.05em'}}>{l}</div>
                  </div>
                ))}
              </div>
              <button onClick={()=>setShowProfile(false)} style={{width:'100%',marginTop:'10px',
                padding:'7px',borderRadius:'8px',background:'rgba(128,0,32,0.3)',
                border:'1px solid rgba(128,0,32,0.4)',color:'rgba(197,160,89,0.6)',
                fontSize:'11px',cursor:'pointer',fontFamily:"'Jost',sans-serif"}}>
                Close
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden',position:'relative',zIndex:5}}>

        {/* Header */}
        <header style={{padding:'18px 28px',borderBottom:'1px solid rgba(197,160,89,0.1)',
          background:'rgba(0,0,0,0.3)',backdropFilter:'blur(10px)',
          display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0}}>
          <div>
            <h1 style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'26px',fontWeight:400,
              background:'linear-gradient(135deg,#C5A059,#D9BC85)',WebkitBackgroundClip:'text',
              WebkitTextFillColor:'transparent',backgroundClip:'text',lineHeight:1.2}}>
              {section==='kyc'&&'KYC Review Queue'}
              {section==='reported'&&'Reported Users'}
              {section==='users'&&'All Users'}
              {section==='fraud'&&'Fraud Monitor'}
            </h1>
            <p style={{fontSize:'12px',color:'rgba(197,160,89,0.35)',marginTop:'2px',fontWeight:300}}>
              {section==='kyc'&&'Review and verify identity documents'}
              {section==='reported'&&'Investigate flagged profiles and incidents'}
              {section==='users'&&'Manage all registered users and their roles'}
              {section==='fraud'&&'Monitor and action suspicious system activity'}
            </p>
          </div>
          {/* Right controls */}
          {section==='users'&&(
            <div style={{position:'relative'}}>
              <input value={userSearch} onChange={e=>setUserSearch(e.target.value)}
                placeholder="Search users…"
                style={{height:'38px',paddingLeft:'36px',paddingRight:'14px',width:'220px',
                  background:'rgba(197,160,89,0.06)',border:'1px solid rgba(197,160,89,0.15)',
                  borderRadius:'10px',color:'rgba(197,160,89,0.8)',fontSize:'13px',
                  fontFamily:"'Jost',sans-serif",outline:'none'}}/>
              <span style={{position:'absolute',left:'12px',top:'50%',transform:'translateY(-50%)',
                color:'rgba(197,160,89,0.4)',fontSize:'14px'}}>🔍</span>
            </div>
          )}
        </header>

        <div style={{flex:1,overflow:'auto',padding:'20px 28px'}}>

          {/* ════ KYC SECTION ════ */}
          {section==='kyc'&&(<>
            {/* Summary cards */}
            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'12px',marginBottom:'20px'}}>
              {[['All',kycCounts.all,'rgba(197,160,89,0.7)'],['Pending',kycCounts.pending,'rgba(234,88,12,0.8)'],
                ['Approved',kycCounts.approved,'rgba(34,197,94,0.7)'],['Rejected',kycCounts.rejected,'rgba(220,38,38,0.7)']].map(([l,v,c])=>(
                <div key={String(l)} style={{background:'rgba(197,160,89,0.04)',border:'1px solid rgba(197,160,89,0.1)',
                  borderRadius:'12px',padding:'14px 16px',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                  <span style={{fontSize:'12px',color:'rgba(197,160,89,0.4)',fontWeight:400}}>{l}</span>
                  <span style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'26px',color:String(c),fontWeight:300}}>{v}</span>
                </div>
              ))}
            </div>

            {/* Filter tabs */}
            <div style={{display:'flex',gap:'8px',marginBottom:'16px'}}>
              {(['all','pending','approved','rejected'] as const).map(f=>(
                <button key={f} onClick={()=>setKycFilter(f)}
                  style={{padding:'5px 14px',borderRadius:'99px',fontSize:'12px',cursor:'pointer',
                    fontFamily:"'Jost',sans-serif",transition:'all 0.2s',
                    background:kycFilter===f?'linear-gradient(135deg,#660019,#A0002A)':'rgba(197,160,89,0.06)',
                    color:kycFilter===f?'#C5A059':'rgba(197,160,89,0.4)',
                    boxShadow:kycFilter===f?'0 4px 12px rgba(128,0,32,0.3)':'none',
                    border:kycFilter===f?'none':'1px solid rgba(197,160,89,0.12)'}}>
                  {f.charAt(0).toUpperCase()+f.slice(1)} ({kycCounts[f]})
                </button>
              ))}
            </div>

            <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
              {visibleKyc.map(entry=>(
                <div key={entry.id} onClick={()=>setExpanded(expanded===entry.id?null:entry.id)}
                  style={{background:'rgba(197,160,89,0.03)',border:`1px solid ${expanded===entry.id?'rgba(197,160,89,0.3)':'rgba(197,160,89,0.1)'}`,
                    borderRadius:'14px',overflow:'hidden',cursor:'pointer',transition:'all 0.2s',
                    boxShadow:expanded===entry.id?'0 0 24px rgba(197,160,89,0.08)':'none'}}>
                  <div style={{padding:'14px 18px',display:'flex',alignItems:'center',gap:'12px'}}>
                    <div style={{width:'40px',height:'40px',borderRadius:'50%',flexShrink:0,
                      display:'flex',alignItems:'center',justifyContent:'center',
                      background:`${entry.color}18`,border:`1px solid ${entry.color}40`,
                      fontSize:'13px',fontWeight:600,color:entry.color}}>{entry.initials}</div>
                    <div style={{flex:1}}>
                      <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                        <span style={{fontSize:'14px',fontWeight:500,color:'rgba(253,248,240,0.85)'}}>{entry.name}</span>
                        <Pill label={entry.status}
                          color={entry.status==='approved'?'rgba(34,197,94,0.9)':entry.status==='rejected'?'rgba(220,38,38,0.9)':'rgba(197,160,89,0.8)'}
                          bg={entry.status==='approved'?'rgba(34,197,94,0.08)':entry.status==='rejected'?'rgba(220,38,38,0.08)':'rgba(197,160,89,0.06)'}/>
                      </div>
                      <div style={{fontSize:'11px',color:'rgba(197,160,89,0.35)',marginTop:'2px'}}>
                        {entry.role} · {entry.docType} · {entry.submitted}
                      </div>
                    </div>
                    <span style={{color:'rgba(197,160,89,0.3)',fontSize:'12px',transition:'transform 0.2s',
                      display:'inline-block',transform:expanded===entry.id?'rotate(180deg)':'rotate(0)'}}>▼</span>
                  </div>

                  {expanded===entry.id&&(
                    <div style={{padding:'0 18px 16px',borderTop:'1px solid rgba(197,160,89,0.08)'}}>
                      <p style={{fontSize:'11px',color:'rgba(197,160,89,0.4)',marginBottom:'10px',marginTop:'12px',letterSpacing:'0.1em',textTransform:'uppercase'}}>Documents submitted</p>
                      <div style={{display:'flex',flexWrap:'wrap',gap:'8px',marginBottom:'14px'}}>
                        {entry.docs.map(doc=>(
                          <div key={doc} style={{display:'flex',alignItems:'center',gap:'6px',
                            background:'rgba(197,160,89,0.06)',border:'1px solid rgba(197,160,89,0.15)',
                            borderRadius:'8px',padding:'6px 12px',fontSize:'12px',color:'rgba(197,160,89,0.7)',cursor:'pointer'}}>
                            📄 {doc}
                          </div>
                        ))}
                      </div>
                      {entry.status==='pending'&&(
                        <div style={{display:'flex',gap:'10px'}}>
                          <button onClick={async e=>{
                            e.stopPropagation()
                            try {
                              await api.patch(`/api/auth/kyc/${entry.id}/review/`, { status: 'approved' })
                              setKyc(prev=>prev.map(k=>k.id===entry.id?{...k,status:'approved' as Status}:k))
                              setExpanded(null)
                            } catch {
                              alert('Failed to approve')
                            }
                            }}
                            style={{flex:1,height:'38px',borderRadius:'9px',border:'none',cursor:'pointer',
                              background:'linear-gradient(135deg,#155534,#16a34a)',color:'#86efac',
                              fontSize:'13px',fontWeight:500,fontFamily:"'Jost',sans-serif"}}>✓ Approve</button>
                          <button onClick={async e=>{
                            e.stopPropagation()
                            try {
                              await api.patch(`/api/auth/kyc/${entry.id}/review/`, { status: 'rejected' })
                              setKyc(prev=>prev.map(k=>k.id===entry.id?{...k,status:'rejected' as Status}:k))
                              setExpanded(null)
                            } catch {
                              alert('Failed to reject')
                            }
                            }}
                            style={{flex:1,height:'38px',borderRadius:'9px',border:'1px solid rgba(220,38,38,0.4)',cursor:'pointer',
                              background:'rgba(220,38,38,0.08)',color:'#fca5a5',
                              fontSize:'13px',fontFamily:"'Jost',sans-serif"}}>✕ Reject</button>
                          <button onClick={e=>e.stopPropagation()}
                            style={{padding:'0 16px',height:'38px',borderRadius:'9px',border:'1px solid rgba(197,160,89,0.15)',
                              background:'transparent',color:'rgba(197,160,89,0.5)',cursor:'pointer',
                              fontSize:'12px',fontFamily:"'Jost',sans-serif"}}>👁 View</button>
                        </div>
                      )}
                      {entry.status!=='pending'&&(
                        <div style={{padding:'10px',textAlign:'center',borderRadius:'8px',fontSize:'12px',
                          background:entry.status==='approved'?'rgba(34,197,94,0.06)':'rgba(220,38,38,0.06)',
                          color:entry.status==='approved'?'rgba(34,197,94,0.7)':'rgba(220,38,38,0.7)',
                          border:`1px solid ${entry.status==='approved'?'rgba(34,197,94,0.15)':'rgba(220,38,38,0.15)'}`}}>
                          This application has been {entry.status}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>)}

          {/* ════ REPORTED SECTION ════ */}
          {section==='reported'&&(
            <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
              {REPORTED_DATA.map(r=>(
                <div key={r.id} style={{background:'rgba(197,160,89,0.03)',border:'1px solid rgba(197,160,89,0.1)',borderRadius:'14px',padding:'18px 20px'}}>
                  <div style={{display:'flex',alignItems:'flex-start',gap:'12px'}}>
                    <div style={{width:'38px',height:'38px',borderRadius:'50%',flexShrink:0,
                      background:sevBg[r.severity],border:`1px solid ${sevColor[r.severity]}40`,
                      display:'flex',alignItems:'center',justifyContent:'center',fontSize:'16px'}}>🚩</div>
                    <div style={{flex:1}}>
                      <div style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'4px',flexWrap:'wrap'}}>
                        <span style={{fontSize:'14px',fontWeight:500,color:'rgba(253,248,240,0.85)'}}>
                          {r.reported}
                        </span>
                        <Pill label={r.severity} color={sevColor[r.severity]} bg={sevBg[r.severity]}/>
                        <Pill label={r.status.replace('_',' ')}
                          color={r.status==='resolved'?'rgba(34,197,94,0.8)':'rgba(197,160,89,0.7)'}
                          bg={r.status==='resolved'?'rgba(34,197,94,0.08)':'rgba(197,160,89,0.06)'}/>
                      </div>
                      <p style={{fontSize:'13px',color:'rgba(197,160,89,0.55)',marginBottom:'6px',lineHeight:1.5}}>{r.reason}</p>
                      <p style={{fontSize:'11px',color:'rgba(197,160,89,0.3)'}}>Reported by <strong style={{color:'rgba(197,160,89,0.5)'}}>{r.reporter}</strong> · {r.time}</p>
                    </div>
                    <div style={{display:'flex',gap:'6px',flexShrink:0}}>
                      <button style={{padding:'6px 12px',borderRadius:'8px',fontSize:'11px',cursor:'pointer',fontFamily:"'Jost',sans-serif",
                        background:'rgba(220,38,38,0.1)',border:'1px solid rgba(220,38,38,0.3)',color:'#fca5a5'}}>Suspend</button>
                      <button style={{padding:'6px 12px',borderRadius:'8px',fontSize:'11px',cursor:'pointer',fontFamily:"'Jost',sans-serif",
                        background:'rgba(197,160,89,0.06)',border:'1px solid rgba(197,160,89,0.15)',color:'rgba(197,160,89,0.6)'}}>Review</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ════ USERS SECTION ════ */}
          {section==='users'&&(
            <div style={{background:'rgba(197,160,89,0.02)',border:'1px solid rgba(197,160,89,0.1)',borderRadius:'14px',overflow:'hidden'}}>
              <table style={{width:'100%',borderCollapse:'collapse'}}>
                <thead>
                  <tr style={{borderBottom:'1px solid rgba(197,160,89,0.1)'}}>
                    {['User','Role','Joined','KYC','Last Login','Status','Actions'].map(h=>(
                      <th key={h} style={{padding:'12px 16px',textAlign:'left',fontSize:'10px',
                        letterSpacing:'0.12em',textTransform:'uppercase',color:'rgba(197,160,89,0.4)',fontWeight:500}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleUsers.map((u,i)=>(
                    <tr key={u.id} style={{borderBottom:'1px solid rgba(197,160,89,0.06)',
                      background:i%2===0?'transparent':'rgba(197,160,89,0.015)'}}>
                      <td style={{padding:'12px 16px'}}>
                        <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
                          <div style={{width:'32px',height:'32px',borderRadius:'50%',flexShrink:0,
                            background:'linear-gradient(135deg,rgba(128,0,32,0.6),rgba(102,0,25,0.8))',
                            display:'flex',alignItems:'center',justifyContent:'center',
                            fontSize:'11px',fontWeight:600,color:'#C5A059'}}>
                            {u.name.split(' ').map(n=>n[0]).join('').slice(0,2)}
                          </div>
                          <div>
                            <div style={{fontSize:'13px',fontWeight:500,color:'rgba(253,248,240,0.8)'}}>{u.name}</div>
                            <div style={{fontSize:'11px',color:'rgba(197,160,89,0.35)'}}>{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{padding:'12px 16px',fontSize:'12px',color:'rgba(197,160,89,0.5)'}}>{u.role}</td>
                      <td style={{padding:'12px 16px',fontSize:'12px',color:'rgba(197,160,89,0.4)'}}>{u.joined}</td>
                      <td style={{padding:'12px 16px'}}>
                        <Pill label={u.kyc}
                          color={u.kyc==='verified'?'rgba(34,197,94,0.8)':u.kyc==='pending'?'rgba(197,160,89,0.7)':'rgba(220,38,38,0.8)'}
                          bg={u.kyc==='verified'?'rgba(34,197,94,0.06)':u.kyc==='pending'?'rgba(197,160,89,0.06)':'rgba(220,38,38,0.06)'}/>
                      </td>
                      <td style={{padding:'12px 16px',fontSize:'12px',color:'rgba(197,160,89,0.4)'}}>{u.lastLogin}</td>
                      <td style={{padding:'12px 16px'}}>
                        <Pill label={u.status}
                          color={u.status==='active'?'rgba(34,197,94,0.8)':'rgba(220,38,38,0.8)'}
                          bg={u.status==='active'?'rgba(34,197,94,0.06)':'rgba(220,38,38,0.06)'}/>
                      </td>
                      <td style={{padding:'12px 16px'}}>
                        <div style={{display:'flex',gap:'5px'}}>
                          <button style={{padding:'4px 10px',borderRadius:'6px',fontSize:'10px',cursor:'pointer',fontFamily:"'Jost',sans-serif",
                            background:'rgba(197,160,89,0.06)',border:'1px solid rgba(197,160,89,0.15)',color:'rgba(197,160,89,0.6)'}}>View</button>
                          {u.status==='active'
                            ? <button style={{padding:'4px 10px',borderRadius:'6px',fontSize:'10px',cursor:'pointer',fontFamily:"'Jost',sans-serif",
                                background:'rgba(220,38,38,0.08)',border:'1px solid rgba(220,38,38,0.25)',color:'#fca5a5'}}>Suspend</button>
                            : <button style={{padding:'4px 10px',borderRadius:'6px',fontSize:'10px',cursor:'pointer',fontFamily:"'Jost',sans-serif",
                                background:'rgba(34,197,94,0.08)',border:'1px solid rgba(34,197,94,0.25)',color:'#86efac'}}>Reinstate</button>
                          }
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ════ FRAUD SECTION ════ */}
          {section==='fraud'&&(
            <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
              {FRAUD_DATA.map(f=>(
                <div key={f.id} style={{background:riskBg[f.risk],border:`1px solid ${riskColor[f.risk]}25`,
                  borderRadius:'14px',padding:'18px 20px',borderLeft:`3px solid ${riskColor[f.risk]}`}}>
                  <div style={{display:'flex',alignItems:'flex-start',gap:'14px'}}>
                    <div style={{width:'40px',height:'40px',borderRadius:'10px',flexShrink:0,
                      background:riskBg[f.risk],border:`1px solid ${riskColor[f.risk]}40`,
                      display:'flex',alignItems:'center',justifyContent:'center',fontSize:'18px'}}>
                      {f.risk==='critical'?'🔴':f.risk==='high'?'🟠':f.risk==='medium'?'🟡':'🟢'}
                    </div>
                    <div style={{flex:1}}>
                      <div style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'4px',flexWrap:'wrap'}}>
                        <span style={{fontSize:'14px',fontWeight:600,color:riskColor[f.risk]}}>{f.type}</span>
                        <Pill label={f.risk} color={riskColor[f.risk]} bg={riskBg[f.risk]}/>
                        <Pill label={f.action.replace(/_/g,' ')} color='rgba(197,160,89,0.7)' bg='rgba(197,160,89,0.06)'/>
                      </div>
                      <p style={{fontSize:'13px',color:'rgba(197,160,89,0.6)',marginBottom:'5px',lineHeight:1.5}}>{f.detail}</p>
                      <p style={{fontSize:'11px',color:'rgba(197,160,89,0.3)'}}>
                        User: <strong style={{color:'rgba(197,160,89,0.5)'}}>{f.user}</strong> · {f.time}
                      </p>
                    </div>
                    <div style={{display:'flex',gap:'6px',flexShrink:0}}>
                      <button style={{padding:'6px 12px',borderRadius:'8px',fontSize:'11px',cursor:'pointer',fontFamily:"'Jost',sans-serif",
                        background:'rgba(220,38,38,0.1)',border:'1px solid rgba(220,38,38,0.3)',color:'#fca5a5'}}>Ban</button>
                      <button style={{padding:'6px 12px',borderRadius:'8px',fontSize:'11px',cursor:'pointer',fontFamily:"'Jost',sans-serif",
                        background:'rgba(197,160,89,0.06)',border:'1px solid rgba(197,160,89,0.15)',color:'rgba(197,160,89,0.6)'}}>Escalate</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      </main>
    </div>
  )
}
