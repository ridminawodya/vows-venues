'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import api from '@/lib/api'
import OverviewPanel from './OverviewPanel'

type Status = 'pending'|'approved'|'rejected'
type Section = 'overview'|'kyc'|'reported'|'users'|'matches'
type ReportedTab = 'matchmaking'|'vendors'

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
  suspended_until: string | null
}

type UserProfileDetail = {
  full_name: string
  gender: string
  date_of_birth: string | null
  age: number
  religion: string
  caste: string
  district: string
  province: string
  family_background: string
  height_cm: number | null
  education_level: string | null
  profession_category: string
  profession_title: string
  civil_status: string
  lifestyle_tags: string[]
  bio: string
  profile_completion_pct: number
  is_verified: boolean
}

type UserKycDetail = {
  status: string
  doc_type: string
  submitted_at: string
  reviewed_at: string | null
  document_count: number
}

type UserActivityDetail = {
  reports_received: number
  reports_made: number
  interests_sent?: number
  interests_received?: number
  mutual_matches?: number
  couple_status?: string
  couple_id?: string
}

type ApiUserDetail = ApiUser & {
  profile: UserProfileDetail | null
  kyc: UserKycDetail | null
  activity: UserActivityDetail
}

const ADMIN = {
  name: 'Min Admin',
  role: 'Sub Admin',
  email: 'minadmin@vowsandvenues.lk',
  phone: '+94 77 456 7890',
  since: 'January 2026',
  avatar: 'SW',
  status: 'online',
}

/* ── HELPERS ── */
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
  open:'rgba(101,29,50,0.85)', actioned:'rgba(34,197,94,0.85)', dismissed:'rgba(148,163,184,0.85)'
}
const reportStatusBg: Record<string,string> = {
  open:'rgba(101,29,50,0.08)', actioned:'rgba(34,197,94,0.08)', dismissed:'rgba(148,163,184,0.08)'
}

const Pill=({label,color,bg}:{label:string,color:string,bg:string})=>(
  <span style={{fontSize:'10px',fontWeight:600,letterSpacing:'0.08em',textTransform:'uppercase',
    color,background:bg,border:`1px solid ${color}30`,borderRadius:'99px',padding:'2px 10px'}}>
    {label}
  </span>
)

const SkeletonBlock=({width,height,radius}:{width:string,height:string,radius?:string})=>(
  <div className="skeleton" style={{width,height,borderRadius:radius??'6px'}}/>
)

// Shimmer placeholder shaped like the KYC queue rows (stat cards above it
// already render live — they're cheap client-side counts, not worth gating).
const KycQueueSkeleton=()=>(
  <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
    {[0,1,2,3,4].map(i=>(
      <div key={i} className="stagger-item" style={{animationDelay:`${i*35}ms`,
        background:'rgba(255,255,255,0.72)',border:'1px solid rgba(101,29,50,0.12)',
        borderRadius:'14px',padding:'14px 18px',display:'flex',alignItems:'center',gap:'12px'}}>
        <SkeletonBlock width="40px" height="40px" radius="50%"/>
        <div style={{flex:1,display:'flex',flexDirection:'column',gap:'6px'}}>
          <SkeletonBlock width="38%" height="13px"/>
          <SkeletonBlock width="58%" height="11px"/>
        </div>
        <SkeletonBlock width="64px" height="24px" radius="8px"/>
      </div>
    ))}
  </div>
)

// Shimmer placeholder shaped like the All Users table.
const UsersTableSkeleton=()=>(
  <div style={{background:'rgba(255,255,255,0.72)',border:'1px solid rgba(101,29,50,0.12)',borderRadius:'14px',padding:'6px 0'}}>
    {[0,1,2,3,4,5].map(i=>(
      <div key={i} className="stagger-item" style={{animationDelay:`${i*30}ms`,
        padding:'12px 16px',display:'flex',alignItems:'center',gap:'12px',
        borderBottom:i<5?'1px solid rgba(101,29,50,0.08)':'none'}}>
        <SkeletonBlock width="32px" height="32px" radius="50%"/>
        <div style={{flex:1,display:'flex',flexDirection:'column',gap:'6px'}}>
          <SkeletonBlock width="30%" height="13px"/>
          <SkeletonBlock width="45%" height="11px"/>
        </div>
        <SkeletonBlock width="60px" height="11px"/>
        <SkeletonBlock width="70px" height="20px" radius="99px"/>
        <SkeletonBlock width="70px" height="20px" radius="99px"/>
      </div>
    ))}
  </div>
)

// Shimmer placeholder shaped like the match-review cards.
const MatchesSkeleton=()=>(
  <div style={{display:'flex',flexDirection:'column',gap:'14px'}}>
    {[0,1,2].map(i=>(
      <div key={i} className="stagger-item" style={{animationDelay:`${i*40}ms`,
        background:'rgba(255,255,255,0.78)',border:'1px solid rgba(101,29,50,0.12)',borderRadius:'16px',
        padding:'18px',display:'flex',alignItems:'center',gap:'16px'}}>
        <SkeletonBlock width="48px" height="48px" radius="50%"/>
        <div style={{flex:1,display:'flex',flexDirection:'column',gap:'6px'}}>
          <SkeletonBlock width="40%" height="14px"/>
          <SkeletonBlock width="25%" height="11px"/>
        </div>
        <SkeletonBlock width="120px" height="24px" radius="99px"/>
      </div>
    ))}
  </div>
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
  const router = useRouter()
  const [section, setSection] = useState<Section>('overview')
  const [kyc, setKyc]         = useState<any[]>([])
  const [loadingKyc, setLoadingKyc] = useState(true)
  const [reports, setReports] = useState<any[]>([])
  const [reportActionLoading, setReportActionLoading] = useState<number|null>(null)
  const [reportedTab, setReportedTab] = useState<ReportedTab>('matchmaking')
  const [kycFilter, setKycFilter] = useState<'all'|Status>('all')
  const [matches, setMatches] = useState<any[]>([])
  const [loadingMatches, setLoadingMatches] = useState(true)
  const [expanded, setExpanded]   = useState<number|null>(null)
  const [kycVerifiedChecks, setKycVerifiedChecks] = useState<Record<number, boolean>>({})
  const [userSearch, setUserSearch] = useState('')
  const [matchSearch, setMatchSearch] = useState('')
  const [kycSearch, setKycSearch] = useState('')
  const [reportSearch, setReportSearch] = useState('')
  const [showProfile, setShowProfile] = useState(false)
  
  /* ── USERS STATE ── */
  const [users, setUsers] = useState<ApiUser[]>([])
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [userActionLoading, setUserActionLoading] = useState<number|null>(null)
  const [viewUser, setViewUser] = useState<ApiUser|null>(null)
  const [viewUserDetail, setViewUserDetail] = useState<ApiUserDetail|null>(null)
  const [loadingViewUserDetail, setLoadingViewUserDetail] = useState(false)
  const [viewKyc, setViewKyc] = useState<any|null>(null)
  const [suspendTarget, setSuspendTarget] = useState<ApiUser|null>(null)

  /* ── CONTACT (SUPPORT CHAT) STATE ── */
  const [contactTarget, setContactTarget] = useState<{ id: number, name: string, email: string } | null>(null)
  const [contactConvoId, setContactConvoId] = useState<string|null>(null)
  const [contactMessages, setContactMessages] = useState<any[]>([])
  const [contactDraft, setContactDraft] = useState('')
  const [contactLoading, setContactLoading] = useState(false)
  const [contactSending, setContactSending] = useState(false)
  const [myUserId, setMyUserId] = useState<number|null>(null)

  useEffect(() => {
    api.get('/auth/me/').then(res => setMyUserId(res.data.id)).catch(() => setMyUserId(null))
  }, [])

  const openContact = async (target: { id: number, name: string, email: string }) => {
    setContactTarget(target)
    setContactConvoId(null)
    setContactMessages([])
    setContactLoading(true)
    try {
      const res = await api.post('/messaging/conversations/', { user_id: target.id })
      setContactConvoId(res.data.conversation_id)
    } catch (err) {
      console.error('Failed to start conversation', err)
      alert('Failed to start conversation')
      setContactTarget(null)
    } finally {
      setContactLoading(false)
    }
  }

  useEffect(() => {
    if (!contactConvoId) return
    let cancelled = false
    const loadMessages = async () => {
      try {
        const res = await api.get(`/messaging/conversations/${contactConvoId}/messages/`)
        if (!cancelled) setContactMessages(res.data)
      } catch (err) {
        console.error('Failed to load messages', err)
      }
    }
    loadMessages()
    const interval = setInterval(loadMessages, 5000)
    return () => { cancelled = true; clearInterval(interval) }
  }, [contactConvoId])

  const handleContactSend = async () => {
    if (!contactConvoId || !contactDraft.trim()) return
    setContactSending(true)
    try {
      const res = await api.post(`/messaging/conversations/${contactConvoId}/messages/`, { content: contactDraft.trim() })
      setContactMessages(prev => [...prev, res.data])
      setContactDraft('')
    } catch (err) {
      console.error('Failed to send message', err)
    } finally {
      setContactSending(false)
    }
  }

  // Fetches the richer per-user payload (profile/KYC/activity) only when
  // the view modal is actually opened for someone — keeping it off the
  // list endpoint means the All Users table stays cheap for large lists.
  useEffect(() => {
    if (!viewUser) { setViewUserDetail(null); return }
    let cancelled = false
    setLoadingViewUserDetail(true)
    api.get(`/auth/users/${viewUser.id}/`)
      .then(res => { if (!cancelled) setViewUserDetail(res.data) })
      .catch(err => console.error('Failed to fetch user detail', err))
      .finally(() => { if (!cancelled) setLoadingViewUserDetail(false) })
    return () => { cancelled = true }
  }, [viewUser])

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

  const handleSuspendReinstate = async (user: ApiUser, durationDays?: number|null) => {
    const action = user.is_active ? 'suspend' : 'reactivate'
    setUserActionLoading(user.id)
    try {
      const res = await api.patch(`/auth/users/${user.id}/action/`, {
        action,
        ...(action === 'suspend' ? { duration_days: durationDays ?? null } : {}),
      })
      const suspendedUntil = res.data?.suspended_until ?? null
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, is_active: !u.is_active, suspended_until: suspendedUntil } : u))
      if (viewUser?.id === user.id) setViewUser(prev => prev ? { ...prev, is_active: !prev.is_active, suspended_until: suspendedUntil } : prev)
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

  useEffect(() => {
    const fetchQueue = async () => {
      try {
        const res = await api.get('/auth/kyc/queue/')
        const mapped = res.data.map((doc: any) => ({
          id: doc.id,
          name: doc.user_name,
          lastName: doc.user_last_name,
          email: doc.user_email,
          phone: doc.user_phone,
          dob: doc.user_dob,
          age: doc.user_age,
          profile: doc.profile,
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
          side: doc.side,
          documentUrl: doc.document as string | null,
          submitted: new Date(doc.submitted_at).toLocaleString(),
          reviewed: doc.reviewed_at ? new Date(doc.reviewed_at).toLocaleString() : null,
          status: doc.status,
          color: '#C6A15B',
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
    fetchUsers()
    fetchMatches()
  }, [])

  const suspendedCount = users.filter(u => !u.is_active).length
  const counts = {
    kyc:      kyc.filter(e=>e.status==='pending').length,
    reported: reports.filter(e=>e.status==='open').length,
    users:    suspendedCount,
    matches:  matches.filter(e=>e.status==='pending').length,
  }

  const nav = [
    { id:'overview' as Section, icon:'📊', label:'Overview',      badge:0 },
    { id:'kyc'      as Section, icon:'🪪', label:'KYC Queue',    badge:counts.kyc },
    { id:'reported' as Section, icon:'🚩', label:'Reported Users', badge:counts.reported },
    { id:'users'    as Section, icon:'👥', label:'All Users',      badge:counts.users },
    { id:'matches'  as Section, icon:'🔍', label:'Match Review',   badge:counts.matches },
  ]

  const visibleKyc = kyc
    .filter(e=>kycFilter==='all'||e.status===kycFilter)
    .filter(e=>e.name.toLowerCase().includes(kycSearch.trim().toLowerCase()))
  const matchmakingReports = reports.filter(r => r.reported_role !== 'agent')
  const vendorReports = reports.filter(r => r.reported_role === 'agent')
  const visibleReports = (reportedTab === 'vendors' ? vendorReports : matchmakingReports)
    .filter(r => {
      const q = reportSearch.trim().toLowerCase()
      if (!q) return true
      return (r.reported || '').toLowerCase().includes(q) || (r.reporter || '').toLowerCase().includes(q)
    })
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
    <div className="vv-subadmin" style={{minHeight:'100vh',background:'radial-gradient(circle at 14% 8%, rgba(198,161,91,0.10) 0%, transparent 30%), radial-gradient(circle at 88% 18%, rgba(101,29,50,0.05) 0%, transparent 36%), linear-gradient(165deg, #FEFDFB 0%, #FCFBF7 54%, #F4F1EA 100%)',display:'flex',fontFamily:"'Jost',sans-serif"}}>
      <div className="pattern-overlay"/>
      
      {/* ── SIDEBAR ── */}
      <aside style={{width:'232px',background:'rgba(244,241,234,0.82)',backdropFilter:'blur(20px)',
        borderRight:'1px solid rgba(101,29,50,0.2)',display:'flex',flexDirection:'column',
        padding:'24px 14px',gap:'6px',flexShrink:0,position:'relative',zIndex:10}}>
        <div style={{padding:'0 8px 22px',marginBottom:'8px',borderBottom:'1px solid rgba(101,29,50,0.16)',
          display:'flex',alignItems:'center',gap:'10px'}}>
          <div style={{width:'38px',height:'38px',borderRadius:'11px',flexShrink:0,
            background:'linear-gradient(135deg,#7A2740,#651D32)',
            display:'flex',alignItems:'center',justifyContent:'center',
            fontSize:'15px',fontWeight:700,color:'#fff',
            boxShadow:'0 4px 14px rgba(101,29,50,0.32)'}}>V&amp;V</div>
          <div>
            <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'19px',fontWeight:500,
              color:'#651D32',lineHeight:1.15}}>Vows &amp; Venues</div>
            <div style={{fontSize:'9px',letterSpacing:'0.2em',color:'rgba(92,85,77,0.9)',textTransform:'uppercase',marginTop:'1px'}}>Sub Admin</div>
          </div>
        </div>

        {nav.map(item=>{
          const active = section===item.id
          return (
          <button key={item.id} onClick={()=>setSection(item.id)}
            style={{border:'none',width:'100%',textAlign:'left',display:'flex',alignItems:'center',
              gap:'11px',padding:'10px 12px',borderRadius:'11px',cursor:'pointer',
              fontSize:'13.5px',fontWeight:active?600:500,fontFamily:"'Jost',sans-serif",
              position:'relative',transition:'background 0.25s var(--ease-standard), color 0.25s var(--ease-standard), transform 0.15s var(--ease-standard)',
              background:active?'rgba(255,255,255,0.95)':'transparent',
              color:active?'#651D32':'#5C554D',
              boxShadow:active?'0 4px 14px rgba(101,29,50,0.1)':'none'}}
            onMouseEnter={e=>{ if(!active) e.currentTarget.style.background='rgba(255,255,255,0.55)'; e.currentTarget.style.transform='translateX(2px)' }}
            onMouseLeave={e=>{ if(!active) e.currentTarget.style.background='transparent'; e.currentTarget.style.transform='translateX(0)' }}>
            {active && (
              <span className="scale-in" style={{position:'absolute',left:0,top:'18%',bottom:'18%',width:'3px',
                borderRadius:'0 3px 3px 0',background:'linear-gradient(180deg,#651D32,#C6A15B)',transformOrigin:'center'}}/>
            )}
            <span style={{width:'28px',height:'28px',borderRadius:'8px',flexShrink:0,
              display:'flex',alignItems:'center',justifyContent:'center',fontSize:'14px',
              transition:'background 0.25s var(--ease-standard), transform 0.25s var(--ease-spring)',
              transform:active?'scale(1.06)':'scale(1)',
              background:active?'rgba(198,161,91,0.18)':'rgba(101,29,50,0.06)'}}>{item.icon}</span>
            <span style={{flex:1}}>{item.label}</span>
            {item.badge>0&&(
              <span style={{fontSize:'10px',fontWeight:700,padding:'1px 7px',borderRadius:'99px',
                background:'rgba(220,38,38,0.85)',color:'#fff',
                animation:'bell-pulse-ring 2.4s ease-out infinite',
                ['--bell-pulse-color' as any]:'rgba(220,38,38,0.45)'}}>{item.badge}</span>
            )}
          </button>
          )
        })}

        <div style={{marginTop:'auto',paddingTop:'16px',borderTop:'1px solid rgba(101,29,50,0.16)'}}>
          <button onClick={()=>setShowProfile(!showProfile)}
            style={{width:'100%',background:'none',border:'none',cursor:'pointer',
              display:'flex',alignItems:'center',gap:'10px',padding:'8px',
              borderRadius:'10px',transition:'background 0.2s'}}
            onMouseEnter={e=>{ e.currentTarget.style.background='rgba(101,29,50,0.06)' }}
            onMouseLeave={e=>{ e.currentTarget.style.background='none' }}>
            <div style={{width:'36px',height:'36px',borderRadius:'50%',flexShrink:0,
              background:'linear-gradient(135deg,#7A2740,#651D32)',
              display:'flex',alignItems:'center',justifyContent:'center',
              fontSize:'12px',fontWeight:600,color:'#fff',
              boxShadow:'0 0 12px rgba(101,29,50,0.35)'}}>
              {ADMIN.avatar}
            </div>
            <div style={{textAlign:'left',flex:1,minWidth:0}}>
              <div style={{fontSize:'12px',fontWeight:500,color:'#651D32',
                overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{ADMIN.name.split(' ')[0]}</div>
              <div style={{fontSize:'10px',color:'#5C554D',display:'flex',alignItems:'center',gap:'4px'}}>
                <span style={{width:'5px',height:'5px',borderRadius:'50%',background:'#4ade80',display:'inline-block'}}/>
                Online
              </div>
            </div>
          </button>

          <button onClick={()=>{
              localStorage.removeItem('access_token')
              localStorage.removeItem('refresh_token')
              router.push('/registration/login')
            }}
            style={{width:'100%',background:'none',border:'none',cursor:'pointer',
              display:'flex',alignItems:'center',gap:'10px',padding:'8px',marginTop:'4px',
              borderRadius:'10px',transition:'background 0.2s',color:'#5C554D',
              fontSize:'12.5px',fontWeight:500,fontFamily:"'Jost',sans-serif"}}
            onMouseEnter={e=>{ e.currentTarget.style.background='rgba(220,38,38,0.08)'; e.currentTarget.style.color='#dc2626' }}
            onMouseLeave={e=>{ e.currentTarget.style.background='none'; e.currentTarget.style.color='#5C554D' }}>
            <span style={{width:'28px',height:'28px',borderRadius:'8px',flexShrink:0,
              display:'flex',alignItems:'center',justifyContent:'center',fontSize:'14px',
              background:'rgba(101,29,50,0.06)'}}>🚪</span>
            Logout
          </button>

          {showProfile&&(
            <div className="scale-in" style={{position:'absolute',bottom:'90px',left:'12px',right:'12px',
              background:'linear-gradient(145deg, rgba(255,255,255,0.98) 0%, rgba(244,241,234,0.98) 100%)',backdropFilter:'blur(20px)',
              border:'1px solid rgba(101,29,50,0.2)',borderRadius:'14px',padding:'16px',zIndex:100,
              boxShadow:'0 20px 60px rgba(101,29,50,0.2)',transformOrigin:'bottom center'}}>
              <div style={{textAlign:'center',marginBottom:'14px'}}>
                <div style={{width:'56px',height:'56px',borderRadius:'50%',margin:'0 auto 8px',
                  background:'linear-gradient(135deg,#7A2740,#651D32)',
                  display:'flex',alignItems:'center',justifyContent:'center',
                  fontSize:'20px',fontWeight:600,color:'#fff',
                  boxShadow:'0 0 20px rgba(101,29,50,0.35)'}}>
                  {ADMIN.avatar}
                </div>
                <div style={{fontSize:'14px',fontWeight:500,color:'#651D32'}}>{ADMIN.name}</div>
                <div style={{fontSize:'11px',color:'#5C554D',marginTop:'2px'}}>{ADMIN.role}</div>
              </div>
              <div className="gold-rule" style={{marginBottom:'12px'}}/>
              {[
                ['✉', ADMIN.email],['📱', ADMIN.phone],['📅','Since '+ADMIN.since],
              ].map(([ic,val])=>(
                <div key={val} style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'7px'}}>
                  <span style={{fontSize:'12px'}}>{ic}</span>
                  <span style={{fontSize:'11px',color:'#5C554D',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{val}</span>
                </div>
              ))}
              <div className="gold-rule" style={{margin:'12px 0 10px'}}/>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:'6px',textAlign:'center'}}>
                {[['Reviewed',kycCounts.approved+kycCounts.rejected],['Approved',kycCounts.approved],['Rejected',kycCounts.rejected]].map(([l,v])=>(
                  <div key={String(l)} style={{background:'rgba(101,29,50,0.08)',borderRadius:'8px',padding:'6px 2px',border:'1px solid rgba(101,29,50,0.16)'}}>
                    <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'18px',
                      background:'linear-gradient(135deg,#651D32,#4E1626)',WebkitBackgroundClip:'text',
                      WebkitTextFillColor:'transparent',backgroundClip:'text'}}>{v}</div>
                    <div style={{fontSize:'9px',color:'#5C554D',letterSpacing:'0.05em'}}>{l}</div>
                  </div>
                ))}
              </div>
              <button onClick={()=>setShowProfile(false)} style={{width:'100%',marginTop:'10px',
                padding:'7px',borderRadius:'8px',background:'rgba(101,29,50,0.12)',
                border:'1px solid rgba(101,29,50,0.35)',color:'#651D32',
                fontSize:'11px',cursor:'pointer',fontFamily:"'Jost',sans-serif"}}>
                Close
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden',position:'relative',zIndex:5}}>
        <header style={{padding:'18px 28px',borderBottom:'1px solid rgba(101,29,50,0.16)',
          background:'rgba(255,255,255,0.8)',backdropFilter:'blur(10px)',
          display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0}}>
          <div>
            <h1 style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'26px',fontWeight:400,
              background:'linear-gradient(135deg,#651D32,#4E1626)',WebkitBackgroundClip:'text',
              WebkitTextFillColor:'transparent',backgroundClip:'text',lineHeight:1.2}}>
              {section==='overview'&&'System Overview'}
              {section==='kyc'&&'KYC Review Queue'}
              {section==='reported'&&'Reported Users'}
              {section==='users'&&'All Users'}
              {section==='matches'&&'Match Review'}
            </h1>
            <p style={{fontSize:'12px',color:'#5C554D',marginTop:'2px',fontWeight:300}}>
              {section==='overview'&&'What’s happening across the platform, at a glance'}
              {section==='kyc'&&'Review and verify identity documents'}
              {section==='reported'&&'Investigate flagged profiles and incidents'}
              {section==='users'&&'Manage all registered users and their roles'}
              {section==='matches'&&'Manage profile payment verifications'}
            </p>
          </div>
          
          {section==='users'&&(
            <div style={{position:'relative'}}>
              <input value={userSearch} onChange={e=>setUserSearch(e.target.value)}
                placeholder="Search users…"
                style={{height:'38px',paddingLeft:'36px',paddingRight:'14px',width:'220px',
                  background:'rgba(255,255,255,0.85)',border:'1px solid rgba(101,29,50,0.2)',
                  borderRadius:'10px',color:'#651D32',fontSize:'13px',
                  fontFamily:"'Jost',sans-serif",outline:'none'}}/>
              <span style={{position:'absolute',left:'12px',top:'50%',transform:'translateY(-50%)',
                color:'#9B7D3F',fontSize:'14px'}}>🔍</span>
            </div>
          )}

          {section==='matches'&&(
            <div style={{position:'relative'}}>
              <input value={matchSearch} onChange={e=>setMatchSearch(e.target.value)}
                placeholder="Search by name…"
                style={{height:'38px',paddingLeft:'36px',paddingRight:'14px',width:'220px',
                  background:'rgba(255,255,255,0.85)',border:'1px solid rgba(101,29,50,0.2)',
                  borderRadius:'10px',color:'#651D32',fontSize:'13px',
                  fontFamily:"'Jost',sans-serif",outline:'none'}}/>
              <span style={{position:'absolute',left:'12px',top:'50%',transform:'translateY(-50%)',
                color:'#9B7D3F',fontSize:'14px'}}>🔍</span>
            </div>
          )}

          {section==='kyc'&&(
            <div style={{position:'relative'}}>
              <input value={kycSearch} onChange={e=>setKycSearch(e.target.value)}
                placeholder="Search by name…"
                style={{height:'38px',paddingLeft:'36px',paddingRight:'14px',width:'220px',
                  background:'rgba(255,255,255,0.85)',border:'1px solid rgba(101,29,50,0.2)',
                  borderRadius:'10px',color:'#651D32',fontSize:'13px',
                  fontFamily:"'Jost',sans-serif",outline:'none'}}/>
              <span style={{position:'absolute',left:'12px',top:'50%',transform:'translateY(-50%)',
                color:'#9B7D3F',fontSize:'14px'}}>🔍</span>
            </div>
          )}

          {section==='reported'&&(
            <div style={{position:'relative'}}>
              <input value={reportSearch} onChange={e=>setReportSearch(e.target.value)}
                placeholder="Search by name…"
                style={{height:'38px',paddingLeft:'36px',paddingRight:'14px',width:'220px',
                  background:'rgba(255,255,255,0.85)',border:'1px solid rgba(101,29,50,0.2)',
                  borderRadius:'10px',color:'#651D32',fontSize:'13px',
                  fontFamily:"'Jost',sans-serif",outline:'none'}}/>
              <span style={{position:'absolute',left:'12px',top:'50%',transform:'translateY(-50%)',
                color:'#9B7D3F',fontSize:'14px'}}>🔍</span>
            </div>
          )}
        </header>

        <div key={section} className="vv-subadmin-section" style={{flex:1,overflow:'auto',padding:'20px 28px'}}>
          {/* ════ OVERVIEW SECTION ════ */}
          {section==='overview'&&<OverviewPanel/>}

          {/* ════ KYC SECTION ════ */}
          {section==='kyc'&&(<>
            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'12px',marginBottom:'20px'}}>
              {[['All',kycCounts.all,'rgba(101,29,50,0.8)'],['Pending',kycCounts.pending,'rgba(234,88,12,0.8)'],
                ['Approved',kycCounts.approved,'rgba(34,197,94,0.7)'],['Rejected',kycCounts.rejected,'rgba(220,38,38,0.7)']].map(([l,v,c],idx)=>(
                <div key={String(l)} className="stagger-item hover-lift" style={{animationDelay:`${idx*50}ms`,
                  background:'rgba(255,255,255,0.7)',border:'1px solid rgba(101,29,50,0.15)',
                  borderRadius:'12px',padding:'14px 16px',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                  <span style={{fontSize:'12px',color:'#5C554D',fontWeight:400}}>{l}</span>
                  <span style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'26px',color:String(c),fontWeight:300}}>{v}</span>
                </div>
              ))}
            </div>
            
            <div style={{display:'flex',gap:'8px',marginBottom:'16px'}}>
              {(['all','pending','approved','rejected'] as const).map(f=>(
                <button key={f} onClick={()=>setKycFilter(f)}
                  style={{padding:'5px 14px',borderRadius:'99px',fontSize:'12px',cursor:'pointer',
                    fontFamily:"'Jost',sans-serif",transition:'all 0.2s',
                    background:kycFilter===f?'rgba(244,241,234,0.96)':'rgba(255,255,255,0.78)',
                    color:kycFilter===f?'#651D32':'#5C554D',
                    boxShadow:kycFilter===f?'0 4px 10px rgba(101,29,50,0.18)':'none',
                    border:kycFilter===f?'1px solid rgba(101,29,50,0.3)':'1px solid rgba(101,29,50,0.12)'}}>
                  {f.charAt(0).toUpperCase()+f.slice(1)} ({kycCounts[f]})
                </button>
              ))}
            </div>

            {loadingKyc ? (
              <KycQueueSkeleton/>
            ) : visibleKyc.length===0 ? (
              <div style={{padding:'40px',textAlign:'center',color:'#5C554D',fontSize:'13px'}}>No documents found</div>
            ) : (
            <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
              {visibleKyc.map((entry,idx)=>(
                <div key={entry.id} onClick={()=>setExpanded(expanded===entry.id?null:entry.id)}
                  className="stagger-item" style={{animationDelay:`${Math.min(idx,10)*35}ms`,
                    background:'rgba(255,255,255,0.72)',border:`1px solid ${expanded===entry.id?'rgba(101,29,50,0.3)':'rgba(101,29,50,0.12)'}`,
                    borderRadius:'14px',overflow:'hidden',cursor:'pointer',
                    transition:'border-color 0.25s var(--ease-standard), box-shadow 0.25s var(--ease-standard), transform 0.2s var(--ease-standard)',
                    boxShadow:expanded===entry.id?'0 0 24px rgba(101,29,50,0.12)':'none'}}
                  onMouseEnter={e=>{ if(expanded!==entry.id) e.currentTarget.style.transform='translateY(-1px)' }}
                  onMouseLeave={e=>{ e.currentTarget.style.transform='translateY(0)' }}>
                  <div style={{padding:'14px 18px',display:'flex',alignItems:'center',gap:'12px'}}>
                    <div style={{width:'40px',height:'40px',borderRadius:'50%',flexShrink:0,
                      display:'flex',alignItems:'center',justifyContent:'center',
                      background:`${entry.color}18`,border:`1px solid ${entry.color}40`,
                      fontSize:'13px',fontWeight:600,color:entry.color}}>{entry.initials}</div>
                    <div style={{flex:1}}>
                      <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                        <span style={{fontSize:'14px',fontWeight:500,color:'#2E2B2B'}}>{entry.name}</span>
                        <Pill label={entry.status}
                          color={entry.status==='approved'?'rgba(34,197,94,0.9)':entry.status==='rejected'?'rgba(220,38,38,0.9)':'rgba(101,29,50,0.85)'}
                          bg={entry.status==='approved'?'rgba(34,197,94,0.08)':entry.status==='rejected'?'rgba(220,38,38,0.08)':'rgba(101,29,50,0.08)'}/>
                      </div>
                      <div style={{fontSize:'11px',color:'#5C554D',marginTop:'2px'}}>
                        {entry.role} · {entry.docType} · {entry.submitted}
                      </div>
                    </div>
                    <button onClick={e=>{ e.stopPropagation(); setViewKyc(entry) }}
                      style={{padding:'6px 12px',borderRadius:'8px',fontSize:'11px',fontWeight:500,cursor:'pointer',
                        fontFamily:"'Jost',sans-serif",background:'rgba(101,29,50,0.06)',
                        border:'1px solid rgba(101,29,50,0.2)',color:'#651D32',flexShrink:0}}>
                      View
                    </button>
                    <span style={{color:'#9B7D3F',fontSize:'12px',transition:'transform 0.2s',
                      display:'inline-block',transform:expanded===entry.id?'rotate(180deg)':'rotate(0)'}}>▼</span>
                  </div>

                  {expanded===entry.id&&(
                    <div className="fade-in-up" style={{padding:'0 18px 16px',borderTop:'1px solid rgba(101,29,50,0.1)'}}>
                      <p style={{fontSize:'11px',color:'#5C554D',marginBottom:'10px',marginTop:'12px',letterSpacing:'0.1em',textTransform:'uppercase'}}>Documents submitted</p>
                      <div style={{display:'flex',flexWrap:'wrap',gap:'8px',marginBottom:'14px'}}>
                        {entry.documentUrl ? (
                          <a href={entry.documentUrl} target="_blank" rel="noopener noreferrer"
                            onClick={e=>e.stopPropagation()}
                            style={{display:'flex',alignItems:'center',gap:'6px',textDecoration:'none',
                            background:'rgba(255,255,255,0.86)',border:'1px solid rgba(101,29,50,0.15)',
                            borderRadius:'8px',padding:'6px 12px',fontSize:'12px',color:'#651D32',cursor:'pointer'}}>
                            📄 {entry.docType} ({entry.side}) — Open ↗
                          </a>
                        ) : (
                          <div style={{display:'flex',alignItems:'center',gap:'6px',
                            background:'rgba(148,163,184,0.08)',border:'1px solid rgba(148,163,184,0.2)',
                            borderRadius:'8px',padding:'6px 12px',fontSize:'12px',color:'#5C554D'}}>
                            📄 No file attached
                          </div>
                        )}
                      </div>
                      {entry.status==='pending'&&(<>
                        <label onClick={e=>e.stopPropagation()}
                          style={{display:'flex',alignItems:'flex-start',gap:'8px',marginBottom:'12px',cursor:'pointer'}}>
                          <input type="checkbox" checked={!!kycVerifiedChecks[entry.id]}
                            onChange={e=>setKycVerifiedChecks(prev=>({...prev,[entry.id]:e.target.checked}))}
                            style={{marginTop:'2px',cursor:'pointer'}}/>
                          <span style={{fontSize:'12px',color:'#5C554D',lineHeight:1.4}}>
                            I have checked the details and documents of this person, verified their identity, and take accountability for this decision.
                          </span>
                        </label>
                        <div style={{display:'flex',gap:'10px'}}>
                          <button disabled={!kycVerifiedChecks[entry.id]} onClick={async e=>{
                            e.stopPropagation()
                            try {
                              await api.patch(`/auth/kyc/${entry.id}/review/`, { status: 'approved' })
                              setKyc(prev=>prev.map(k=>k.id===entry.id?{...k,status:'approved' as Status}:k))
                              setExpanded(null)
                            } catch {
                              alert('Failed to approve')
                            }
                            }}
                            style={{flex:1,height:'38px',borderRadius:'9px',border:'none',
                              cursor:kycVerifiedChecks[entry.id]?'pointer':'not-allowed',
                              opacity:kycVerifiedChecks[entry.id]?1:0.45,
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
                      </>)}
                    </div>
                  )}
                </div>
              ))}
            </div>
            )}
          </>)}

          {/* ════ REPORTED SECTION ════ */}
          {section==='reported'&&(<>
            <div style={{display:'flex',gap:'8px',marginBottom:'16px'}}>
              {([
                ['matchmaking','Matchmaking / Couple',matchmakingReports.length],
                ['vendors','Vendors',vendorReports.length],
              ] as const).map(([tab,label,count])=>(
                <button key={tab} onClick={()=>setReportedTab(tab)}
                  style={{padding:'5px 14px',borderRadius:'99px',fontSize:'12px',cursor:'pointer',
                    fontFamily:"'Jost',sans-serif",transition:'all 0.2s',
                    background:reportedTab===tab?'rgba(244,241,234,0.96)':'rgba(255,255,255,0.78)',
                    color:reportedTab===tab?'#651D32':'#5C554D',
                    boxShadow:reportedTab===tab?'0 4px 10px rgba(101,29,50,0.18)':'none',
                    border:reportedTab===tab?'1px solid rgba(101,29,50,0.3)':'1px solid rgba(101,29,50,0.12)'}}>
                  {label} ({count})
                </button>
              ))}
            </div>
            {visibleReports.length===0 ? (
              <div style={{padding:'40px',textAlign:'center',color:'#5C554D',fontSize:'13px'}}>No reports found</div>
            ) : (
            <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
              {visibleReports.map((r,idx)=>{
                const busy = reportActionLoading === r.id
                const reportedUser = users.find(u => u.id === r.reported_id)
                const userBusy = reportedUser ? userActionLoading === reportedUser.id : false
                const isVendorReport = r.reported_role === 'agent'
                return (
                <div key={r.id} className="stagger-item hover-lift" style={{animationDelay:`${Math.min(idx,10)*35}ms`,
                  background:'rgba(255,255,255,0.72)',border:'1px solid rgba(101,29,50,0.12)',borderRadius:'14px',padding:'18px 20px'}}>
                  <div style={{display:'flex',alignItems:'flex-start',gap:'12px'}}>
                    <div style={{width:'38px',height:'38px',borderRadius:'50%',flexShrink:0,
                      background:reportStatusBg[r.status] ?? reportStatusBg.open,border:`1px solid ${(reportStatusColor[r.status] ?? reportStatusColor.open)}40`,
                      display:'flex',alignItems:'center',justifyContent:'center',fontSize:'16px'}}>🚩</div>
                    <div style={{flex:1}}>
                      <div style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'4px',flexWrap:'wrap'}}>
                        <span style={{fontSize:'14px',fontWeight:500,color:'#2E2B2B'}}>
                          {r.reported}
                        </span>
                        <span style={{fontSize:'11px',color:'#5C554D'}}>({r.reported_email})</span>
                        <Pill label={r.status} color={reportStatusColor[r.status] ?? reportStatusColor.open} bg={reportStatusBg[r.status] ?? reportStatusBg.open}/>
                        {reportedUser && (
                          <Pill label={reportedUser.is_active ? 'active' : 'suspended'}
                            color={reportedUser.is_active ? 'rgba(34,197,94,0.8)' : 'rgba(220,38,38,0.8)'}
                            bg={reportedUser.is_active ? 'rgba(34,197,94,0.06)' : 'rgba(220,38,38,0.06)'}/>
                        )}
                      </div>
                      <p style={{fontSize:'13px',color:'#5C554D',marginBottom:'4px',lineHeight:1.5}}>
                        <strong>{REASON_LABELS[r.reason] ?? r.reason}</strong>
                        {r.description && <>: {r.description}</>}
                      </p>
                      <p style={{fontSize:'11px',color:'#5C554D'}}>
                        Reported by <strong style={{color:'#651D32'}}>{r.reporter}</strong> ({r.reporter_email}) · {formatDate(r.created_at)}
                      </p>
                    </div>
                    <div style={{display:'flex',gap:'6px',flexShrink:0,flexWrap:'wrap',justifyContent:'flex-end',maxWidth:'220px'}}>
                      {r.status==='open'&&(<>
                        <button disabled={busy} onClick={()=>handleReportAction(r.id,'actioned')}
                          style={{padding:'6px 12px',borderRadius:'8px',fontSize:'11px',cursor:busy?'wait':'pointer',fontFamily:"'Jost',sans-serif",
                            opacity:busy?0.5:1,background:'rgba(34,197,94,0.1)',border:'1px solid rgba(34,197,94,0.3)',color:'#16a34a'}}>
                          ✓ Actioned
                        </button>
                        <button disabled={busy} onClick={()=>handleReportAction(r.id,'dismissed')}
                          style={{padding:'6px 12px',borderRadius:'8px',fontSize:'11px',cursor:busy?'wait':'pointer',fontFamily:"'Jost',sans-serif",
                            opacity:busy?0.5:1,background:'rgba(255,255,255,0.86)',border:'1px solid rgba(101,29,50,0.2)',color:'#5C554D'}}>
                          Dismiss
                        </button>
                      </>)}
                      {isVendorReport && (
                        <button onClick={()=>openContact({ id: r.reporter_id, name: r.reporter, email: r.reporter_email })}
                          style={{padding:'6px 12px',borderRadius:'8px',fontSize:'11px',cursor:'pointer',fontFamily:"'Jost',sans-serif",
                            background:'rgba(101,29,50,0.06)',border:'1px solid rgba(101,29,50,0.2)',color:'#651D32'}}>
                          💬 Contact User
                        </button>
                      )}
                      {isVendorReport && (
                        <button onClick={()=>openContact({ id: r.reported_id, name: r.reported, email: r.reported_email })}
                          style={{padding:'6px 12px',borderRadius:'8px',fontSize:'11px',cursor:'pointer',fontFamily:"'Jost',sans-serif",
                            background:'rgba(101,29,50,0.06)',border:'1px solid rgba(101,29,50,0.2)',color:'#651D32'}}>
                          💬 Contact Vendor
                        </button>
                      )}
                      {reportedUser && (
                        <button disabled={userBusy} onClick={()=>reportedUser.is_active ? setSuspendTarget(reportedUser) : handleSuspendReinstate(reportedUser)}
                          style={{padding:'6px 12px',borderRadius:'8px',fontSize:'11px',cursor:userBusy?'wait':'pointer',fontFamily:"'Jost',sans-serif",
                            opacity:userBusy?0.5:1,
                            background:reportedUser.is_active?'rgba(220,38,38,0.08)':'rgba(34,197,94,0.08)',
                            border:`1px solid ${reportedUser.is_active?'rgba(220,38,38,0.25)':'rgba(34,197,94,0.25)'}`,
                            color:reportedUser.is_active?'#dc2626':'#16a34a'}}>
                          {reportedUser.is_active ? 'Suspend' : 'Reinstate'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )})}
            </div>
            )}
          </>)}

          {/* ════ USERS SECTION ════ */}
          {section==='users'&&(
            loadingUsers ? (
              <UsersTableSkeleton/>
            ) : visibleUsers.length===0 ? (
              <div style={{padding:'40px',textAlign:'center',color:'#5C554D',fontSize:'13px'}}>No users found</div>
            ) : (
            <div style={{background:'rgba(255,255,255,0.72)',border:'1px solid rgba(101,29,50,0.12)',borderRadius:'14px',overflow:'hidden'}}>
              <table style={{width:'100%',borderCollapse:'collapse'}}>
                <thead>
                  <tr style={{borderBottom:'1px solid rgba(101,29,50,0.12)'}}>
                    {['User','Role','Joined','Verified','Status','Actions'].map(h=>(
                      <th key={h} style={{padding:'12px 16px',textAlign:'left',fontSize:'10px',
                        letterSpacing:'0.12em',textTransform:'uppercase',color:'#5C554D',fontWeight:500}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleUsers.map((u,i)=>{
                    const fullName = `${u.first_name} ${u.last_name}`.trim() || u.email
                    return (
                    <tr key={u.id} className="stagger-item" style={{animationDelay:`${Math.min(i,12)*30}ms`,
                      borderBottom:'1px solid rgba(101,29,50,0.08)',
                      transition:'background 0.15s var(--ease-standard)',
                      background:i%2===0?'transparent':'rgba(244,241,234,0.55)'}}
                      onMouseEnter={e=>{ e.currentTarget.style.background='rgba(198,161,91,0.08)' }}
                      onMouseLeave={e=>{ e.currentTarget.style.background=i%2===0?'transparent':'rgba(244,241,234,0.55)' }}>
                      <td style={{padding:'12px 16px'}}>
                        <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
                          <div style={{width:'32px',height:'32px',borderRadius:'50%',flexShrink:0,
                            background:'linear-gradient(135deg,rgba(122,39,64,0.9),rgba(101,29,50,0.95))',
                            display:'flex',alignItems:'center',justifyContent:'center',
                            fontSize:'11px',fontWeight:600,color:'#fff'}}>
                            {initialsOf(u.first_name, u.last_name)}
                          </div>
                          <div>
                            <div style={{fontSize:'13px',fontWeight:500,color:'#2E2B2B'}}>{fullName}</div>
                            <div style={{fontSize:'11px',color:'#5C554D'}}>{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{padding:'12px 16px',fontSize:'12px',color:'#5C554D',textTransform:'capitalize'}}>{u.role}</td>
                      <td style={{padding:'12px 16px',fontSize:'12px',color:'#5C554D'}}>{formatDate(u.date_joined)}</td>
                      <td style={{padding:'12px 16px'}}>
                        <Pill label={u.is_verified ? 'verified' : 'unverified'}
                          color={u.is_verified ? 'rgba(34,197,94,0.8)' : 'rgba(101,29,50,0.75)'}
                          bg={u.is_verified ? 'rgba(34,197,94,0.06)' : 'rgba(101,29,50,0.08)'}/>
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
                            background:'rgba(255,255,255,0.86)',border:'1px solid rgba(101,29,50,0.2)',color:'#5C554D'}}>View</button>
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
              <MatchesSkeleton/>
            ) : matches.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#5C554D', fontSize: '13px' }}>
                No match profiles pending verification.
              </div>
            ) : (() => {
              const q = matchSearch.trim().toLowerCase()
              const filteredMatches = q
                ? matches.filter(m =>
                    (m.seeker_name || '').toLowerCase().includes(q) ||
                    (m.matched_partner_name || '').toLowerCase().includes(q))
                : matches

              const inCoupleRoom = filteredMatches.filter(m => m.couple_status !== 'confirmed' && m.couple_status !== 'withdrawn')
              const alreadyMatched = filteredMatches.filter(m => m.couple_status === 'confirmed')
              const withdrawnMatches = filteredMatches.filter(m => m.couple_status === 'withdrawn')

              const statusPill = (m: any) => {
                if (m.couple_status === 'confirmed') return <Pill label="Confirmed Couple" color="rgba(101,29,50,0.9)" bg="rgba(101,29,50,0.08)" />
                if (m.couple_status === 'pending')   return <Pill label="Awaiting Confirmation" color="rgba(198,161,91,0.9)" bg="rgba(198,161,91,0.12)" />
                if (m.couple_status === 'withdrawn') return <Pill label="Withdrawn" color="rgba(220,38,38,0.85)" bg="rgba(220,38,38,0.08)" />
                return <Pill label="Not in Couple Room" color="rgba(148,163,184,0.9)" bg="rgba(148,163,184,0.08)" />
              }

              const renderCard = (m: any, idx: number) => (
                <div key={m.id} className="stagger-item hover-lift" style={{ animationDelay: `${idx * 40}ms`,
                  background: 'rgba(255,255,255,0.78)', border: '1px solid rgba(101,29,50,0.12)', borderRadius: '16px',
                  padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', flex: 1, minWidth: 0 }}>
                      <div style={{ width: '42px', height: '42px', borderRadius: '50%', flexShrink: 0,
                        background: 'linear-gradient(135deg,rgba(122,39,64,0.9),rgba(101,29,50,0.95))',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '14px', fontWeight: 600, color: '#fff' }}>
                        {initialsOf(m.seeker_name || 'U', '')}
                      </div>
                      <span style={{ fontSize: '12px', fontWeight: 500, color: '#2E2B2B', textAlign: 'center',
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
                        {m.seeker_name || 'User'}
                      </span>
                    </div>

                    <span style={{ fontSize: '16px', color: '#C6A15B', flexShrink: 0, marginTop: '-18px' }}>➔</span>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', flex: 1, minWidth: 0 }}>
                      <div style={{ width: '42px', height: '42px', borderRadius: '50%', flexShrink: 0,
                        background: 'linear-gradient(135deg,rgba(198,161,91,0.9),rgba(155,125,63,0.95))',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '14px', fontWeight: 600, color: '#fff' }}>
                        {initialsOf(m.matched_partner_name || 'M', '')}
                      </div>
                      <span style={{ fontSize: '12px', fontWeight: 500, color: '#2E2B2B', textAlign: 'center',
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
                        {m.matched_partner_name || 'Matched Profile'}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
                    <Pill label="Paid" color="rgba(34,197,94,0.8)" bg="rgba(34,197,94,0.08)" />
                    {statusPill(m)}
                  </div>

                  <div style={{ borderTop: '1px solid rgba(101,29,50,0.1)', paddingTop: '10px',
                    display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#5C554D' }}>
                    <span>LKR {m.amount || '0.00'}</span>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '55%' }}>
                      Ref: {m.transaction_reference || 'N/A'}
                    </span>
                  </div>
                </div>
              )

              const cardGrid = (rows: any[]) => (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '14px' }}>
                  {rows.map(renderCard)}
                </div>
              )

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
                  <div>
                    <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#651D32', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      🏠 In Couple Room ({inCoupleRoom.length})
                    </h3>
                    {inCoupleRoom.length === 0 ? (
                      <div style={{ padding: '20px', textAlign: 'center', color: '#5C554D', fontSize: '12px' }}>Nobody currently in the Couple Room.</div>
                    ) : cardGrid(inCoupleRoom)}
                  </div>

                  <div>
                    <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#651D32', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      💍 Already Matched ({alreadyMatched.length})
                    </h3>
                    {alreadyMatched.length === 0 ? (
                      <div style={{ padding: '20px', textAlign: 'center', color: '#5C554D', fontSize: '12px' }}>No confirmed couples yet.</div>
                    ) : cardGrid(alreadyMatched)}
                  </div>

                  <div>
                    <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#651D32', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      🚫 Withdrawn ({withdrawnMatches.length})
                    </h3>
                    {withdrawnMatches.length === 0 ? (
                      <div style={{ padding: '20px', textAlign: 'center', color: '#5C554D', fontSize: '12px' }}>No withdrawn matches.</div>
                    ) : cardGrid(withdrawnMatches)}
                  </div>
                </div>
              )
            })()
          )}
        </div>
      </main> 

      {/* ── VIEW USER MODAL ── */}
      {viewUser && (
        <div onClick={()=>setViewUser(null)} className="fade-in" style={{position:'fixed',inset:0,background:'rgba(46,43,43,0.45)',
          backdropFilter:'blur(4px)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:200}}>
          <div onClick={e=>e.stopPropagation()} className="scale-in" style={{width:'460px',maxWidth:'90vw',maxHeight:'85vh',overflowY:'auto',
            background:'linear-gradient(145deg, rgba(255,255,255,0.98) 0%, rgba(244,241,234,0.98) 100%)',border:'1px solid rgba(101,29,50,0.2)',
            borderRadius:'16px',padding:'24px',boxShadow:'0 24px 70px rgba(101,29,50,0.22)'}}>
            <div style={{display:'flex',alignItems:'center',gap:'14px',marginBottom:'18px'}}>
              <div style={{width:'52px',height:'52px',borderRadius:'50%',flexShrink:0,
                background:'linear-gradient(135deg,rgba(122,39,64,0.9),rgba(101,29,50,0.95))',
                display:'flex',alignItems:'center',justifyContent:'center',
                fontSize:'16px',fontWeight:600,color:'#fff'}}>
                {initialsOf(viewUser.first_name, viewUser.last_name)}
              </div>
              <div>
                <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'20px',color:'#651D32'}}>
                  {viewUser.first_name} {viewUser.last_name}
                </div>
                <div style={{fontSize:'12px',color:'#5C554D'}}>{viewUser.email}</div>
              </div>
            </div>
            <div className="gold-rule" style={{marginBottom:'16px'}}/>

            {/* ── Account ── */}
            <div style={{display:'flex',flexDirection:'column',gap:'10px',marginBottom:'18px'}}>
              {[
                ['Role', viewUser.role],
                ['Phone', viewUser.phone || '—'],
                ['Joined', formatDate(viewUser.date_joined)],
                ['Account status', viewUser.is_active ? 'Active' : 'Suspended'],
                ...(!viewUser.is_active ? [[
                  'Suspended until',
                  viewUser.suspended_until ? formatDate(viewUser.suspended_until) : 'Permanent',
                ]] : []),
              ].map(([label, val])=>(
                <div key={label} style={{display:'flex',justifyContent:'space-between',fontSize:'13px'}}>
                  <span style={{color:'#5C554D'}}>{label}</span>
                  <span style={{color:'#2E2B2B',fontWeight:500}}>{val}</span>
                </div>
              ))}
            </div>

            {loadingViewUserDetail && (
              <div style={{fontSize:'12px',color:'#5C554D',padding:'8px 0'}}>Loading more details…</div>
            )}

            {/* ── KYC ── */}
            {viewUserDetail?.kyc && (
              <>
                <div style={{fontSize:'11px',letterSpacing:'0.1em',textTransform:'uppercase',color:'#9f7d3f',fontWeight:600,margin:'16px 0 10px'}}>
                  KYC Verification
                </div>
                <div style={{display:'flex',flexDirection:'column',gap:'10px',marginBottom:'18px'}}>
                  {([
                    ['Status', viewUserDetail.kyc.status],
                    ['Document type', viewUserDetail.kyc.doc_type],
                    ['Documents submitted', String(viewUserDetail.kyc.document_count)],
                    ['Submitted', formatDate(viewUserDetail.kyc.submitted_at)],
                    ['Reviewed', viewUserDetail.kyc.reviewed_at ? formatDate(viewUserDetail.kyc.reviewed_at) : 'Not yet reviewed'],
                  ] as const).map(([label, val])=>(
                    <div key={label} style={{display:'flex',justifyContent:'space-between',fontSize:'13px'}}>
                      <span style={{color:'#5C554D'}}>{label}</span>
                      <span style={{color:'#2E2B2B',fontWeight:500,textTransform:'capitalize'}}>{val}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* ── Activity ── */}
            {viewUserDetail?.activity && (
              <>
                <div style={{fontSize:'11px',letterSpacing:'0.1em',textTransform:'uppercase',color:'#9f7d3f',fontWeight:600,margin:'16px 0 10px'}}>
                  Activity
                </div>
                <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
                  {[
                    ...(viewUserDetail.activity.interests_sent !== undefined ? [
                      ['Interests sent', String(viewUserDetail.activity.interests_sent)],
                      ['Interests received', String(viewUserDetail.activity.interests_received)],
                      ['Mutual matches', String(viewUserDetail.activity.mutual_matches)],
                    ] : []),
                    ...(viewUserDetail.activity.couple_status ? [
                      ['Couple status', viewUserDetail.activity.couple_status],
                      ['Couple ID', viewUserDetail.activity.couple_id || '—'],
                    ] : []),
                    ['Reports received', String(viewUserDetail.activity.reports_received)],
                    ['Reports made', String(viewUserDetail.activity.reports_made)],
                  ].map(([label, val])=>(
                    <div key={label} style={{display:'flex',justifyContent:'space-between',fontSize:'13px'}}>
                      <span style={{color:'#5C554D'}}>{label}</span>
                      <span style={{color:'#2E2B2B',fontWeight:500,textTransform:'capitalize'}}>{val}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── SUSPEND DURATION MODAL ── */}
      {suspendTarget && (
        <div onClick={()=>setSuspendTarget(null)} className="fade-in" style={{position:'fixed',inset:0,background:'rgba(46,43,43,0.45)',
          backdropFilter:'blur(4px)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:200}}>
          <div onClick={e=>e.stopPropagation()} className="scale-in" style={{width:'380px',maxWidth:'90vw',
            background:'linear-gradient(145deg, rgba(255,255,255,0.98) 0%, rgba(244,241,234,0.98) 100%)',border:'1px solid rgba(101,29,50,0.2)',
            borderRadius:'16px',padding:'24px',boxShadow:'0 24px 70px rgba(101,29,50,0.22)'}}>
            <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'20px',color:'#651D32',marginBottom:'4px'}}>
              Suspend user
            </div>
            <div style={{fontSize:'12px',color:'#5C554D',marginBottom:'16px'}}>
              {`${suspendTarget.first_name} ${suspendTarget.last_name}`.trim() || suspendTarget.email} · {suspendTarget.email}
            </div>
            <div className="gold-rule" style={{marginBottom:'16px'}}/>
            <p style={{fontSize:'11px',color:'#5C554D',marginBottom:'10px',letterSpacing:'0.1em',textTransform:'uppercase'}}>
              Choose duration
            </p>
            <div style={{display:'flex',flexDirection:'column',gap:'8px',marginBottom:'20px'}}>
              {([
                ['1 day', 1],
                ['7 days', 7],
                ['30 days', 30],
                ['Permanent', null],
              ] as const).map(([label, days], idx)=>(
                <button key={label}
                  disabled={userActionLoading===suspendTarget.id}
                  className="stagger-item"
                  style={{animationDelay:`${idx*45}ms`,
                    width:'100%',textAlign:'left',padding:'10px 14px',borderRadius:'10px',cursor:'pointer',
                    fontFamily:"'Jost',sans-serif",fontSize:'13px',color:'#2E2B2B',
                    background:'rgba(255,255,255,0.86)',border:'1px solid rgba(101,29,50,0.18)',
                    transition:'background 0.15s, transform 0.15s var(--ease-standard)'}}
                  onClick={async ()=>{
                    const target = suspendTarget
                    setSuspendTarget(null)
                    await handleSuspendReinstate(target, days)
                  }}
                  onMouseEnter={e=>{ e.currentTarget.style.background='rgba(220,38,38,0.06)'; e.currentTarget.style.transform='translateX(2px)' }}
                  onMouseLeave={e=>{ e.currentTarget.style.background='rgba(255,255,255,0.86)'; e.currentTarget.style.transform='translateX(0)' }}>
                  {label}
                </button>
              ))}
            </div>
            <button onClick={()=>setSuspendTarget(null)} style={{width:'100%',
              padding:'9px',borderRadius:'9px',background:'rgba(101,29,50,0.06)',
              border:'1px solid rgba(101,29,50,0.2)',color:'#5C554D',
              fontSize:'12px',cursor:'pointer',fontFamily:"'Jost',sans-serif"}}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── VIEW KYC SUBMISSION MODAL ── */}
      {viewKyc && (
        <div onClick={()=>setViewKyc(null)} className="fade-in" style={{position:'fixed',inset:0,background:'rgba(46,43,43,0.45)',
          backdropFilter:'blur(4px)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:200,padding:'20px'}}>
          <div onClick={e=>e.stopPropagation()} className="scale-in" style={{width:'480px',maxWidth:'90vw',maxHeight:'85vh',overflowY:'auto',
            background:'linear-gradient(145deg, rgba(255,255,255,0.98) 0%, rgba(244,241,234,0.98) 100%)',border:'1px solid rgba(101,29,50,0.2)',
            borderRadius:'16px',padding:'24px',boxShadow:'0 24px 70px rgba(101,29,50,0.22)'}}>
            <div style={{display:'flex',alignItems:'center',gap:'14px',marginBottom:'18px'}}>
              <div style={{width:'52px',height:'52px',borderRadius:'50%',flexShrink:0,
                background:'linear-gradient(135deg,rgba(122,39,64,0.9),rgba(101,29,50,0.95))',
                display:'flex',alignItems:'center',justifyContent:'center',
                fontSize:'16px',fontWeight:600,color:'#fff'}}>
                {viewKyc.initials}
              </div>
              <div style={{flex:1}}>
                <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'20px',color:'#651D32'}}>
                  {viewKyc.name} {viewKyc.lastName}
                </div>
                <div style={{fontSize:'12px',color:'#5C554D'}}>{viewKyc.email}</div>
              </div>
              <Pill label={viewKyc.status}
                color={viewKyc.status==='approved'?'rgba(34,197,94,0.9)':viewKyc.status==='rejected'?'rgba(220,38,38,0.9)':'rgba(101,29,50,0.85)'}
                bg={viewKyc.status==='approved'?'rgba(34,197,94,0.08)':viewKyc.status==='rejected'?'rgba(220,38,38,0.08)':'rgba(101,29,50,0.08)'}/>
            </div>

            <div className="gold-rule" style={{marginBottom:'14px'}}/>
            <p style={{fontSize:'11px',color:'#5C554D',marginBottom:'8px',letterSpacing:'0.1em',textTransform:'uppercase'}}>Account details</p>
            <div style={{display:'flex',flexDirection:'column',gap:'8px',marginBottom:'18px'}}>
              {[
                ['Role', viewKyc.role],
                ['Date of birth', viewKyc.dob || '—'],
                ['Age', viewKyc.age ?? '—'],
                ['Gender', viewKyc.profile?.gender || '—'],
              ].map(([label, val])=>(
                <div key={String(label)} style={{display:'flex',justifyContent:'space-between',fontSize:'13px'}}>
                  <span style={{color:'#5C554D'}}>{label}</span>
                  <span style={{color:'#2E2B2B',fontWeight:500}}>{val}</span>
                </div>
              ))}
            </div>

            <p style={{fontSize:'11px',color:'#5C554D',marginBottom:'8px',letterSpacing:'0.1em',textTransform:'uppercase'}}>KYC document</p>
            <div style={{display:'flex',flexDirection:'column',gap:'6px',fontSize:'13px',marginBottom:'14px'}}>
              <div style={{display:'flex',justifyContent:'space-between'}}>
                <span style={{color:'#5C554D'}}>Type / Side</span>
                <span style={{color:'#2E2B2B',fontWeight:500}}>{viewKyc.docType} · {viewKyc.side}</span>
              </div>
              <div style={{display:'flex',justifyContent:'space-between'}}>
                <span style={{color:'#5C554D'}}>Submitted</span>
                <span style={{color:'#2E2B2B',fontWeight:500}}>{viewKyc.submitted}</span>
              </div>
              {viewKyc.reviewed && (
                <div style={{display:'flex',justifyContent:'space-between'}}>
                  <span style={{color:'#5C554D'}}>Reviewed</span>
                  <span style={{color:'#2E2B2B',fontWeight:500}}>{viewKyc.reviewed}</span>
                </div>
              )}
            </div>

            {viewKyc.documentUrl ? (
              <a href={viewKyc.documentUrl} target="_blank" rel="noopener noreferrer"
                style={{display:'block',textAlign:'center',textDecoration:'none',padding:'10px',borderRadius:'10px',
                  background:'rgba(101,29,50,0.08)',border:'1px solid rgba(101,29,50,0.25)',color:'#651D32',
                  fontSize:'13px',fontWeight:500}}>
                📄 Open Document ↗
              </a>
            ) : (
              <div style={{textAlign:'center',padding:'10px',borderRadius:'10px',
                background:'rgba(148,163,184,0.08)',border:'1px solid rgba(148,163,184,0.2)',
                color:'#5C554D',fontSize:'13px'}}>
                No file attached to this submission.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── CONTACT (SUPPORT CHAT) MODAL ── */}
      {contactTarget && (
        <div onClick={()=>setContactTarget(null)} className="fade-in" style={{position:'fixed',inset:0,background:'rgba(46,43,43,0.45)',
          backdropFilter:'blur(4px)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:200,padding:'20px'}}>
          <div onClick={e=>e.stopPropagation()} className="scale-in" style={{width:'440px',maxWidth:'90vw',height:'560px',maxHeight:'85vh',
            display:'flex',flexDirection:'column',
            background:'linear-gradient(145deg, rgba(255,255,255,0.98) 0%, rgba(244,241,234,0.98) 100%)',border:'1px solid rgba(101,29,50,0.2)',
            borderRadius:'16px',padding:'20px',boxShadow:'0 24px 70px rgba(101,29,50,0.22)'}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'12px'}}>
              <div>
                <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'18px',color:'#651D32'}}>{contactTarget.name}</div>
                <div style={{fontSize:'11px',color:'#5C554D'}}>{contactTarget.email}</div>
              </div>
              <button onClick={()=>setContactTarget(null)}
                style={{border:'none',background:'rgba(101,29,50,0.08)',borderRadius:'8px',width:'28px',height:'28px',
                  cursor:'pointer',color:'#651D32',fontSize:'14px'}}>✕</button>
            </div>
            <div className="gold-rule" style={{marginBottom:'12px'}}/>

            <div style={{flex:1,overflowY:'auto',display:'flex',flexDirection:'column',gap:'8px',
              padding:'8px',background:'rgba(101,29,50,0.03)',borderRadius:'10px'}}>
              {contactLoading ? (
                <div style={{margin:'auto',fontSize:'12px',color:'#5C554D'}}>Starting conversation…</div>
              ) : contactMessages.length === 0 ? (
                <div style={{margin:'auto',fontSize:'12px',color:'#5C554D',textAlign:'center'}}>
                  No messages yet. Say hello to start the conversation.
                </div>
              ) : contactMessages.map((m:any)=>{
                const mine = myUserId != null && String(m.sender_id) === String(myUserId)
                return (
                  <div key={m.id} style={{display:'flex',justifyContent:mine?'flex-end':'flex-start'}}>
                    <div style={{maxWidth:'75%',padding:'8px 12px',borderRadius:'12px',fontSize:'13px',
                      background:mine?'#651D32':'#fff',color:mine?'#fff':'#2E2B2B',
                      border:mine?'none':'1px solid rgba(101,29,50,0.12)'}}>
                      {m.content}
                    </div>
                  </div>
                )
              })}
            </div>

            <div style={{display:'flex',gap:'8px',marginTop:'12px'}}>
              <input value={contactDraft} onChange={e=>setContactDraft(e.target.value)}
                onKeyDown={e=>e.key==='Enter' && handleContactSend()}
                placeholder="Type a message…" disabled={contactLoading || !contactConvoId}
                style={{flex:1,height:'40px',padding:'0 14px',borderRadius:'10px',
                  border:'1px solid rgba(101,29,50,0.2)',color:'#2E2B2B',fontSize:'13px',
                  fontFamily:"'Jost',sans-serif",outline:'none'}}/>
              <button onClick={handleContactSend} disabled={contactSending || !contactDraft.trim() || !contactConvoId}
                style={{width:'40px',height:'40px',borderRadius:'10px',border:'none',cursor:'pointer',
                  background:'#651D32',color:'#fff',fontSize:'14px',opacity:(contactSending||!contactDraft.trim())?0.5:1}}>
                ➤
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}