"use client";
import React from "react";
import {
  User, MapPin, BookOpen, Briefcase, Edit3,
  Star, Shield, ChevronRight, CheckCircle2, AlertCircle,
} from "lucide-react";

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
  if (!code) return "??";
  const parts = code.split("-");
  return parts.length > 1 ? parts[1].substring(0, 2).toUpperCase() : code.substring(0, 2).toUpperCase();
}

const INFO_SECTIONS = [
  { icon: Star,      key: "religion",   label: "Religion" },
  { icon: MapPin,    key: "location",   label: "Location" },
  { icon: BookOpen,  key: "education",  label: "Education" },
  { icon: Briefcase, key: "profession", label: "Profession" },
] as const;

type CompletionStep = { label: string; done: boolean; tab?: string };

export default function ProfileScreen({ profile, completionPct, onEdit }: ProfileScreenProps) {
  
  // ── 1. Safety Guard Clause (Intercepts render if data hasn't loaded yet) ──
  if (!profile) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full border-4 border-[var(--brand-gold)] border-t-transparent animate-spin" />
        <p className="font-sans text-sm text-[var(--color-text-muted)] animate-pulse">
          Loading profile data...
        </p>
      </div>
    );
  }

  // ── 2. Variable Definitions (Safe to read now because profile exists) ──
  const initials = getInitials(profile.seeker_code);
  const horo = profile.horoscope_details;

  const steps: CompletionStep[] = [
    { label: "Profile",    done: !!profile.gender && !!profile.profession },
    { label: "Criteria",   done: !!profile.hard_constraints?.religions?.length },
    { label: "Horoscope",  done: !!horo?.nakshatra },
  ];

  return (
    <div className="space-y-6 fade-in-up">

      {/* ── Hero Card ── */}
      <div
        className="glass-card-dark relative overflow-hidden rounded-[var(--radius-xl)]"
        style={{ background: "linear-gradient(135deg, var(--brand-burgundy) 0%, var(--brand-burgundy-deep) 100%)" }}
      >
        {/* Ornament */}
        <div className="absolute inset-0 ornament opacity-[0.06] pointer-events-none" aria-hidden="true" />
        {/* Decorative blob */}
        <div
          className="absolute top-0 right-0 w-72 h-72 rounded-full pointer-events-none"
          style={{ background: "rgba(197,160,89,0.08)", transform: "translate(30%, -40%)" }}
          aria-hidden="true"
        />

        <div className="relative p-7 sm:p-9">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">

            {/* Avatar seal */}
            <div className="relative flex-shrink-0">
              <div
                className="w-20 h-20 rounded-2xl flex items-center justify-center shadow-xl border-2"
                style={{
                  background: "linear-gradient(135deg, var(--brand-gold), var(--brand-gold-deep))",
                  borderColor: "rgba(255,255,255,0.25)",
                }}
              >
                <span className="font-serif text-3xl font-bold text-white">{initials}</span>
              </div>
              {/* Active pulse dot */}
              {profile.is_active && (
                <span
                  className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full border-2 flex items-center justify-center pulse-gold"
                  style={{ background: "var(--color-success)", borderColor: "rgba(255,255,255,0.3)" }}
                  aria-hidden="true"
                >
                  <span className="w-2.5 h-2.5 bg-white rounded-full block" />
                </span>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 text-center sm:text-left space-y-3">
              {/* Badges */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="badge badge-gold">{profile.seeker_code}</span>
                <span className={`badge ${profile.is_active ? "badge-success" : "badge-neutral"}`}>
                  {profile.is_active ? "● Active" : "○ Inactive"}
                </span>
              </div>

              <h2 className="font-serif text-2xl font-bold text-white leading-snug">
                Anonymous Seeker
              </h2>
              <p className="text-sm font-sans" style={{ color: "rgba(255,255,255,0.60)" }}>
                Your real identity remains completely private
              </p>

              {/* Quick facts */}
              <div className="flex flex-wrap gap-4 justify-center sm:justify-start font-sans text-sm" style={{ color: "rgba(255,255,255,0.82)" }}>
                <span className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" style={{ color: "var(--brand-gold-light)" }} aria-hidden="true" />
                  {profile.age} yrs · {profile.gender}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" style={{ color: "var(--brand-gold-light)" }} aria-hidden="true" />
                  {profile.location}
                </span>
                <span className="flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" style={{ color: "var(--brand-gold-light)" }} aria-hidden="true" />
                  {profile.height} cm
                </span>
              </div>
            </div>

            {/* Edit */}
            <button onClick={onEdit} className="btn-gold shrink-0 self-start sm:self-auto">
              <Edit3 className="w-4 h-4" aria-hidden="true" />
              Edit Profile
            </button>
          </div>

          {/* Completion Progress */}
          <div
            className="mt-7 rounded-xl p-4 border"
            style={{ background: "rgba(255,255,255,0.10)", backdropFilter: "blur(8px)", borderColor: "rgba(255,255,255,0.15)" }}
          >
            <div className="flex justify-between items-center mb-3">
              <span className="font-sans text-sm font-semibold" style={{ color: "rgba(255,255,255,0.88)" }}>
                Profile Completeness
              </span>
              <span className="font-serif text-xl font-bold" style={{ color: "var(--brand-gold-light)" }}>
                {completionPct}%
              </span>
            </div>

            {/* Progress bar */}
            <div className="h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.18)" }}>
              <div
                className="h-full rounded-full"
                style={{
                  width: `${completionPct}%`,
                  background: "linear-gradient(90deg, var(--brand-gold-light), var(--brand-gold), var(--brand-gold-light))",
                  backgroundSize: "200% auto",
                  animation: "shimmer 2.5s linear infinite",
                  transition: "width 1s var(--ease-standard)",
                }}
                role="progressbar"
                aria-valuenow={completionPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Profile ${completionPct}% complete`}
              />
            </div>

            {/* Step indicators */}
            <div className="grid grid-cols-3 gap-2 mt-3 text-center">
              {steps.map((step) => (
                <div key={step.label} className="flex flex-col items-center gap-1.5">
                  {step.done ? (
                    <CheckCircle2
                      className="w-5 h-5"
                      style={{ color: "var(--brand-gold-light)" }}
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertCircle
                      className="w-5 h-5"
                      style={{ color: "rgba(255,255,255,0.35)" }}
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className="font-sans text-[10px] font-semibold"
                    style={{ color: step.done ? "rgba(255,255,255,0.90)" : "rgba(255,255,255,0.38)" }}
                  >
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Bio Card ── */}
      {profile.bio && (
        <div className="luxury-card p-6">
          <h3 className="font-serif text-base font-bold text-[var(--color-primary)] mb-3">
            About This Seeker
          </h3>
          <div className="divider-gold mb-4" style={{ margin: 0, width: 40 }} />
          <p
            className="font-sans text-sm leading-relaxed italic mt-3"
            style={{ color: "var(--color-text-muted)" }}
          >
            &ldquo;{profile.bio}&rdquo;
          </p>
        </div>
      )}

      {/* ── Info Grid ── */}
      <div className="grid grid-cols-2 gap-4">
        {INFO_SECTIONS.map(({ icon: Icon, key, label }) => (
          <div key={key} className="luxury-card p-5">
            <div className="flex items-center gap-2 mb-2">
              <Icon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--color-secondary-dark)" }} aria-hidden="true" />
              <span className="field-label" style={{ marginBottom: 0 }}>{label}</span>
            </div>
            <p className="font-sans font-semibold text-sm truncate text-[var(--color-text)]">
              {(profile as any)[key] || "—"}
            </p>
          </div>
        ))}
      </div>

      {/* ── Community / Caste ── */}
      <div
        className="luxury-card p-5 flex items-center justify-between"
        role="region"
        aria-label="Community information"
      >
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "rgba(128,0,32,0.08)" }}
          >
            <Star className="w-5 h-5" style={{ color: "var(--color-primary)" }} aria-hidden="true" />
          </div>
          <div>
            <p className="field-label" style={{ marginBottom: 0 }}>Community / Caste</p>
            <p className="font-sans font-semibold text-sm text-[var(--color-text)] mt-0.5">
              {profile.caste || "Not specified"}
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: "var(--color-text-light)" }} aria-hidden="true" />
      </div>

    </div>
  );
}