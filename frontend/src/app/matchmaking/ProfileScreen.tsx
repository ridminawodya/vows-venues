"use client";
import React from 'react';
import { User, MapPin, BookOpen, Briefcase, Edit3, Star, Shield, ChevronRight } from 'lucide-react';

interface SeekerProfile {
  id: string;
  seeker_code: string;
  gender: string;
  date_of_birth: string;
  age: number;
  height: number;
  education: string;
  profession: string;
  location: string;
  religion: string;
  caste: string;
  bio: string;
  is_active: boolean;
  hard_constraints?: any;
  soft_constraints?: any;
  horoscope_details?: any;
}

interface ProfileScreenProps {
  profile: SeekerProfile;
  completionPct: number;
  onEdit: () => void;
}

function getInitials(code: string) {
  // e.g. SEEKER-AB12 → AB
  const parts = code.split('-');
  if (parts.length > 1) return parts[1].substring(0, 2).toUpperCase();
  return code.substring(0, 2).toUpperCase();
}

export default function ProfileScreen({ profile, completionPct, onEdit }: ProfileScreenProps) {
  const initials = getInitials(profile.seeker_code);
  const hc = profile.hard_constraints;
  const horo = profile.horoscope_details;

  const sections = [
    { icon: <Star className="w-4 h-4" />, label: 'Religion', value: profile.religion },
    { icon: <MapPin className="w-4 h-4" />, label: 'Location', value: profile.location },
    { icon: <BookOpen className="w-4 h-4" />, label: 'Education', value: profile.education },
    { icon: <Briefcase className="w-4 h-4" />, label: 'Profession', value: profile.profession },
  ];

  return (
    <div className="space-y-6 fade-in-up">
      {/* Hero Profile Card */}
      <div className="relative overflow-hidden rounded-[var(--radius-xl)] shadow-lg"
        style={{ background: 'linear-gradient(160deg, var(--brand-burgundy-deep), var(--brand-burgundy))' }}>
        {/* Decorative Pattern */}
        <div aria-hidden="true" className="absolute inset-0 opacity-10 ornament pointer-events-none" />
        <div aria-hidden="true" className="absolute top-0 right-0 w-64 h-64 rounded-full -translate-y-1/2 translate-x-1/4 pointer-events-none"
          style={{ background: 'color-mix(in srgb, var(--brand-gold) 12%, transparent)' }} />
        <div aria-hidden="true" className="absolute bottom-0 left-0 w-48 h-48 rounded-full translate-y-1/2 -translate-x-1/4 pointer-events-none"
          style={{ background: 'color-mix(in srgb, var(--brand-burgundy-deep) 30%, transparent)' }} />

        <div className="relative p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            {/* Avatar */}
            <div className="relative shrink-0">
              <div className="w-24 h-24 rounded-[var(--radius-lg)] flex items-center justify-center shadow-xl"
                style={{ background: 'linear-gradient(135deg, var(--brand-gold), var(--brand-gold-deep))', border: '2px solid rgba(255,255,255,0.2)' }}>
                <span className="text-white font-serif text-3xl font-bold">{initials}</span>
              </div>
              <div className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full flex items-center justify-center"
                style={{ background: 'var(--color-success)', border: '2px solid rgba(255,255,255,0.3)' }}>
                <span className="w-2.5 h-2.5 rounded-full bg-white pulse-gold" />
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 text-center sm:text-left space-y-3 min-w-0">
              <div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                  <span className="badge badge-gold">{profile.seeker_code}</span>
                  <span className={`badge ${profile.is_active ? 'badge-success' : 'badge-neutral'}`}>
                    {profile.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <h2 className="text-white font-serif text-2xl font-semibold mt-2">Anonymous Seeker</h2>
                <p className="text-white/65 text-sm font-sans mt-1">Your real identity remains completely private</p>
              </div>

              <div className="flex flex-wrap gap-4 justify-center sm:justify-start text-sm font-sans">
                <span className="text-white/85 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" style={{ color: 'var(--brand-gold-light)' }} />
                  {profile.age} yrs · {profile.gender}
                </span>
                <span className="text-white/85 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--brand-gold-light)' }} />
                  {profile.location}
                </span>
                <span className="text-white/85 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" style={{ color: 'var(--brand-gold-light)' }} />
                  {profile.height} cm
                </span>
              </div>
            </div>

            {/* Edit Button */}
            <button onClick={onEdit} className="btn-gold shrink-0">
              <Edit3 className="w-4 h-4" />
              Edit Profile
            </button>
          </div>

          {/* Completion Progress */}
          <div className="mt-6 rounded-[var(--radius-md)] p-4"
            style={{ background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(6px)', border: '1px solid rgba(255,255,255,0.15)' }}>
            <div className="flex justify-between items-center mb-3">
              <span className="text-white/90 font-sans text-sm font-semibold">Profile Completeness</span>
              <span className="font-bold text-lg font-serif" style={{ color: 'var(--brand-gold-light)' }}>{completionPct}%</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.2)' }}
              role="progressbar" aria-valuenow={completionPct} aria-valuemin={0} aria-valuemax={100} aria-label="Profile completeness">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${completionPct}%`,
                  background: 'linear-gradient(90deg, var(--brand-gold-deep), var(--brand-gold-light), var(--brand-gold-deep))',
                  backgroundSize: '200% auto',
                  transition: 'width 1s var(--ease-standard)',
                }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 mt-3 text-center">
              {[
                { label: 'Profile', done: true },
                { label: 'Constraints', done: !!hc },
                { label: 'Horoscope', done: !!horo?.nakshatra },
              ].map((item) => (
                <div key={item.label} className="flex flex-col items-center gap-1">
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold"
                    style={{ background: item.done ? 'var(--brand-gold)' : 'rgba(255,255,255,0.18)', color: item.done ? '#fff' : 'rgba(255,255,255,0.45)' }}
                  >
                    {item.done ? '✓' : '○'}
                  </div>
                  <span className="text-[10px] font-sans font-medium" style={{ color: item.done ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.4)' }}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bio Card */}
      {profile.bio && (
        <div className="glass-card p-6">
          <h3 className="font-serif text-base font-semibold text-[var(--color-primary)] mb-3">About This Seeker</h3>
          <div className="divider-gold mb-4 ml-0" />
          <p className="text-[var(--color-text-muted)] font-sans text-sm leading-relaxed italic">&ldquo;{profile.bio}&rdquo;</p>
        </div>
      )}

      {/* Quick Info Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {sections.map((s) => (
          <div key={s.label} className="luxury-card p-5">
            <div className="flex items-center gap-2 mb-2" style={{ color: 'var(--color-secondary-dark)' }}>
              {s.icon}
              <span className="field-label !mb-0">{s.label}</span>
            </div>
            <p className="text-[var(--color-text)] font-sans font-semibold text-sm truncate">{s.value || '—'}</p>
          </div>
        ))}
      </div>

      {/* Caste Info */}
      <div className="glass-card p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-[var(--radius-sm)] flex items-center justify-center shrink-0"
            style={{ background: 'color-mix(in srgb, var(--brand-burgundy) 10%, transparent)' }}>
            <Star className="w-5 h-5 text-[var(--color-primary)]" />
          </div>
          <div className="min-w-0">
            <p className="field-label !mb-0">Community / Caste</p>
            <p className="font-sans font-semibold text-sm text-[var(--color-text)] mt-0.5 truncate">{profile.caste || '—'}</p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--color-text-light)' }} aria-hidden="true" />
      </div>
    </div>
  );
}