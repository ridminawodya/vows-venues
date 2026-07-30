'use client'
import { useEffect, useState } from 'react'
import api from '@/lib/api'

type HealthCheck = {
  key: string
  label: string
  ok: boolean
  detail: string
  count: number
  items?: Record<string, string | number>[]
}

type HealthData = {
  checks: HealthCheck[]
  issues_found: number
}

const Pill = ({label,color,bg}:{label:string,color:string,bg:string}) => (
  <span style={{fontSize:'10px',fontWeight:600,letterSpacing:'0.08em',textTransform:'uppercase',
    color,background:bg,border:`1px solid ${color}30`,borderRadius:'99px',padding:'2px 10px',flexShrink:0}}>
    {label}
  </span>
)

const StatTile = ({ label, value, color }: { label: string; value: number|string; color?: string }) => (
  <div className="hover-lift" style={{background:'rgba(255,255,255,0.7)',border:'1px solid rgba(101,29,50,0.15)',
    borderRadius:'12px',padding:'14px 16px',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
    <span style={{fontSize:'12px',color:'#5C554D',fontWeight:400}}>{label}</span>
    <span style={{fontFamily:"'Cormorant Garamond',serif",fontSize:'26px',color:color ?? '#651D32',fontWeight:300,
      fontVariantNumeric:'tabular-nums'}}>{value}</span>
  </div>
)

export default function DataHealthPanel() {
  const [data, setData] = useState<HealthData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await api.get('/auth/subadmin/data-health/')
        if (!cancelled) setData(res.data)
      } catch (err) {
        console.error('Failed to fetch data health', err)
        if (!cancelled) setError('Could not load data health checks.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <section>
        <h3 style={{fontSize:'13px',fontWeight:600,color:'#651D32',marginBottom:'10px',textTransform:'uppercase',letterSpacing:'0.05em'}}>
          🩺 Data Health
        </h3>
        <div className="fade-in" style={{padding:'20px',textAlign:'center',color:'#5C554D',fontSize:'13px'}}>
          Checking data health…
        </div>
      </section>
    )
  }
  if (error || !data) {
    return (
      <section>
        <h3 style={{fontSize:'13px',fontWeight:600,color:'#651D32',marginBottom:'10px',textTransform:'uppercase',letterSpacing:'0.05em'}}>
          🩺 Data Health
        </h3>
        <div style={{padding:'20px',textAlign:'center',color:'#5C554D',fontSize:'13px'}}>
          {error ?? 'Failed to load data health checks.'}
        </div>
      </section>
    )
  }

  const allOk = data.issues_found === 0

  return (
    <section>
      <h3 style={{fontSize:'13px',fontWeight:600,color:'#651D32',marginBottom:'10px',textTransform:'uppercase',letterSpacing:'0.05em'}}>
        🩺 Data Health
      </h3>
      <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:'12px',marginBottom:'14px'}}>
        <StatTile label="Checks run" value={data.checks.length}/>
        <StatTile label="Issues found" value={data.issues_found} color={allOk ? '#1baf7a' : '#e34948'}/>
      </div>

      <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
        {data.checks.map((c) => {
          const isOpen = expanded === c.key
          const hasItems = (c.items?.length ?? 0) > 0
          return (
            <div key={c.key}
              onClick={() => hasItems && setExpanded(isOpen ? null : c.key)}
              className="hover-lift"
              style={{background:'rgba(255,255,255,0.72)',
                border:`1px solid ${c.ok ? 'rgba(101,29,50,0.12)' : 'rgba(220,38,38,0.25)'}`,
                borderRadius:'14px',overflow:'hidden',cursor:hasItems?'pointer':'default'}}>
              <div style={{padding:'14px 18px',display:'flex',alignItems:'center',gap:'12px'}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'2px'}}>
                    <span style={{fontSize:'13px',fontWeight:500,color:'#2E2B2B'}}>{c.label}</span>
                    {c.ok
                      ? <Pill label="Healthy" color="rgba(34,197,94,0.9)" bg="rgba(34,197,94,0.08)"/>
                      : <Pill label={`${c.count} issue${c.count===1?'':'s'}`} color="rgba(220,38,38,0.9)" bg="rgba(220,38,38,0.08)"/>}
                  </div>
                  <div style={{fontSize:'12px',color:'#5C554D'}}>{c.detail}</div>
                </div>
                {hasItems && (
                  <span style={{color:'#9B7D3F',fontSize:'12px',transition:'transform 0.2s',
                    display:'inline-block',transform:isOpen?'rotate(180deg)':'rotate(0)',flexShrink:0}}>▼</span>
                )}
              </div>
              {isOpen && hasItems && (
                <div className="fade-in-up" style={{padding:'0 18px 14px',borderTop:'1px solid rgba(101,29,50,0.08)',
                  display:'flex',flexDirection:'column',gap:'6px',paddingTop:'12px'}}>
                  {c.items!.map((item, i) => (
                    <div key={i} style={{fontSize:'12px',color:'#5C554D',background:'rgba(101,29,50,0.04)',
                      borderRadius:'8px',padding:'8px 12px'}}>
                      {Object.entries(item).map(([k, v]) => `${k}: ${v}`).join(' · ')}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
