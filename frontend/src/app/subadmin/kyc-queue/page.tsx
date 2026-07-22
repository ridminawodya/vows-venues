'use client'
import { useState, useEffect } from 'react'
import api from '@/lib/api'

type Status = 'pending'|'approved'|'rejected'
type Section = 'kyc'|'reported'|'users'|'fraud'|'matches'

type ApiUser = {
  id: number
  first_name: string
  last_name: string
  email: string
  phone: string | null
  role: string
  is_active: boolean
  is_verified: boolean
  date_joined: string
}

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
  medium:'rgba(230,63,136,0.1)', low:'rgba(34,197,94,0.08)'
}
// Mirrors accounts.models.Report.REASONS / STATUS on the backend.
const REASON_LABELS: Record<string,string> = {
  fake_photos:   'Fake or stolen photos',
  false_info:    'False personal information',
  harassment:    'Harassment or abuse',
  money_request: 'Requesting money',
  suspicious:    'Suspicious behaviour',
  other:         'Other',
}
const reportStatusColor: Record<string,string> = {
  open:'rgba(230,63,136,0.85)', actioned:'rgba(34,197,94,0.85)', dismissed:'rgba(148,163,184,0.85)'
}
const reportStatusBg: Record<string,string> = {
  open:'rgba(230,63,136,0.08)', actioned:'rgba(34,197,94,0.08)', dismissed:'rgba(148,163,184,0.08)'
}

const Pill=({label,color,bg}:{label:string,color:string,bg:string})=>(
  <span style={{fontSize:'10px',fontWeight:600,letterSpacing:'0.08em',textTransform:'uppercase',
    color,background:bg,border:`1px solid ${color}30`,borderRadius:'99px',padding:'2px 10px'}}>
    {label}
  </span>
)

const formatDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleDateString('en-GB', { year:'numeric', month:'short', day:'numeric' })
  } catch {
    return iso
  }
}

const initialsOf = (first: string, last: string) =>
  `${first?.[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase() || '??'

export default function SubAdminPage() {
  const [section, setSection] = useState<Section>('kyc')
  const [kyc, setKyc]         = useState<any[]>([])
  const [loadingKyc, setLoadingKyc] = useState(true)
  const [reports, setReports] = useState<any[]>([])
  const [reportActionLoading, setReportActionLoading] = useState<number|null>(null)
  const [fraud, setFraud] = useState<any[]>([])
  const [kycFilter, setKycFilter] = useState<'all'|Status>('all')
  const [matches, setMatches] = useState<any[]>([])
  const [loadingMatches, setLoadingMatches] = useState(true)
  const [matchActionLoading, setMatchActionLoading] = useState<number|null>(null)
  const [expanded, setExpanded]   = useState<number|null>(null)
  const [userSearch, setUserSearch] = useState('')
  const [showProfile, setShowProfile] = useState(false)
  
  /* ── USERS STATE ── */
  const [users, setUsers] = useState<ApiUser[]>([])
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [userActionLoading, setUserActionLoading] = useState<number|null>(null)
  const [viewUser, setViewUser] = useState<ApiUser|null>(null)

  const fetchUsers = async () => {
    setLoadingUsers(true)
    try {
      const res = await api.get('/auth/all-users/')
      setUsers(res.data)
    } catch (err) {
      console.error('Failed to fetch users', err)
    } finally {
      setLoadingUsers(false)
    }
  }

  const handleSuspendReinstate = async (user: ApiUser) => {
    const action = user.is_active ? 'suspend' : 'reactivate'
    setUserActionLoading(user.id)
    try {
      await api.patch(`/auth/users/${user.id}/action/`, { action })
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, is_active: !u.is_active } : u))
      if (viewUser?.id === user.id) setViewUser(prev => prev ? { ...prev, is_active: !prev.is_active } : prev)
    } catch (err) {
      console.error(err)
      alert(`Failed to ${action} user`)
    } finally {
      setUserActionLoading(null)
    }
  }

  const handleBan = async (user: ApiUser) => {
    if (!confirm(`Ban ${user.email}? This will deactivate their account.`)) return
    setUserActionLoading(user.id)
    try {
      await api.patch(`/auth/users/${user.id}/ban/`)
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, is_active: false } : u))
      if (viewUser?.id === user.id) setViewUser(prev => prev ? { ...prev, is_active: false } : prev)
    } catch (err) {
      console.error(err)
      alert('Failed to ban user')
    } finally {
      setUserActionLoading(null)
    }
  }

  const fetchReports = async () => {
    try {
      const res = await api.get('/auth/reports/?status=all')
      setReports(res.data)
    } catch (err) {
      console.error('Failed to fetch reports', err)
    }
  }

  const handleReportAction = async (reportId: number, newStatus: 'actioned'|'dismissed') => {
    setReportActionLoading(reportId)
    try {
      await api.patch(`/auth/reports/${reportId}/action/`, { status: newStatus })
      setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: newStatus } : r))
    } catch (err) {
      console.error(err)
      alert(`Failed to mark report as ${newStatus}`)
    } finally {
      setReportActionLoading(null)
    }
  }

  const fetchFraud = async () => {
    try {
      const res = await api.get('/auth/fraud-flags/')
      setFraud(res.data)
    } catch (err) {
      console.error('Failed to fetch fraud flags', err)
    }
  }

  const fetchMatches = async () => {
    setLoadingMatches(true)
    try {
      const res = await api.get('/auth/matches/review-queue/')
      setMatches(res.data)
    } catch (err) {
      console.error('Failed to fetch matches', err)
    } finally {
      setLoadingMatches(false)
    }
  }

  const handleReviewMatch = async (matchId: number, action: 'approved' | 'rejected') => {
    setMatchActionLoading(matchId)
    const backendVerb = action === 'approved' ? 'approve' : 'reject'
    try {
      await api.patch(`/auth/matches/review-queue/${matchId}/`, { action: backendVerb })
      setMatches(prev => prev.filter(m => m.id !== matchId))
    } catch (err) {
      console.error(err)
      alert(`Failed to execute verification update on this match interaction.`)
    } finally {
      setMatchActionLoading(null)
    }
  }

  useEffect(() => {
    const fetchQueue = async () => {
      try {
        const res = await api.get('/auth/kyc/queue/')
        const mapped = res.data.map((doc: any) => ({
          id: doc.id,
          name: doc.user_name,
          initials: doc.user_name
            .split(' ')
            .map((n: string) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase(),
          role:
            doc.user_role === 'seeker'
              ? 'Marriage seeker'
              : doc.user_role === 'agent'
              ? 'Service agent'
              : doc.user_role,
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
    fetchReports()
    fetchFraud()
    fetchUsers()
    fetchMatches()
  }, [])

  const suspendedCount = users.filter(u => !u.is_active).length
  const counts = {
    kyc:      kyc.filter(e=>e.status==='pending').length,
    reported: reports.filter(e=>e.status==='open').length,
    users:    suspendedCount,
    fraud:    fraud.filter(e=>e.risk_level==='high' || e.risk==='critical').length,
    matches:  matches.filter(e=>e.status==='pending').length,  
  }

  const nav = [
    { id:'kyc'      as Section, icon:'🪪', label:'KYC Queue',    badge:counts.kyc },
    { id:'reported' as Section, icon:'🚩', label:'Reported Users', badge:counts.reported },
    { id:'users'    as Section, icon:'👥', label:'All Users',      badge:counts.users },
    { id:'fraud'    as Section, icon:'⚠️', label:'Fraud Monitor',  badge:counts.fraud },
    { id:'matches'  as Section, icon:'🔍', label:'Match Review',   badge:counts.matches },
  ]

  const visibleKyc = kyc.filter(e=>kycFilter==='all'||e.status===kycFilter)
  const visibleUsers = users.filter(u => {
    const fullName = `${u.first_name} ${u.last_name}`.toLowerCase()
    const q = userSearch.toLowerCase()
    return fullName.includes(q) || u.email.toLowerCase().includes(q)
  })

  const kycCounts = { 
      all:kyc.length, 
      pending:kyc.filter(e=>e.status==='pending').length,
      approved:kyc.filter(e=>e.status==='approved').length, 
      rejected:kyc.filter(e=>e.status==='rejected').length 
  }

  return (
    <div style={{minHeight:'100vh',background:'radial-gradient(circle at 14% 8%, rgba(255, 186, 217, 0.38) 0%, transparent 30%), radial-gradient(circle at 88% 18%, rgba(255, 199, 226, 0.42) 0%, transparent 36%), linear-gradient(165deg, #fff4fb 0%, #feeef6 54%, #fce7f3 100%)',display:'flex',fontFamily:"'Jost',sans-serif"}}>
      <div className="pattern-overlay"/>
      
      {/* ── SIDEBAR ── */}
      <aside style={{width:'220px',background:'rgba(248,220,234,0.82)',backdropFilter:'blur(20px)',
        borderRight:'1px solid rgba(230,63,136,0.2)',display:'flex',flexDirection:'column',
        padding:'24px 12px',gap:'4px',flexShrink:0,position:'relative',zIndex:10}}>
        <div style={{padding:'0 8px 20px',marginBottom:'4px',borderBottom:'1px solid rgba(230,63,136,0.16)'}}>
          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'22px',fontWeight:300,
            background:'linear-gradient(135deg,#e63f88,#cc2d71)',WebkitBackgroundClip:'text',
            WebkitTextFillColor:'transparent',backgroundClip:'text'}}>V&amp;V</div>
          <div style={{fontSize:'9px',letterSpacing:'0.2em',color:'rgba(127,73,104,0.9)',textTransform:'uppercase',marginTop:'2px'}}>Sub Admin</div>
        </div>
        
        {nav.map(item=>(
          <button key={item.id} onClick={()=>setSection(item.id)}
            className="sidebar-item" style={{border:'none',background:'none',width:'100%',textAlign:'left',
              ...(section===item.id ? {
                background:'rgba(255,233,244,0.95)',
                color:'#9e2f63',border:'1px solid rgba(230,63,136,0.28)',borderRadius:'10px'
              } : {})}}>
            <span style={{fontSize:'16px'}}>{item.icon}</span>
            <span style={{flex:1}}>{item.label}</span>
            {item.badge>0&&(
              <span style={{fontSize:'10px',fontWeight:600,padding:'1px 7px',borderRadius:'99px',
                background:'rgba(220,38,38,0.8)',color:'#fff'}}>{item.badge}</span>
            )}
          </button>
        ))}

        <div style={{marginTop:'auto',paddingTop:'16px',borderTop:'1px solid rgba(230,63,136,0.16)'}}>
          <button onClick={()=>setShowProfile(!showProfile)}
            style={{width:'100%',background:'none',border:'none',cursor:'pointer',
              display:'flex',alignItems:'center',gap:'10px',padding:'8px',
              borderRadius:'10px',transition:'background 0.2s'}}>
            <div style={{width:'36px',height:'36px',borderRadius:'50%',flexShrink:0,
              background:'linear-gradient(135deg,#ff8bb6,#e63f88)',
              display:'flex',alignItems:'center',justifyContent:'center',
              fontSize:'12px',fontWeight:600,color:'#fff',
              boxShadow:'0 0 12px rgba(230,63,136,0.35)'}}>
              {ADMIN.avatar}
            </div>
            <div style={{textAlign:'left',flex:1,minWidth:0}}>
              <div style={{fontSize:'12px',fontWeight:500,color:'#5e1f47',
                overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{ADMIN.name.split(' ')[0]}</div>
              <div style={{fontSize:'10px',color:'#8f5676',display:'flex',alignItems:'center',gap:'4px'}}>
                <span style={{width:'5px',height:'5px',borderRadius:'50%',background:'#4ade80',display:'inline-block'}}/>
                Online
              </div>
            </div>
          </button>
          
          {showProfile&&(
            <div style={{position:'absolute',bottom:'90px',left:'12px',right:'12px',
              background:'linear-gradient(145deg, rgba(255, 245, 251, 0.97) 0%, rgba(248, 221, 236, 0.97) 100%)',backdropFilter:'blur(20px)',
              border:'1px solid rgba(230,63,136,0.2)',borderRadius:'14px',padding:'16px',zIndex:100,
              boxShadow:'0 20px 60px rgba(230,63,136,0.2)'}}>
              <div style={{textAlign:'center',marginBottom:'14px'}}>
                <div style={{width:'56px',height:'56px',borderRadius:'50%',margin:'0 auto 8px',
                  background:'linear-gradient(135deg,#ff8bb6,#e63f88)',
                  display:'flex',alignItems:'center',justifyContent:'center',
                  fontSize:'20px',fontWeight:600,color:'#fff',
                  boxShadow:'0 0 20px rgba(230,63,136,0.35)'}}>
                  {ADMIN.avatar}
                </div>
                <div style={{fontSize:'14px',fontWeight:500,color:'#5e1f47'}}>{ADMIN.name}</div>
                <div style={{fontSize:'11px',color:'#8f5676',marginTop:'2px'}}>{ADMIN.role}</div>
              </div>
              <div className="gold-rule" style={{marginBottom:'12px'}}/>
              {[
                ['✉', ADMIN.email],['📱', ADMIN.phone],['📅','Since '+ADMIN.since],
              ].map(([ic,val])=>(
                <div key={val} style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'7px'}}>
                  <span style={{fontSize:'12px'}}>{ic}</span>
                  <span style={{fontSize:'11px',color:'#7a4764',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{val}</span>
                </div>
              ))}
              <div className="gold-rule" style={{margin:'12px 0 10px'}}/>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:'6px',textAlign:'center'}}>
                {[['Reviewed',ADMIN.reviewed],['Approved',ADMIN.approved],['Rejected',ADMIN.rejected]].map(([l,v])=>(
                  <div key={String(l)} style={{background:'rgba(230,63,136,0.08)',borderRadius:'8px',padding:'6px 2px',border:'1px solid rgba(230,63,136,0.16)'}}>
                    <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'18px',
                      background:'linear-gradient(135deg,#e63f88,#cc2d71)',WebkitBackgroundClip:'text',
                      WebkitTextFillColor:'transparent',backgroundClip:'text'}}>{v}</div>
                    <div style={{fontSize:'9px',color:'#8f5676',letterSpacing:'0.05em'}}>{l}</div>
                  </div>
                ))}
              </div>
              <button onClick={()=>setShowProfile(false)} style={{width:'100%',marginTop:'10px',
                padding:'7px',borderRadius:'8px',background:'rgba(230,63,136,0.12)',
                border:'1px solid rgba(230,63,136,0.35)',color:'#a32c67',
                fontSize:'11px',cursor:'pointer',fontFamily:"'Jost',sans-serif"}}>
                Close
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden',position:'relative',zIndex:5}}>
        <header style={{padding:'18px 28px',borderBottom:'1px solid rgba(230,63,136,0.16)',
          background:'rgba(255,245,251,0.8)',backdropFilter:'blur(10px)',
          display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0}}>
          <div>
            <h1 style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'26px',fontWeight:400,
              background:'linear-gradient(135deg,#e63f88,#cc2d71)',WebkitBackgroundClip:'text',
              WebkitTextFillColor:'transparent',backgroundClip:'text',lineHeight:1.2}}>
              {section==='kyc'&&'KYC Review Queue'}
              {section==='reported'&&'Reported Users'}
              {section==='users'&&'All Users'}
              {section==='fraud'&&'Fraud Monitor'}
              {section==='matches'&&'Match Review'}
            </h1>
            <p style={{fontSize:'12px',color:'#8f5676',marginTop:'2px',fontWeight:300}}>
              {section==='kyc'&&'Review and verify identity documents'}
              {section==='reported'&&'Investigate flagged profiles and incidents'}
              {section==='users'&&'Manage all registered users and their roles'}
              {section==='fraud'&&'Monitor and action suspicious system activity'}
              {section==='matches'&&'Manage profile payment verifications'}
            </p>
          </div>
          
          {section==='users'&&(
            <div style={{position:'relative'}}>
              <input value={userSearch} onChange={e=>setUserSearch(e.target.value)}
                placeholder="Search users…"
                style={{height:'38px',paddingLeft:'36px',paddingRight:'14px',width:'220px',
                  background:'rgba(255,255,255,0.85)',border:'1px solid rgba(230,63,136,0.2)',
                  borderRadius:'10px',color:'#5e1f47',fontSize:'13px',
                  fontFamily:"'Jost',sans-serif",outline:'none'}}/>
              <span style={{position:'absolute',left:'12px',top:'50%',transform:'translateY(-50%)',
                color:'#aa4d8f',fontSize:'14px'}}>🔍</span>
            </div>
          )}
        </header>

        <div style={{flex:1,overflow:'auto',padding:'20px 28px'}}>
          {/* ════ KYC SECTION ════ */}
          {section==='kyc'&&(<>
            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'12px',marginBottom:'20px'}}>
              {[['All',kycCounts.all,'rgba(230,63,136,0.8)'],['Pending',kycCounts.pending,'rgba(234,88,12,0.8)'],
                ['Approved',kycCounts.approved,'rgba(34,197,94,0.7)'],['Rejected',kycCounts.rejected,'rgba(220,38,38,0.7)']].map(([l,v,c])=>(
                <div key={String(l)} style={{background:'rgba(255,255,255,0.7)',border:'1px solid rgba(230,63,136,0.15)',
                  borderRadius:'12px',padding:'14px 16px',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                  <span style={{fontSize:'12px',color:'#8f5676',fontWeight:400}}>{l}</span>
                  <span style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'26px',color:String(c),fontWeight:300}}>{v}</span>
                </div>
              ))}
            </div>
            
            <div style={{display:'flex',gap:'8px',marginBottom:'16px'}}>
              {(['all','pending','approved','rejected'] as const).map(f=>(
                <button key={f} onClick={()=>setKycFilter(f)}
                  style={{padding:'5px 14px',borderRadius:'99px',fontSize:'12px',cursor:'pointer',
                    fontFamily:"'Jost',sans-serif",transition:'all 0.2s',
                    background:kycFilter===f?'rgba(255,226,240,0.96)':'rgba(255,255,255,0.78)',
                    color:kycFilter===f?'#9e2f63':'#8f5676',
                    boxShadow:kycFilter===f?'0 4px 10px rgba(230,63,136,0.18)':'none',
                    border:kycFilter===f?'1px solid rgba(230,63,136,0.3)':'1px solid rgba(230,63,136,0.12)'}}>
                  {f.charAt(0).toUpperCase()+f.slice(1)} ({kycCounts[f]})
                </button>
              ))}
            </div>

            {loadingKyc ? (
              <div style={{padding:'40px',textAlign:'center',color:'#8f5676',fontSize:'13px'}}>Loading KYC queue…</div>
            ) : visibleKyc.length===0 ? (
              <div style={{padding:'40px',textAlign:'center',color:'#8f5676',fontSize:'13px'}}>No documents found</div>
            ) : (
            <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
              {visibleKyc.map(entry=>(
                <div key={entry.id} onClick={()=>setExpanded(expanded===entry.id?null:entry.id)}
                  style={{background:'rgba(255,255,255,0.72)',border:`1px solid ${expanded===entry.id?'rgba(230,63,136,0.3)':'rgba(230,63,136,0.12)'}`,
                    borderRadius:'14px',overflow:'hidden',cursor:'pointer',transition:'all 0.2s',
                    boxShadow:expanded===entry.id?'0 0 24px rgba(230,63,136,0.12)':'none'}}>
                  <div style={{padding:'14px 18px',display:'flex',alignItems:'center',gap:'12px'}}>
                    <div style={{width:'40px',height:'40px',borderRadius:'50%',flexShrink:0,
                      display:'flex',alignItems:'center',justifyContent:'center',
                      background:`${entry.color}18`,border:`1px solid ${entry.color}40`,
                      fontSize:'13px',fontWeight:600,color:entry.color}}>{entry.initials}</div>
                    <div style={{flex:1}}>
                      <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                        <span style={{fontSize:'14px',fontWeight:500,color:'#4a1a39'}}>{entry.name}</span>
                        <Pill label={entry.status}
                          color={entry.status==='approved'?'rgba(34,197,94,0.9)':entry.status==='rejected'?'rgba(220,38,38,0.9)':'rgba(230,63,136,0.85)'}
                          bg={entry.status==='approved'?'rgba(34,197,94,0.08)':entry.status==='rejected'?'rgba(220,38,38,0.08)':'rgba(230,63,136,0.08)'}/>
                      </div>
                      <div style={{fontSize:'11px',color:'#8f5676',marginTop:'2px'}}>
                        {entry.role} · {entry.docType} · {entry.submitted}
                      </div>
                    </div>
                    <span style={{color:'#aa4d8f',fontSize:'12px',transition:'transform 0.2s',
                      display:'inline-block',transform:expanded===entry.id?'rotate(180deg)':'rotate(0)'}}>▼</span>
                  </div>
                  
                  {expanded===entry.id&&(
                    <div style={{padding:'0 18px 16px',borderTop:'1px solid rgba(230,63,136,0.1)'}}>
                      <p style={{fontSize:'11px',color:'#8f5676',marginBottom:'10px',marginTop:'12px',letterSpacing:'0.1em',textTransform:'uppercase'}}>Documents submitted</p>
                      <div style={{display:'flex',flexWrap:'wrap',gap:'8px',marginBottom:'14px'}}>
                        {entry.docs.map((doc: string) => (
                          <div key={doc} style={{display:'flex',alignItems:'center',gap:'6px',
                            background:'rgba(255,255,255,0.86)',border:'1px solid rgba(230,63,136,0.15)',
                            borderRadius:'8px',padding:'6px 12px',fontSize:'12px',color:'#8f5676',cursor:'pointer'}}>
                            📄 {doc}
                          </div>
                        ))}
                      </div>
                      {entry.status==='pending'&&(
                        <div style={{display:'flex',gap:'10px'}}>
                          <button onClick={async e=>{
                            e.stopPropagation()
                            try {
                              await api.patch(`/auth/kyc/${entry.id}/review/`, { status: 'approved' })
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
                              await api.patch(`/auth/kyc/${entry.id}/review/`, { status: 'rejected' })
                              setKyc(prev=>prev.map(k=>k.id===entry.id?{...k,status:'rejected' as Status}:k))
                              setExpanded(null)
                            } catch {
                              alert('Failed to reject')
                            }
                            }}
                            style={{flex:1,height:'38px',borderRadius:'9px',border:'1px solid rgba(220,38,38,0.4)',cursor:'pointer',
                              background:'rgba(220,38,38,0.08)',color:'#fca5a5',
                              fontSize:'13px',fontFamily:"'Jost',sans-serif"}}>✕ Reject</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
            )}
          </>)}

          {/* ════ REPORTED SECTION ════ */}
          {section==='reported'&&(
            reports.length===0 ? (
              <div style={{padding:'40px',textAlign:'center',color:'#8f5676',fontSize:'13px'}}>No reports found</div>
            ) : (
            <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
              {reports.map(r=>{
                const busy = reportActionLoading === r.id
                return (
                <div key={r.id} style={{background:'rgba(255,255,255,0.72)',border:'1px solid rgba(230,63,136,0.12)',borderRadius:'14px',padding:'18px 20px'}}>
                  <div style={{display:'flex',alignItems:'flex-start',gap:'12px'}}>
                    <div style={{width:'38px',height:'38px',borderRadius:'50%',flexShrink:0,
                      background:reportStatusBg[r.status] ?? reportStatusBg.open,border:`1px solid ${(reportStatusColor[r.status] ?? reportStatusColor.open)}40`,
                      display:'flex',alignItems:'center',justifyContent:'center',fontSize:'16px'}}>🚩</div>
                    <div style={{flex:1}}>
                      <div style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'4px',flexWrap:'wrap'}}>
                        <span style={{fontSize:'14px',fontWeight:500,color:'#4a1a39'}}>
                          {r.reported}
                        </span>
                        <span style={{fontSize:'11px',color:'#8f5676'}}>({r.reported_email})</span>
                        <Pill label={r.status} color={reportStatusColor[r.status] ?? reportStatusColor.open} bg={reportStatusBg[r.status] ?? reportStatusBg.open}/>
                      </div>
                      <p style={{fontSize:'13px',color:'#7f4968',marginBottom:'4px',lineHeight:1.5}}>
                        <strong>{REASON_LABELS[r.reason] ?? r.reason}</strong>
                        {r.description && <>: {r.description}</>}
                      </p>
                      <p style={{fontSize:'11px',color:'#8f5676'}}>
                        Reported by <strong style={{color:'#7a3b60'}}>{r.reporter}</strong> ({r.reporter_email}) · {formatDate(r.created_at)}
                      </p>
                    </div>
                    {r.status==='open'&&(
                      <div style={{display:'flex',gap:'6px',flexShrink:0}}>
                        <button disabled={busy} onClick={()=>handleReportAction(r.id,'actioned')}
                          style={{padding:'6px 12px',borderRadius:'8px',fontSize:'11px',cursor:busy?'wait':'pointer',fontFamily:"'Jost',sans-serif",
                            opacity:busy?0.5:1,background:'rgba(34,197,94,0.1)',border:'1px solid rgba(34,197,94,0.3)',color:'#16a34a'}}>
                          ✓ Actioned
                        </button>
                        <button disabled={busy} onClick={()=>handleReportAction(r.id,'dismissed')}
                          style={{padding:'6px 12px',borderRadius:'8px',fontSize:'11px',cursor:busy?'wait':'pointer',fontFamily:"'Jost',sans-serif",
                            opacity:busy?0.5:1,background:'rgba(255,255,255,0.86)',border:'1px solid rgba(230,63,136,0.2)',color:'#8f5676'}}>
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )})}
            </div>
            )
          )}

          {/* ════ FRAUD MONITOR SECTION ════ */}
          {section === 'fraud' && (
            fraud.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#8f5676', fontSize: '13px' }}>
                No fraud flags reported.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {fraud.map(f => (
                  <div key={f.id} style={{ background: 'rgba(255,255,255,0.72)', border: '1px solid rgba(230,63,136,0.12)', borderRadius: '14px', padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ fontSize: '14px', fontWeight: 500, color: '#4a1a39' }}>{f.user}</span>
                        <span style={{ fontSize: '11px', color: '#8f5676' }}>({f.email})</span>
                        <span style={{ fontSize: '10px', fontWeight: 600, padding: '2px 8px', borderRadius: '99px', background: f.risk_level === 'critical' ? 'rgba(220,38,38,0.1)' : 'rgba(234,88,12,0.1)', color: f.risk_level === 'critical' ? '#fca5a5' : '#fed7aa' }}>
                          {f.risk_level?.toUpperCase()}
                        </span>
                      </div>
                      <p style={{ fontSize: '13px', color: '#7f4968', margin: '4px 0' }}>
                        <strong>{f.flag_type.replace('_', ' ')}:</strong> {f.detail}
                      </p>
                      <span style={{ fontSize: '11px', color: '#8f5676' }}>Logged: {new Date(f.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {/* ════ USERS SECTION ════ */}
          {section==='users'&&(
            loadingUsers ? (
              <div style={{padding:'40px',textAlign:'center',color:'#8f5676',fontSize:'13px'}}>Loading users…</div>
            ) : visibleUsers.length===0 ? (
              <div style={{padding:'40px',textAlign:'center',color:'#8f5676',fontSize:'13px'}}>No users found</div>
            ) : (
            <div style={{background:'rgba(255,255,255,0.72)',border:'1px solid rgba(230,63,136,0.12)',borderRadius:'14px',overflow:'hidden'}}>
              <table style={{width:'100%',borderCollapse:'collapse'}}>
                <thead>
                  <tr style={{borderBottom:'1px solid rgba(230,63,136,0.12)'}}>
                    {['User','Role','Joined','Verified','Status','Actions'].map(h=>(
                      <th key={h} style={{padding:'12px 16px',textAlign:'left',fontSize:'10px',
                        letterSpacing:'0.12em',textTransform:'uppercase',color:'#8f5676',fontWeight:500}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleUsers.map((u,i)=>{
                    const fullName = `${u.first_name} ${u.last_name}`.trim() || u.email
                    const busy = userActionLoading === u.id
                    return (
                    <tr key={u.id} style={{borderBottom:'1px solid rgba(230,63,136,0.08)',
                      background:i%2===0?'transparent':'rgba(255,235,245,0.55)'}}>
                      <td style={{padding:'12px 16px'}}>
                        <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
                          <div style={{width:'32px',height:'32px',borderRadius:'50%',flexShrink:0,
                            background:'linear-gradient(135deg,rgba(255,139,182,0.9),rgba(230,63,136,0.95))',
                            display:'flex',alignItems:'center',justifyContent:'center',
                            fontSize:'11px',fontWeight:600,color:'#fff'}}>
                            {initialsOf(u.first_name, u.last_name)}
                          </div>
                          <div>
                            <div style={{fontSize:'13px',fontWeight:500,color:'#4a1a39'}}>{fullName}</div>
                            <div style={{fontSize:'11px',color:'#8f5676'}}>{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{padding:'12px 16px',fontSize:'12px',color:'#7f4968',textTransform:'capitalize'}}>{u.role}</td>
                      <td style={{padding:'12px 16px',fontSize:'12px',color:'#8f5676'}}>{formatDate(u.date_joined)}</td>
                      <td style={{padding:'12px 16px'}}>
                        <Pill label={u.is_verified ? 'verified' : 'unverified'}
                          color={u.is_verified ? 'rgba(34,197,94,0.8)' : 'rgba(230,63,136,0.75)'}
                          bg={u.is_verified ? 'rgba(34,197,94,0.06)' : 'rgba(230,63,136,0.08)'}/>
                      </td>
                      <td style={{padding:'12px 16px'}}>
                        <Pill label={u.is_active ? 'active' : 'suspended'}
                          color={u.is_active ? 'rgba(34,197,94,0.8)' : 'rgba(220,38,38,0.8)'}
                          bg={u.is_active ? 'rgba(34,197,94,0.06)' : 'rgba(220,38,38,0.06)'}/>
                      </td>
                      <td style={{padding:'12px 16px'}}>
                        <div style={{display:'flex',gap:'5px'}}>
                          <button onClick={()=>setViewUser(u)}
                            style={{padding:'4px 10px',borderRadius:'6px',fontSize:'10px',cursor:'pointer',fontFamily:"'Jost',sans-serif",
                            background:'rgba(255,255,255,0.86)',border:'1px solid rgba(230,63,136,0.2)',color:'#8f5676'}}>View</button>
                          <button disabled={busy} onClick={()=>handleSuspendReinstate(u)}
                            style={{padding:'4px 10px',borderRadius:'6px',fontSize:'10px',cursor:busy?'wait':'pointer',fontFamily:"'Jost',sans-serif",
                            opacity:busy?0.5:1,
                            background:u.is_active?'rgba(220,38,38,0.08)':'rgba(34,197,94,0.08)',
                            border:`1px solid ${u.is_active?'rgba(220,38,38,0.25)':'rgba(34,197,94,0.25)'}`,
                            color:u.is_active?'#fca5a5':'#86efac'}}>
                            {u.is_active ? 'Suspend' : 'Reinstate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )})}
                </tbody>
              </table>
            </div>
            )
          )}
          
          {/* ════ MATCHES APPROVAL SECTION ════ */}
          {section === 'matches' && (
            loadingMatches ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#8f5676', fontSize: '13px' }}>
                Loading payment verification entries...
              </div>
            ) : matches.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#8f5676', fontSize: '13px' }}>
                No match profiles pending verification.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {matches.map(m => {
                  const isBusy = matchActionLoading === m.id;
                  return (
                    <div key={m.id} style={{ background: 'rgba(255,255,255,0.72)', border: '1px solid rgba(230,63,136,0.12)', borderRadius: '14px', padding: '18px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                        <div style={{ flex: 1, minWidth: '220px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '14px', fontWeight: 500, color: '#4a1a39' }}>
                              {m.seeker_name || 'User'} ➔ {m.matched_partner_name || 'Matched Profile'}
                            </span>
                            <Pill label="Paid" color="rgba(34,197,94,0.8)" bg="rgba(34,197,94,0.08)" />
                          </div>
                          <div style={{ fontSize: '11px', color: '#8f5676' }}>
                            Amount: LKR {m.amount || '0.00'} · Ref: {m.transaction_reference || 'N/A'}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                          <button disabled={isBusy} onClick={() => handleReviewMatch(m.id, 'approved')}
                            style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '11px', cursor: isBusy ? 'wait' : 'pointer',
                              background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.3)', color: '#86efac' }}>
                            ✓ Approve
                          </button>
                          <button disabled={isBusy} onClick={() => handleReviewMatch(m.id, 'rejected')}
                            style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '11px', cursor: isBusy ? 'wait' : 'pointer',
                              background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)', color: '#fca5a5' }}>
                            ✕ Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}
        </div>
      </main> 

      {/* ── VIEW USER MODAL ── */}
      {viewUser && (
        <div onClick={()=>setViewUser(null)} style={{position:'fixed',inset:0,background:'rgba(47,10,33,0.45)',
          backdropFilter:'blur(4px)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:200}}>
          <div onClick={e=>e.stopPropagation()} style={{width:'420px',maxWidth:'90vw',
            background:'linear-gradient(145deg, rgba(255,245,251,0.98) 0%, rgba(248,221,236,0.98) 100%)',border:'1px solid rgba(230,63,136,0.2)',
            borderRadius:'16px',padding:'24px',boxShadow:'0 24px 70px rgba(230,63,136,0.22)'}}>
            <div style={{display:'flex',alignItems:'center',gap:'14px',marginBottom:'18px'}}>
              <div style={{width:'52px',height:'52px',borderRadius:'50%',flexShrink:0,
                background:'linear-gradient(135deg,rgba(255,139,182,0.9),rgba(230,63,136,0.95))',
                display:'flex',alignItems:'center',justifyContent:'center',
                fontSize:'16px',fontWeight:600,color:'#fff'}}>
                {initialsOf(viewUser.first_name, viewUser.last_name)}
              </div>
              <div>
                <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'20px',color:'#5e1f47'}}>
                  {viewUser.first_name} {viewUser.last_name}
                </div>
                <div style={{fontSize:'12px',color:'#8f5676'}}>{viewUser.email}</div>
              </div>
            </div>
            <div className="gold-rule" style={{marginBottom:'16px'}}/>
            <div style={{display:'flex',flexDirection:'column',gap:'10px',marginBottom:'18px'}}>
              {[
                ['Role', viewUser.role],
                ['Phone', viewUser.phone || '—'],
                ['Joined', formatDate(viewUser.date_joined)],
                ['Account status', viewUser.is_active ? 'Active' : 'Suspended'],
              ].map(([label, val])=>(
                <div key={label} style={{display:'flex',justifyContent:'space-between',fontSize:'13px'}}>
                  <span style={{color:'#8f5676'}}>{label}</span>
                  <span style={{color:'#4a1a39',fontWeight:500}}>{val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}