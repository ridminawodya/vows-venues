'use client'
import { useEffect, useMemo, useState } from 'react'
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'
import api from '@/lib/api'

// Validated categorical palette (dataviz skill reference instance) — used for
// chart series specifically, kept separate from the app's burgundy/gold chrome.
const SERIES = {
  blue:    '#2a78d6',
  orange:  '#eb6834',
  aqua:    '#1baf7a',
  yellow:  '#eda100',
  magenta: '#e87ba4',
  green:   '#008300',
  violet:  '#4a3aa7',
  red:     '#e34948',
}
const INK_MUTED = '#898781'
const GRID = '#e1e0d9'

type DayCount = { date: string; count: number }
type SlicedCount = { count: number; [key: string]: string | number }

type OverviewData = {
  users: {
    signups_by_day: DayCount[]
    by_role: SlicedCount[]
    active_count: number
    suspended_count: number
  }
  trust_safety: {
    kyc_by_day: DayCount[]
    kyc_by_status: SlicedCount[]
    reports_by_reason: SlicedCount[]
    reports_by_status: SlicedCount[]
    flags_by_risk: SlicedCount[]
  }
  matchmaking: {
    interests_by_day: DayCount[]
    interests_by_status: SlicedCount[]
    actions_by_type: SlicedCount[]
  }
  wedding_pipeline: {
    proposals_by_status: SlicedCount[]
    engagements_by_status: SlicedCount[]
    couples_by_status: SlicedCount[]
  }
  vendors: {
    packages_by_status: SlicedCount[]
    packages_by_day: DayCount[]
    reviews_by_rating: SlicedCount[]
    vendor_signups_by_day: DayCount[]
  }
}

const CardShell = ({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) => (
  <div className="hover-lift" style={{background:'rgba(255,255,255,0.72)',border:'1px solid rgba(101,29,50,0.12)',
    borderRadius:'14px',padding:'18px 20px'}}>
    <p style={{fontSize:'13px',fontWeight:600,color:'#651D32',marginBottom:subtitle?'2px':'12px'}}>{title}</p>
    {subtitle && <p style={{fontSize:'11px',color:'#5C554D',marginBottom:'12px'}}>{subtitle}</p>}
    {children}
  </div>
)

// Counts up from 0 to the target value once, on mount — a quiet "data just
// arrived" cue for the KPI tiles rather than numbers popping in inert.
function useCountUp(target: number, durationMs = 700) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (!Number.isFinite(target)) { setValue(target); return }
    let raf: number
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs)
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(Math.round(target * eased))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, durationMs])
  return value
}

const StatTile = ({ label, value, color }: { label: string; value: number|string; color?: string }) => {
  const numeric = typeof value === 'number' ? value : NaN
  const animated = useCountUp(numeric)
  const display = typeof value === 'number' ? animated.toLocaleString() : value
  return (
    <div className="hover-lift" style={{background:'rgba(255,255,255,0.7)',border:'1px solid rgba(101,29,50,0.15)',
      borderRadius:'12px',padding:'14px 16px',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
      <span style={{fontSize:'12px',color:'#5C554D',fontWeight:400}}>{label}</span>
      <span style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'26px',color:color ?? '#651D32',fontWeight:300,
        fontVariantNumeric:'tabular-nums'}}>{display}</span>
    </div>
  )
}

// Merges day-count series onto a shared date axis and formats short labels.
function toTimeSeries(rows: DayCount[]) {
  return rows.map(r => ({
    date: r.date,
    label: new Date(r.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    count: r.count,
  }))
}

const roleLabels: Record<string,string> = {
  seeker: 'Seeker', couple: 'Couple', agent: 'Agent', family: 'Family',
  subadmin: 'Sub Admin', admin: 'Admin',
}
const statusLabels: Record<string,string> = {
  pending: 'Pending', approved: 'Approved', verified: 'Verified', rejected: 'Rejected',
  open: 'Open', actioned: 'Actioned', dismissed: 'Dismissed',
  accepted: 'Accepted', declined: 'Declined', withdrawn: 'Withdrawn',
  under_review: 'Under review', pencil_booked: 'Pencil booked', confirmed: 'Confirmed', cancelled: 'Cancelled',
  requested: 'Requested', offered: 'Offered', held: 'Held', in_progress: 'In progress', completed: 'Completed', expired: 'Expired',
  saved: 'Saved', viewed: 'Viewed', skipped: 'Skipped', reported: 'Reported',
  critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low',
  fake_photos: 'Fake photos', false_info: 'False info', harassment: 'Harassment', money_request: 'Money request', suspicious: 'Suspicious', other: 'Other',
}
const label = (key: string) => statusLabels[key] ?? roleLabels[key] ?? key

// Collapses KYC's real-world 'approved'/'verified' spelling drift (both mean
// the same "verified" outcome — see kyc_review's status write vs the model's
// declared choices) into one slice so the chart doesn't show a false split.
function mergeKycStatuses(rows: SlicedCount[]) {
  const merged = new Map<string, number>()
  rows.forEach(r => {
    const status = String(r.status)
    const key = status === 'approved' ? 'verified' : status
    merged.set(key, (merged.get(key) ?? 0) + r.count)
  })
  return Array.from(merged, ([status, count]) => ({ status, count }))
}

const PIE_ORDER = [SERIES.blue, SERIES.orange, SERIES.aqua, SERIES.yellow, SERIES.magenta, SERIES.green, SERIES.violet, SERIES.red]

function PieBlock({ data, nameKey = 'status' }: { data: SlicedCount[]; nameKey?: string }) {
  const total = data.reduce((s, d) => s + d.count, 0)
  if (total === 0) {
    return <div style={{height:'220px',display:'flex',alignItems:'center',justifyContent:'center',color:'#5C554D',fontSize:'12px'}}>No data yet</div>
  }
  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Tooltip formatter={(v: number) => v.toLocaleString()} contentStyle={{borderRadius:10,borderColor:GRID,fontSize:'12px'}}/>
        <Legend wrapperStyle={{fontSize:'11px'}}/>
        <Pie data={data} dataKey="count" nameKey={nameKey}
          cx="50%" cy="46%" outerRadius={72}
          label={({ percent }: any) => `${(percent * 100).toFixed(0)}%`}
          labelLine={false}>
          {data.map((entry, i) => (
            <Cell key={String((entry as any)[nameKey])} fill={PIE_ORDER[i % PIE_ORDER.length]} />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  )
}

function TrendBlock({ data, color, name }: { data: DayCount[]; color: string; name: string }) {
  const series = toTimeSeries(data)
  if (series.length === 0) {
    return <div style={{height:'200px',display:'flex',alignItems:'center',justifyContent:'center',color:'#5C554D',fontSize:'12px'}}>No activity in the last 90 days</div>
  }
  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={series}>
        <defs>
          <linearGradient id={`grad-${name}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35}/>
            <stop offset="100%" stopColor={color} stopOpacity={0}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false}/>
        <XAxis dataKey="label" tick={{ fill: INK_MUTED, fontSize: 10 }} interval="preserveStartEnd" minTickGap={24}/>
        <YAxis tick={{ fill: INK_MUTED, fontSize: 10 }} allowDecimals={false} width={28}/>
        <Tooltip contentStyle={{borderRadius:10,borderColor:GRID,fontSize:'12px'}}
          labelFormatter={(l) => l} formatter={(v: number) => [v, name]}/>
        <Area type="monotone" dataKey="count" name={name} stroke={color} strokeWidth={2} fill={`url(#grad-${name})`} dot={false}/>
      </AreaChart>
    </ResponsiveContainer>
  )
}

function BarBlock({ data, nameKey, color }: { data: SlicedCount[]; nameKey: string; color: string }) {
  const mapped = data.map(d => ({ ...d, __label: label(String((d as any)[nameKey])) }))
  if (mapped.length === 0) {
    return <div style={{height:'200px',display:'flex',alignItems:'center',justifyContent:'center',color:'#5C554D',fontSize:'12px'}}>No data yet</div>
  }
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={mapped}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false}/>
        <XAxis dataKey="__label" tick={{ fill: INK_MUTED, fontSize: 10 }}/>
        <YAxis tick={{ fill: INK_MUTED, fontSize: 10 }} allowDecimals={false} width={28}/>
        <Tooltip contentStyle={{borderRadius:10,borderColor:GRID,fontSize:'12px'}} formatter={(v: number) => v.toLocaleString()}/>
        <Bar dataKey="count" fill={color} radius={[6,6,0,0]}/>
      </BarChart>
    </ResponsiveContainer>
  )
}

export default function OverviewPanel() {
  const [data, setData] = useState<OverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await api.get('/auth/subadmin/overview/')
        if (!cancelled) setData(res.data)
      } catch (err) {
        console.error('Failed to fetch system overview', err)
        if (!cancelled) {
          const response = (err as { response?: { status?: number; data?: { error?: string } } })?.response
          const status = response?.status
          const detail = response?.data?.error
          setError(
            status === 403
              ? `Permission denied (403) — the logged-in account isn't a subadmin/admin.`
              : status
                ? `Request failed (${status})${detail ? `: ${detail}` : ''}`
                : 'Network error — could not reach the backend.'
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  const kycStatusMerged = useMemo(
    () => data ? mergeKycStatuses(data.trust_safety.kyc_by_status) : [],
    [data]
  )

  if (loading) {
    return (
      <div className="fade-in" style={{padding:'40px',textAlign:'center',color:'#5C554D',fontSize:'13px'}}>
        <span className="float-gentle" style={{display:'inline-block',fontSize:'20px',marginBottom:'8px'}}>📊</span>
        <div>Loading system overview…</div>
      </div>
    )
  }
  if (error || !data) {
    return (
      <div className="fade-in" style={{padding:'40px',textAlign:'center',color:'#5C554D',fontSize:'13px'}}>
        Failed to load system overview.
        {error && <div style={{marginTop:'6px',color:'rgba(101,29,50,0.75)'}}>{error}</div>}
      </div>
    )
  }

  const totalUsers = data.users.active_count + data.users.suspended_count
  const totalReports = data.trust_safety.reports_by_status.reduce((s,r)=>s+r.count,0)
  const openReports = data.trust_safety.reports_by_status.find(r=>r.status==='open')?.count ?? 0
  const totalInterests = data.matchmaking.interests_by_status.reduce((s,r)=>s+r.count,0)
  const mutualMatches = data.matchmaking.interests_by_status.find(r=>r.status==='accepted')?.count ?? 0
  const confirmedCouples = data.wedding_pipeline.couples_by_status.find(r=>r.status==='confirmed')?.count ?? 0
  const totalPackages = data.vendors.packages_by_status.reduce((s,r)=>s+r.count,0)
  const avgRating = (() => {
    const rows = data.vendors.reviews_by_rating
    const totalCount = rows.reduce((s,r)=>s+r.count,0)
    if (!totalCount) return '—'
    const sum = rows.reduce((s,r)=>s + Number(r.rating) * r.count, 0)
    return (sum/totalCount).toFixed(1)
  })()

  return (
    <div style={{display:'flex',flexDirection:'column',gap:'28px'}}>

      {/* ═ USER GROWTH & ROLES ═ */}
      <section className="stagger-item" style={{animationDelay:'0ms'}}>
        <h3 style={{fontSize:'13px',fontWeight:600,color:'#651D32',marginBottom:'10px',textTransform:'uppercase',letterSpacing:'0.05em'}}>
          👥 User Growth &amp; Roles
        </h3>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'12px',marginBottom:'14px'}}>
          <StatTile label="Total users" value={totalUsers}/>
          <StatTile label="Active" value={data.users.active_count} color="#1baf7a"/>
          <StatTile label="Suspended" value={data.users.suspended_count} color="#e34948"/>
          <StatTile label="Roles tracked" value={data.users.by_role.length}/>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'2fr 1fr',gap:'14px'}}>
          <CardShell title="Signups — last 90 days">
            <TrendBlock data={data.users.signups_by_day} color={SERIES.blue} name="Signups"/>
          </CardShell>
          <CardShell title="By role">
            <PieBlock data={data.users.by_role} nameKey="role"/>
          </CardShell>
        </div>
      </section>

      {/* ═ TRUST & SAFETY ═ */}
      <section className="stagger-item" style={{animationDelay:'80ms'}}>
        <h3 style={{fontSize:'13px',fontWeight:600,color:'#651D32',marginBottom:'10px',textTransform:'uppercase',letterSpacing:'0.05em'}}>
          🛡️ KYC &amp; Trust / Safety
        </h3>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'12px',marginBottom:'14px'}}>
          <StatTile label="Reports (total)" value={totalReports}/>
          <StatTile label="Open reports" value={openReports} color={openReports>0?'#e34948':undefined}/>
          <StatTile label="Fraud flags" value={data.trust_safety.flags_by_risk.reduce((s,r)=>s+r.count,0)}/>
          <StatTile label="KYC submissions" value={data.trust_safety.kyc_by_day.reduce((s,r)=>s+r.count,0)}/>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'2fr 1fr',gap:'14px',marginBottom:'14px'}}>
          <CardShell title="KYC submissions — last 90 days">
            <TrendBlock data={data.trust_safety.kyc_by_day} color={SERIES.aqua} name="Submissions"/>
          </CardShell>
          <CardShell title="KYC outcome split">
            <PieBlock data={kycStatusMerged} nameKey="status"/>
          </CardShell>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'14px'}}>
          <CardShell title="Reports by reason">
            <BarBlock data={data.trust_safety.reports_by_reason} nameKey="reason" color={SERIES.red}/>
          </CardShell>
          <CardShell title="Fraud flags by risk level">
            <BarBlock data={data.trust_safety.flags_by_risk} nameKey="risk_level" color={SERIES.orange}/>
          </CardShell>
        </div>
      </section>

      {/* ═ MATCHMAKING ACTIVITY ═ */}
      <section className="stagger-item" style={{animationDelay:'160ms'}}>
        <h3 style={{fontSize:'13px',fontWeight:600,color:'#651D32',marginBottom:'10px',textTransform:'uppercase',letterSpacing:'0.05em'}}>
          💘 Matchmaking Activity
        </h3>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'12px',marginBottom:'14px'}}>
          <StatTile label="Interests sent" value={totalInterests}/>
          <StatTile label="Mutual matches" value={mutualMatches} color="#1baf7a"/>
          <StatTile label="Profile actions" value={data.matchmaking.actions_by_type.reduce((s,r)=>s+r.count,0)}/>
          <StatTile label="Match rate" value={totalInterests ? `${Math.round((mutualMatches/totalInterests)*100)}%` : '—'}/>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'2fr 1fr',gap:'14px',marginBottom:'14px'}}>
          <CardShell title="Interests sent — last 90 days">
            <TrendBlock data={data.matchmaking.interests_by_day} color={SERIES.magenta} name="Interests"/>
          </CardShell>
          <CardShell title="Interest status">
            <PieBlock data={data.matchmaking.interests_by_status} nameKey="status"/>
          </CardShell>
        </div>
        <CardShell title="Profile actions by type" subtitle="Views, saves, skips, and reports across all profiles">
          <BarBlock data={data.matchmaking.actions_by_type} nameKey="action" color={SERIES.violet}/>
        </CardShell>
      </section>

      {/* ═ WEDDING PIPELINE ═ */}
      <section className="stagger-item" style={{animationDelay:'240ms'}}>
        <h3 style={{fontSize:'13px',fontWeight:600,color:'#651D32',marginBottom:'10px',textTransform:'uppercase',letterSpacing:'0.05em'}}>
          💍 Wedding Pipeline Funnel
        </h3>
        <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'12px',marginBottom:'14px'}}>
          <StatTile label="Confirmed couples" value={confirmedCouples} color="#1baf7a"/>
          <StatTile label="Proposals (total)" value={data.wedding_pipeline.proposals_by_status.reduce((s,r)=>s+r.count,0)}/>
          <StatTile label="Engagements (total)" value={data.wedding_pipeline.engagements_by_status.reduce((s,r)=>s+r.count,0)}/>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:'14px'}}>
          <CardShell title="Couples by status">
            <PieBlock data={data.wedding_pipeline.couples_by_status} nameKey="status"/>
          </CardShell>
          <CardShell title="Proposals by status">
            <BarBlock data={data.wedding_pipeline.proposals_by_status} nameKey="status" color={SERIES.blue}/>
          </CardShell>
          <CardShell title="Engagements by status">
            <BarBlock data={data.wedding_pipeline.engagements_by_status} nameKey="status" color={SERIES.green}/>
          </CardShell>
        </div>
      </section>

      {/* ═ VENDOR ACTIVITY ═ */}
      <section className="stagger-item" style={{animationDelay:'320ms'}}>
        <h3 style={{fontSize:'13px',fontWeight:600,color:'#651D32',marginBottom:'10px',textTransform:'uppercase',letterSpacing:'0.05em'}}>
          🏪 Vendor Activity
        </h3>
        <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'12px',marginBottom:'14px'}}>
          <StatTile label="Packages (total)" value={totalPackages}/>
          <StatTile label="Avg. review rating" value={avgRating}/>
          <StatTile label="Vendor signups (90d)" value={data.vendors.vendor_signups_by_day.reduce((s,r)=>s+r.count,0)}/>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'2fr 1fr',gap:'14px',marginBottom:'14px'}}>
          <CardShell title="Vendor signups — last 90 days">
            <TrendBlock data={data.vendors.vendor_signups_by_day} color={SERIES.yellow} name="Vendor signups"/>
          </CardShell>
          <CardShell title="Packages by status">
            <PieBlock data={data.vendors.packages_by_status} nameKey="status"/>
          </CardShell>
        </div>
        <CardShell title="Review ratings distribution">
          <BarBlock data={data.vendors.reviews_by_rating} nameKey="rating" color={SERIES.aqua}/>
        </CardShell>
      </section>
    </div>
  )
}
