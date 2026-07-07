"use client";

import React, { useEffect, useState, useRef } from "react";
import {
  Heart,
  Sparkles,
  Clock,
  ShieldCheck,
  ChevronRight,
  Flame,
  Camera,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

interface UserDashboardBannerProps {
  /** First name (or full name) of the logged-in user */
  userName: string;
  /** 0-100 profile completeness */
  profileCompletion: number;
  /** How many proposals this user has received */
  proposalsReceived: number;
  /** How many new matches since last login */
  newMatches: number;
  /** Whether KYC is verified */
  isVerified: boolean;
  /** Navigate to profile settings tab */
  onCompleteProfile?: () => void;
  /** Optional callback event when a new profile picture file is uploaded */
  onProfilePictureUpdate?: (file: File) => void;
}

// ─── Greeting helper ─────────────────────────────────────────────────────────

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

// ─── Animated counter ────────────────────────────────────────────────────────

function Counter({ target, duration = 1200 }: { target: number; duration?: number }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = Math.ceil(target / (duration / 16));
    const t = setInterval(() => {
      start += step;
      if (start >= target) { setValue(target); clearInterval(t); }
      else setValue(start);
    }, 16);
    return () => clearInterval(t);
  }, [target, duration]);
  return <>{value}</>;
}

// ─── Thin arc progress ───────────────────────────────────────────────────────

function ArcProgress({ pct }: { pct: number }) {
  const r = 22, circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" className="-rotate-90">
      <circle cx="28" cy="28" r={r} fill="none" stroke="#ffffff18" strokeWidth="4" />
      <circle
        cx="28" cy="28" r={r}
        fill="none"
        stroke={pct >= 80 ? "#22c55e" : pct >= 50 ? "#d4af37" : "#ef4444"}
        strokeWidth="4"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 1.2s ease" }}
      />
    </svg>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function UserDashboardBanner({
  userName,
  profileCompletion,
  proposalsReceived,
  newMatches,
  isVerified,
  onCompleteProfile,
  onProfilePictureUpdate,
}: UserDashboardBannerProps) {
  const firstName = userName?.split(" ")[0] || "Guest";
  const greeting = getGreeting();
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Pulse dots animation frame (decorative)
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setPulse((p) => (p + 1) % 3), 900);
    return () => clearInterval(id);
  }, []);

  const handleAddProfileClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      const selectedFile = files[0];
      alert(`Success! Chosen profile file loaded: ${selectedFile.name}. Profile updated.`);
      
      // Bubble up the uploaded image file if an external handler is tied
      if (onProfilePictureUpdate) {
        onProfilePictureUpdate(selectedFile);
      }
    }
  };

  return (
    <div className="w-full space-y-4 animate-in fade-in slide-in-from-top-2 duration-500">

      {/* ── Hero welcome band ────────────────────────────────────────────────── */}
      <div className="relative rounded-3xl overflow-hidden shadow-xl">

        {/* Background layers */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#6B21A8] via-[#5c1a2e] to-[#1a0610]" />
        {/* Radial glow top-right */}
        <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-[#d4af37]/10 blur-3xl pointer-events-none" />
        {/* Soft arc bottom */}
        <div className="absolute -bottom-12 -left-12 w-56 h-56 rounded-full bg-[#6B21A8]/60 blur-2xl pointer-events-none" />

        {/* Decorative silk pattern — thin offset lines */}
        <svg className="absolute inset-0 w-full h-full opacity-[0.04] pointer-events-none" preserveAspectRatio="none">
          {Array.from({ length: 12 }).map((_, i) => (
            <line key={i} x1={`${i * 9}%`} y1="0%" x2={`${i * 9 + 30}%`} y2="100%"
              stroke="#d4af37" strokeWidth="1" />
          ))}
        </svg>

        {/* Content */}
        <div className="relative z-10 p-7 flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-10">

          {/* Left: greeting + name */}
          <div className="flex-1 min-w-0">
            {/* Eyebrow */}
            <div className="flex items-center gap-2 mb-3">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <span key={i} className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                    pulse === i ? "bg-[#d4af37] scale-125" : "bg-white/20"
                  }`} />
                ))}
              </div>
              <span className="text-[11px] font-black uppercase tracking-[0.18em] text-[#d4af37]/70">
                {greeting}
              </span>
            </div>

            {/* Main welcome line */}
            <h1 className="text-3xl lg:text-4xl font-black text-white leading-tight tracking-tight">
              Welcome back,{" "}
              <span className="relative inline-block">
                <span className="relative z-10 text-[#d4af37]">{firstName}</span>
                {/* Gold underline flourish */}
                <svg className="absolute -bottom-1 left-0 w-full" height="6" viewBox="0 0 100 6" preserveAspectRatio="none">
                  <path d="M0 5 Q50 0 100 5" stroke="#d4af37" strokeWidth="2" fill="none" opacity="0.5" />
                </svg>
              </span>
            </h1>

            <p className="text-sm text-white/45 mt-2 font-medium leading-relaxed max-w-md">
              Your journey to a meaningful connection continues. Here's what's
              happening on your profile today.
            </p>

            {/* KYC badge */}
            <div className="mt-4 flex items-center gap-3 flex-wrap">
              {isVerified ? (
                <span className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500/15 border border-green-500/20 rounded-full text-[11px] font-black text-green-400 uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5" /> KYC Verified
                </span>
              ) : (
                <span className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/15 border border-amber-500/20 rounded-full text-[11px] font-black text-amber-400 uppercase tracking-wider">
                  <Clock className="w-3.5 h-3.5" /> Verification Pending
                </span>
              )}
              <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/8 border border-white/10 rounded-full text-[11px] font-bold text-white/50 uppercase tracking-wider">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                Active Member
              </span>
            </div>
          </div>

          {/* Right: stat tiles + Add Profile option */}
          <div className="grid grid-cols-2 gap-3 lg:flex lg:flex-col lg:gap-3 lg:w-56 shrink-0">
            {/* Hidden native input stream triggered programmatically */}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept="image/*" 
              className="hidden" 
            />

            {/* Action Item: Add/Update Profile Pic */}
            <button 
              onClick={handleAddProfileClick}
              className="col-span-2 lg:col-span-1 flex items-center gap-3 bg-gradient-to-r from-[#d4af37]/20 to-[#d4af37]/5 border border-[#d4af37]/30 rounded-2xl px-4 py-3 hover:bg-[#d4af37]/20 transition-all text-left group"
            >
              <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 bg-[#d4af37]/20 text-[#d4af37] group-hover:scale-105 transition-transform">
                <Camera className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[13px] font-black text-white leading-none">Add Profile</p>
                <p className="text-[10px] text-[#d4af37] font-bold uppercase tracking-wider mt-1">Upload Photo</p>
              </div>
            </button>
          </div>
        </div>

        {/* Bottom strip: profile completion */}
        <div className="relative z-10 border-t border-white/8 px-7 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-3 flex-1">
            {/* Arc */}
            <div className="relative flex-shrink-0">
              <ArcProgress pct={profileCompletion} />
              <span className="absolute inset-0 flex items-center justify-center text-[11px] font-black text-white">
                {profileCompletion}%
              </span>
            </div>
            <div>
              <p className="text-xs font-black text-white/80 uppercase tracking-wider">Profile Completion</p>
              <p className="text-[11px] text-white/40 font-medium mt-0.5">
                {profileCompletion < 100
                  ? `${100 - profileCompletion}% remaining — complete your profile to attract better matches`
                  : "Your profile is fully complete ✦"}
              </p>
            </div>
          </div>
          {/* Progress bar */}
          <div className="flex-1 max-w-sm">
            <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-1000 ease-out"
                style={{
                  width: `${profileCompletion}%`,
                  background: profileCompletion >= 80
                    ? "linear-gradient(90deg, #22c55e, #4ade80)"
                    : "linear-gradient(90deg, #d4af37, #f0d76e)",
                }}
              />
            </div>
            {profileCompletion < 100 && (
              <button
                onClick={onCompleteProfile}
                className="mt-2 text-[11px] font-black text-[#d4af37]/70 hover:text-[#d4af37] flex items-center gap-1 transition-colors"
              >
                Complete now <ChevronRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
