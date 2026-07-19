'use client'
import Link from 'next/link'
import AuthLayout from '@/components/layout/AuthLayout'

const PATHS = [
  {
    href: '/matchmaking/profile-form',
    icon: '💜',
    title: 'Find a Match',
    desc: 'Browse profiles, connect anonymously, and plan the wedding together once you\'re a couple.',
  },
  {
    href: '/proposal_consent/marriage_seeker/register',
    icon: '✨',
    title: 'Wedding Planning Only',
    desc: 'Already have your partner? Skip matchmaking and go straight to venues, vendors, and packages.',
  },
  {
    href: '/marketplace/vendor/register',
    icon: '🤝',
    title: "I'm a Vendor",
    desc: 'List your business, showcase your portfolio, and receive bookings from couples planning their wedding.',
  },
]

export default function RegisterPage() {
  return (
    <AuthLayout step={0} quote="Where Sri Lankan hearts find their perfect match.">

      <div className="anim-fade-up mb-7">
        <div className="text-sm tracking-[0.16em] uppercase mb-2" style={{ color: 'rgba(204,45,113,0.72)' }}>
          Step 1 of 2
        </div>
        <h1 className="display-title text-4xl cream-text mb-2">
          Create your <span className="gold-text italic">account</span>
        </h1>
        <p className="text-sm font-light" style={{ color: 'rgba(94,31,71,0.68)' }}>
          Join Sri Lanka's most trusted wedding platform — tell us what brings you here
        </p>
      </div>

      <div className="space-y-3 anim-fade-up-1">
        {PATHS.map((p) => (
          <Link
            key={p.href}
            href={p.href}
            className="flex items-start gap-4 p-5 rounded-xl transition-all hover:-translate-y-0.5"
            style={{ background: 'rgba(255,255,255,0.92)', border: '1px solid rgba(230,63,136,0.28)' }}
          >
            <span className="text-2xl leading-none mt-0.5">{p.icon}</span>
            <span>
              <span className="block text-sm font-semibold" style={{ color: '#cc2d71' }}>{p.title}</span>
              <span className="block text-xs mt-1 leading-relaxed" style={{ color: 'rgba(94,31,71,0.68)' }}>
                {p.desc}
              </span>
            </span>
          </Link>
        ))}
      </div>

      <p className="text-center text-sm mt-6" style={{ color: 'rgba(94,31,71,0.66)' }}>
        Already have an account?{' '}
        <Link href="/registration/login" className="hover:underline transition-all" style={{ color: 'rgba(204,45,113,0.85)' }}>
          Sign in
        </Link>
      </p>

    </AuthLayout>
  )
}
