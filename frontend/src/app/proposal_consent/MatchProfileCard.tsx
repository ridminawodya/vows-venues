"use client";

import React from "react";
import {
  Heart,
  Sparkles,
  MapPin,
  Briefcase,
  Ruler,
  Crown,
  ShieldCheck,
  Clock,
  Camera,
  Phone,
  Lock,
  ChevronRight,
  Eye,
  Check,
  X,
  MessageCircle,
  Users,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

export type ProposalStatus =
  | "pending"
  | "request_sent"
  | "owner_rejected"
  | "contact_unlocked";

export interface MatchProfile {
  fullName: string;
  profession: string;
  professionCategory: string;
  ageRange: string;
  province: string;
  educationLevel: string;
  religion: string;
  heightRange: string;
  familyValues: string;
  interests: string[];
  compatibility: number;
  compatibilityBreakdown: Record<string, number> | { dealbreaker_failed: true } | null;
  isKycVerified: boolean;
  phone: string;
  email: string;
}

// Labels + display order for the compatibility breakdown — only the
// categories most people intuitively weigh get surfaced, so the card reads
// as "here's why" rather than an intimidating stat dump.
const BREAKDOWN_LABELS: [key: string, label: string][] = [
  ["religion", "Religion"],
  ["location", "Location"],
  ["age", "Age"],
  ["education", "Education"],
  ["lifestyle", "Lifestyle"],
];

interface MatchProfileCardProps {
  profile: MatchProfile;
  proposalStatus: ProposalStatus;
  photoUnlocked: boolean;
  contactUnlocked: boolean;
  chatUnlocked: boolean;
  onUnlockProfile: () => void;
  onWithdraw: () => void;
  onUnlockPhoto: () => void;
  onStartChat: () => void;
  onViewDetails: () => void;
}

// ─── Burgundy/gold attribute accents — matches the theme used everywhere
// else in proposal_consent (--purple / --gold-light etc.), one tone per
// field for scanability without leaving the burgundy/gold family. ───

const TONE = {
  age: "#8A4258",
  province: "#651D32",
  family: "#9B7D3F",
  religion: "#7A2740",
  career: "#C6A15B",
  height: "#4E1626",
} as const;

// ─── Small building blocks ────────────────────────────────────────────────────

function AttrChip({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div
      className="flex items-start gap-3 p-3.5 bg-white rounded-2xl border border-zinc-100 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
      style={{ borderLeft: `3px solid ${tone}` }}
    >
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ background: `${tone}14` }}
      >
        <Icon className="w-4 h-4" style={{ color: tone }} />
      </div>
      <div className="min-w-0">
        <span className="text-[10px] font-bold text-zinc-400 block uppercase tracking-wider leading-none mb-1">
          {label}
        </span>
        <span className="text-sm font-bold text-zinc-800 leading-tight block truncate">
          {value || <span className="text-zinc-300 italic font-medium text-xs">Not set</span>}
        </span>
      </div>
    </div>
  );
}

function UnlockStep({
  icon: Icon,
  label,
  done,
  isLast,
}: {
  icon: React.ElementType;
  label: string;
  done: boolean;
  isLast?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex flex-col items-center">
        <div
          className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${
            done ? "bg-[#ffb3d1] shadow-[0_0_0_3px_rgba(255,179,209,0.28)]" : "bg-white/15 border border-white/25"
          }`}
        >
          <Icon className={`w-3 h-3 ${done ? "text-[#4E1626]" : "text-white/50"}`} />
        </div>
        {!isLast && <div className={`w-px h-3 ${done ? "bg-[#ffb3d1]/60" : "bg-white/20"}`} />}
      </div>
      <span className={`text-xs font-bold ${done ? "text-[#ffe1ee]" : "text-white/45"}`}>{label}</span>
    </div>
  );
}

function JourneyStepper({
  steps,
}: {
  steps: { label: string; done: boolean; active?: boolean }[];
}) {
  return (
    <div className="flex items-center w-full">
      {steps.map((s, i) => (
        <React.Fragment key={s.label}>
          <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-black border-2 transition-all ${
                s.done
                  ? "bg-[#651D32] border-[#651D32] text-white"
                  : s.active
                  ? "bg-white border-[#8A4258] text-[#651D32]"
                  : "bg-white border-zinc-200 text-zinc-300"
              }`}
            >
              {s.done ? <Check className="w-3.5 h-3.5" /> : i + 1}
            </div>
            <span
              className={`text-[10px] font-bold text-center leading-tight max-w-[68px] ${
                s.done || s.active ? "text-zinc-700" : "text-zinc-300"
              }`}
            >
              {s.label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div className={`h-0.5 flex-1 mx-1 rounded-full ${steps[i + 1].done ? "bg-[#651D32]" : "bg-zinc-100"}`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function MatchProfileCard({
  profile,
  proposalStatus,
  photoUnlocked,
  contactUnlocked,
  chatUnlocked,
  onUnlockProfile,
  onWithdraw,
  onUnlockPhoto,
  onStartChat,
  onViewDetails,
}: MatchProfileCardProps) {
  const compatibility = profile.compatibility || 0;
  const compatColor = compatibility >= 70 ? "#3fae6a" : compatibility >= 40 ? "#8A4258" : "#B3303F";

  const interestSent = proposalStatus !== "pending";

  const journeySteps = [
    { label: "Interest Sent", done: interestSent },
    { label: "Chat Fee Paid", done: photoUnlocked, active: interestSent && !photoUnlocked },
    { label: "Chat Unlocked", done: chatUnlocked, active: photoUnlocked && !chatUnlocked },
  ];

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-300">
      {/* ── Match Card ─────────────────────────────────────────────────────── */}
      <div className="relative rounded-[28px] overflow-hidden shadow-lg border border-[#651D32]/15">
        {/* Decorative top ribbon */}
        <div className="h-2 w-full bg-gradient-to-r from-[#651D32] via-[#8A4258] to-[#651D32]" />

        <div className="flex flex-col lg:flex-row items-stretch bg-white">
          {/* ── Left: medallion panel ────────────────────────────────────── */}
          <div className="w-full lg:w-[300px] relative shrink-0 px-8 py-10 flex flex-col items-center gap-7 text-center overflow-hidden bg-gradient-to-br from-[#8A4258] via-[#651D32] to-[#3A0E24]">
            {/* corner flourishes */}
            <svg className="absolute top-4 left-4 w-8 h-8 text-white/25" viewBox="0 0 32 32" fill="none">
              <path d="M2 2 Q2 16 16 16 M2 2 Q16 2 16 16" stroke="currentColor" strokeWidth="1.4" />
            </svg>
            <svg className="absolute top-4 right-4 w-8 h-8 text-white/25 -scale-x-100" viewBox="0 0 32 32" fill="none">
              <path d="M2 2 Q2 16 16 16 M2 2 Q16 2 16 16" stroke="currentColor" strokeWidth="1.4" />
            </svg>
            <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-white/[0.08] blur-2xl pointer-events-none" />

            {/* Medallion — anonymous matchmaking: no real name or photo is
                ever shown here, at any stage. This card only exists during
                the pre-couple browsing/chat phase; identity is revealed
                exactly once, in Couple Room's confirmation screen, once
                both sides have explicitly confirmed they're a couple. */}
            <div className="relative w-32 h-32 mt-2">
              <div className="absolute inset-0 rounded-full border-2 border-dashed border-white/45 animate-[spin_14s_linear_infinite]" />
              <div className="absolute inset-[7px] rounded-full p-[2px] bg-gradient-to-br from-white/80 via-white/60 to-white/20">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#4E1626] flex items-center justify-center">
                  <span className="text-4xl font-black text-[#ffd0e3]">?</span>
                </div>
              </div>
              {/* Ribbon badge */}
              <div
                className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 px-4 py-1 whitespace-nowrap shadow-md"
                style={{
                  background: `linear-gradient(135deg, ${compatColor}, ${compatColor}cc)`,
                  clipPath: "polygon(6% 0%, 94% 0%, 100% 50%, 94% 100%, 6% 100%, 0% 50%)",
                }}
              >
                <Crown className="w-3 h-3 text-white/90" />
                <span className="text-[11px] font-black text-white">{compatibility}% Match</span>
              </div>
            </div>

            {/* Name stays hidden — only a generic category (profession
                field) is shown, same anonymity level as the attribute
                chips below. */}
            <div className="mt-3">
              <h3 className="text-xl font-black tracking-wide text-white font-serif">
                Anonymous Match
              </h3>
              <p className="text-xs text-white/70 mt-1.5 font-medium">
                {profile.profession || "Profession not shared"}
              </p>
            </div>

            {/* KYC chip */}
            <div
              className={`w-full py-2 px-4 rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 border ${
                profile.isKycVerified
                  ? "bg-emerald-400/15 border-emerald-300/30 text-emerald-50"
                  : "bg-white/10 border-white/20 text-[#ffe1ee]"
              }`}
            >
              {profile.isKycVerified ? <ShieldCheck className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
              {profile.isKycVerified ? "KYC Verified" : "Verification Pending"}
            </div>

            {/* Unlock steps — "Contact" is intentionally not shown here:
                it's the same underlying flag as chat access, and this
                card never reveals real phone/email regardless anyway. */}
            <div className="w-full flex flex-col gap-1.5 items-start pl-2">
              <UnlockStep icon={Camera} label={`Chat Fee ${photoUnlocked ? "Paid" : "Pending"}`} done={photoUnlocked} />
              <UnlockStep
                icon={MessageCircle}
                label={`Chat ${chatUnlocked ? "Unlocked" : "Locked"}`}
                done={chatUnlocked}
                isLast
              />
            </div>
          </div>

          {/* ── Right: details ──────────────────────────────────────────── */}
          <div className="flex-1 p-8 flex flex-col justify-between gap-6 bg-gradient-to-b from-white to-[#fdeef5]">
            {/* Attributes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              <AttrChip icon={Sparkles} label="Age Range" value={profile.ageRange} tone={TONE.age} />
              <AttrChip icon={MapPin} label="Province" value={profile.province} tone={TONE.province} />
              <AttrChip icon={Heart} label="Religion" value={profile.religion} tone={TONE.religion} />
              <AttrChip icon={Briefcase} label="Career" value={profile.profession} tone={TONE.career} />
              <AttrChip icon={Ruler} label="Height Range" value={profile.heightRange} tone={TONE.height} />
              <AttrChip icon={Users} label="Family Background" value={profile.familyValues} tone={TONE.family} />
            </div>

            {/* Compatibility breakdown — shows WHY the % is what it is,
                instead of just the bare number, so it reads as a reason
                to unlock rather than an unexplained score. */}
            {profile.compatibilityBreakdown && !("dealbreaker_failed" in profile.compatibilityBreakdown) && (
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-zinc-400 mb-2">Why this match</p>
                <div className="space-y-1.5">
                  {BREAKDOWN_LABELS.filter(([key]) => key in (profile.compatibilityBreakdown as Record<string, number>)).map(([key, label]) => {
                    const value = (profile.compatibilityBreakdown as Record<string, number>)[key];
                    const barColor = value >= 70 ? "#3fae6a" : value >= 40 ? "#C6A15B" : "#B3303F";
                    return (
                      <div key={key} className="flex items-center gap-2.5">
                        <span className="text-[11px] font-semibold text-zinc-500 w-20 flex-shrink-0">{label}</span>
                        <div className="flex-1 h-1.5 rounded-full bg-zinc-100 overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${value}%`, background: barColor }} />
                        </div>
                        <span className="text-[11px] font-bold w-8 text-right flex-shrink-0" style={{ color: barColor }}>{value}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {profile.compatibilityBreakdown && "dealbreaker_failed" in profile.compatibilityBreakdown && (
              <div className="flex items-center gap-2 text-[11px] text-red-500 font-semibold">
                <X className="w-3.5 h-3.5 flex-shrink-0" /> Outside one of your dealbreaker preferences
              </div>
            )}

            {/* Interests */}
            {profile.interests && profile.interests.length > 0 && (
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-zinc-400 mb-2">Interests</p>
                <div className="flex flex-wrap gap-2">
                  {profile.interests.map((interest, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 bg-gradient-to-r from-[#651D32]/8 to-[#8A4258]/8 text-[#4E1626] text-xs font-bold rounded-full border border-[#651D32]/10"
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="h-px bg-zinc-100" />

            {proposalStatus === "pending" && (
              <div className="flex items-center gap-3 bg-[#fdeef5] border border-[#f1c6da] rounded-xl px-4 py-3">
                <Heart className="w-4 h-4 text-[#651D32] flex-shrink-0" />
                <p className="text-xs text-[#4E1626] font-medium">
                  Unlock this profile's photo to reveal their details and start chatting — one-time Rs. 500 fee.
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3">
              {proposalStatus === "pending" && (
                <button
                  onClick={onUnlockProfile}
                  className="px-6 py-2.5 bg-gradient-to-r from-[#8A4258] to-[#651D32] text-white rounded-xl font-bold text-sm shadow-md hover:shadow-[#651D32]/30 hover:shadow-lg transition-all flex items-center gap-2"
                >
                  <Camera className="w-4 h-4" /> Unlock Profile & Chat — Rs. 500
                </button>
              )}
              {proposalStatus === "request_sent" && !photoUnlocked && (
                <>
                  <button
                    onClick={onUnlockPhoto}
                    className="px-5 py-2.5 bg-gradient-to-r from-[#8A4258] to-[#651D32] text-white rounded-xl font-bold text-sm shadow-md animate-pulse transition-all flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" /> Unlock Photo & Chat — Rs. 500
                  </button>
                  <button
                    onClick={onWithdraw}
                    className="px-5 py-2.5 bg-white border-2 border-zinc-200 text-zinc-500 rounded-xl font-bold text-sm hover:border-red-300 hover:text-red-600 hover:bg-red-50 transition-all"
                  >
                    Withdraw Request
                  </button>
                </>
              )}
              {contactUnlocked && chatUnlocked && (
                <button
                  onClick={onStartChat}
                  className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl font-bold text-sm shadow-md transition-all flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" /> Start Chat
                </button>
              )}

              <button
                onClick={onViewDetails}
                className="ml-auto px-5 py-2.5 bg-zinc-100 text-zinc-600 rounded-xl font-bold text-sm hover:bg-zinc-200 transition-all flex items-center gap-2"
              >
                <Eye className="w-4 h-4" /> View Details
              </button>
            </div>

            {/* Status banners */}
            {proposalStatus === "request_sent" && !photoUnlocked && (
              <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 animate-in slide-in-from-top-2 duration-200">
                <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                <div>
                  <p className="text-xs font-bold text-amber-800">Interest Sent</p>
                  <p className="text-[11px] text-amber-600">Unlock their photo to reveal contact details and start chatting.</p>
                </div>
              </div>
            )}
            {proposalStatus === "owner_rejected" && (
              <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3 animate-in slide-in-from-top-2 duration-200">
                <X className="w-4 h-4 text-red-500 flex-shrink-0" />
                <p className="text-xs font-bold text-red-700">This member declined your request.</p>
              </div>
            )}
            {contactUnlocked && chatUnlocked && (
              <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 animate-in slide-in-from-top-2 duration-200">
                <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-emerald-800">Photo, Contact & Chat Unlocked</p>
                  <p className="text-[11px] text-emerald-600">Contact details are visible and chat is unlocked below.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Direct Contact panel ─────────────────────────────────────────────── */}
      <div className="bg-white border border-zinc-200/80 rounded-3xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
          <h4 className="text-xs font-black text-zinc-800 uppercase tracking-wider flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#651D32]" /> Direct Contact
          </h4>
          <span className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium">
            <Lock className="w-3 h-3" /> Unlocks once you're a confirmed couple
          </span>
        </div>

        {/* Journey stepper */}
        <div className="mb-5 px-1">
          <JourneyStepper steps={journeySteps} />
        </div>

        {/* Phone/email never render from this card, regardless of payment
            or chat status — anonymous matching stays anonymous through
            chat too. Real contact details only ever appear once, on
            Couple Room's confirmation screen after both sides agree. */}
        <div className="flex items-center gap-4 bg-zinc-50 border border-dashed border-zinc-200 rounded-2xl p-5">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center flex-shrink-0">
            <Lock className="w-5 h-5 text-zinc-300" />
          </div>
          <div>
            <p className="text-sm font-bold text-zinc-500">Contact information is protected</p>
            <p className="text-xs text-zinc-400 mt-0.5">
              Chat first — phone and email reveal once you both confirm you're a couple
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-zinc-300 ml-auto" />
        </div>
      </div>

      {/* ── Chat panel ─────────────────────────────────────────────────────── */}
      <div className="bg-white border border-zinc-200/80 rounded-3xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h4 className="text-xs font-black text-zinc-800 uppercase tracking-wider flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-[#651D32]" /> Chat
          </h4>
          {!chatUnlocked && (
            <span className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium">
              <Lock className="w-3 h-3" /> Unlocks once you pay
            </span>
          )}
        </div>

        {chatUnlocked ? (
          <button
            onClick={onStartChat}
            className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-2xl font-bold text-sm shadow-md hover:shadow-lg transition-all animate-in slide-in-from-top-2 duration-300"
          >
            <MessageCircle className="w-4 h-4" /> Start Chatting
          </button>
        ) : (
          <div className="flex items-center gap-4 bg-zinc-50 border border-dashed border-zinc-200 rounded-2xl p-5">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center flex-shrink-0">
              <Lock className="w-5 h-5 text-zinc-300" />
            </div>
            <p className="text-sm font-bold text-zinc-500">
              Unlock the photo above to start chatting with this member.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
