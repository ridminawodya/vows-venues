"use client";

import React, { useState } from "react";
import {
  Heart,
  Sparkles,
  MapPin,
  BookOpen,
  Briefcase,
  Ruler,
  Crown,
  ShieldCheck,
  Clock,
  Camera,
  Phone,
  Mail,
  Lock,
  ChevronRight,
  Eye,
  Copy,
  Check,
  X,
  MessageCircle,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

export type ProposalStatus =
  | "pending"
  | "request_sent"
  | "owner_accepted"
  | "owner_rejected"
  | "photo_payment_pending"
  | "photo_unlocked"
  | "awaiting_mutual_like"
  | "contact_unlocked"
  | "chat_unlocked"
  | "not_interested";

export interface MatchProfile {
  fullName: string;
  profession: string;
  professionCategory: string;
  ageRange: string;
  province: string;
  educationLevel: string;
  religion: string;
  heightRange: string;
  interests: string[];
  compatibility: number;
  isKycVerified: boolean;
  phone: string;
  email: string;
}

interface MatchProfileCardProps {
  profile: MatchProfile;
  proposalStatus: ProposalStatus;
  photoUnlocked: boolean;
  contactUnlocked: boolean;
  chatUnlocked: boolean;
  onNotInterested: () => void;
  onInterested: () => void;
  onWithdraw: () => void;
  onUnlockPhoto: () => void;
  onStartChat: () => void;
  onViewDetails: () => void;
}

// ─── Jewel-toned attribute accents (one tone per field, brand-consistent) ────

const TONE = {
  age: "#c97d5f",
  province: "#c97d5f",
  education: "#42588f",
  religion: "#a93c49",
  career: "#2f7d63",
  height: "#7a2530",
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
            done ? "bg-[#eaa488] shadow-[0_0_0_3px_rgba(234,164,136,0.18)]" : "bg-white/10 border border-white/15"
          }`}
        >
          <Icon className={`w-3 h-3 ${done ? "text-[#3b1012]" : "text-white/40"}`} />
        </div>
        {!isLast && <div className={`w-px h-3 ${done ? "bg-[#eaa488]/50" : "bg-white/10"}`} />}
      </div>
      <span className={`text-xs font-bold ${done ? "text-[#eaa488]" : "text-white/35"}`}>{label}</span>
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
                  ? "bg-[#a93c49] border-[#a93c49] text-white"
                  : s.active
                  ? "bg-white border-[#eaa488] text-[#a93c49]"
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
            <div className={`h-0.5 flex-1 mx-1 rounded-full ${steps[i + 1].done ? "bg-[#a93c49]" : "bg-zinc-100"}`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

function CopyRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard unavailable — fail silently, copy is a nice-to-have
    }
  };

  return (
    <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
        <Icon className="w-5 h-5 text-emerald-600" />
      </div>
      <div className="min-w-0 flex-1">
        <span className="text-[10px] font-bold text-zinc-400 block uppercase tracking-wider">{label}</span>
        <p className="text-sm font-mono font-bold text-zinc-800 truncate">{value}</p>
      </div>
      <button
        onClick={handleCopy}
        className="w-8 h-8 rounded-lg flex items-center justify-center text-emerald-600 hover:bg-emerald-100 transition-colors flex-shrink-0"
        aria-label={`Copy ${label}`}
      >
        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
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
  onNotInterested,
  onInterested,
  onWithdraw,
  onUnlockPhoto,
  onStartChat,
  onViewDetails,
}: MatchProfileCardProps) {
  const compatibility = profile.compatibility || 0;
  const compatColor = compatibility >= 70 ? "#3fae6a" : compatibility >= 40 ? "#eaa488" : "#c65a68";

  const interestSent = proposalStatus !== "pending";
  const mutuallyAccepted = proposalStatus === "owner_accepted" || photoUnlocked || contactUnlocked;

  const journeySteps = [
    { label: "Interest Sent", done: interestSent },
    { label: "Mutual Accept", done: mutuallyAccepted, active: interestSent && !mutuallyAccepted },
    { label: "Photo Unlocked", done: photoUnlocked, active: mutuallyAccepted && !photoUnlocked },
    { label: "Partner Likes Back", done: contactUnlocked, active: photoUnlocked && !contactUnlocked },
    { label: "Chat Unlocked", done: chatUnlocked, active: contactUnlocked && !chatUnlocked },
  ];

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-300">
      {/* ── Match Card ─────────────────────────────────────────────────────── */}
      <div className="relative rounded-[28px] overflow-hidden shadow-lg border border-[#eaa488]/15">
        {/* Decorative top ribbon */}
        <div className="h-2 w-full bg-gradient-to-r from-[#a93c49] via-[#eaa488] to-[#a93c49]" />

        <div className="flex flex-col lg:flex-row items-stretch bg-white">
          {/* ── Left: medallion panel ────────────────────────────────────── */}
          <div className="w-full lg:w-[300px] relative shrink-0 px-8 py-10 flex flex-col items-center gap-7 text-center overflow-hidden bg-gradient-to-br from-[#a93c49] via-[#4a1418] to-[#150506]">
            {/* corner flourishes */}
            <svg className="absolute top-4 left-4 w-8 h-8 text-[#eaa488]/25" viewBox="0 0 32 32" fill="none">
              <path d="M2 2 Q2 16 16 16 M2 2 Q16 2 16 16" stroke="currentColor" strokeWidth="1.4" />
            </svg>
            <svg className="absolute top-4 right-4 w-8 h-8 text-[#eaa488]/25 -scale-x-100" viewBox="0 0 32 32" fill="none">
              <path d="M2 2 Q2 16 16 16 M2 2 Q16 2 16 16" stroke="currentColor" strokeWidth="1.4" />
            </svg>
            <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-[#eaa488]/[0.06] blur-2xl pointer-events-none" />

            {/* Medallion */}
            <div className="relative w-32 h-32 mt-2">
              <div
                className={`absolute inset-0 rounded-full border-2 border-dashed border-[#eaa488]/45 ${
                  !photoUnlocked ? "animate-[spin_14s_linear_infinite]" : ""
                }`}
              />
              <div className="absolute inset-[7px] rounded-full p-[2px] bg-gradient-to-br from-[#eaa488] via-[#eaa488] to-[#eaa488]/40">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#3b1012] flex items-center justify-center">
                  {photoUnlocked ? (
                    <img
                      src="/assets/men.jpg"
                      alt={profile.fullName}
                      className="w-full h-full object-cover animate-in zoom-in duration-500"
                    />
                  ) : (
                    <span className="text-4xl font-black text-[#eaa488]">?</span>
                  )}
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

            {/* Name / profession */}
            <div className="mt-3">
              <h3 className="text-xl font-black tracking-wide text-white font-serif">
                {photoUnlocked ? profile.fullName : "Hidden Profile"}
              </h3>
              <p className="text-xs text-white/45 mt-1.5 font-medium">
                {profile.profession || "Profession not shared"}
              </p>
            </div>

            {/* KYC chip */}
            <div
              className={`w-full py-2 px-4 rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 border ${
                profile.isKycVerified
                  ? "bg-emerald-400/10 border-emerald-400/20 text-emerald-300"
                  : "bg-white/6 border-white/10 text-[#eaa488]"
              }`}
            >
              {profile.isKycVerified ? <ShieldCheck className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
              {profile.isKycVerified ? "KYC Verified" : "Verification Pending"}
            </div>

            {/* Unlock steps */}
            <div className="w-full flex flex-col gap-1.5 items-start pl-2">
              <UnlockStep icon={Camera} label={`Photo ${photoUnlocked ? "Unlocked" : "Locked"}`} done={photoUnlocked} />
              <UnlockStep
                icon={Phone}
                label={`Contact ${contactUnlocked ? "Unlocked" : "Locked"}`}
                done={contactUnlocked}
              />
              <UnlockStep
                icon={MessageCircle}
                label={`Chat ${chatUnlocked ? "Unlocked" : "Locked"}`}
                done={chatUnlocked}
                isLast
              />
            </div>
          </div>

          {/* ── Right: details ──────────────────────────────────────────── */}
          <div className="flex-1 p-8 flex flex-col justify-between gap-6 bg-gradient-to-b from-white to-[#feeec5]">
            {/* Attributes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              <AttrChip icon={Sparkles} label="Age Range" value={profile.ageRange} tone={TONE.age} />
              <AttrChip icon={MapPin} label="Province" value={profile.province} tone={TONE.province} />
              <AttrChip icon={BookOpen} label="Education" value={profile.educationLevel} tone={TONE.education} />
              <AttrChip icon={Heart} label="Religion" value={profile.religion} tone={TONE.religion} />
              <AttrChip icon={Briefcase} label="Career" value={profile.professionCategory} tone={TONE.career} />
              <AttrChip icon={Ruler} label="Height Range" value={profile.heightRange} tone={TONE.height} />
            </div>

            {/* Interests */}
            {profile.interests && profile.interests.length > 0 && (
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-zinc-400 mb-2">Interests</p>
                <div className="flex flex-wrap gap-2">
                  {profile.interests.map((interest, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 bg-gradient-to-r from-[#a93c49]/8 to-[#eaa488]/8 text-[#a93c49] text-xs font-bold rounded-full border border-[#a93c49]/10"
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="h-px bg-zinc-100" />

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3">
              {proposalStatus === "pending" && (
                <>
                  <button
                    onClick={onNotInterested}
                    className="px-5 py-2.5 bg-white border-2 border-zinc-200 text-zinc-500 rounded-xl font-bold text-sm hover:border-red-300 hover:text-red-600 hover:bg-red-50 transition-all"
                  >
                    Not Interested
                  </button>
                  <button
                    onClick={onInterested}
                    className="px-6 py-2.5 bg-gradient-to-r from-[#a93c49] to-[#a93c49] text-white rounded-xl font-bold text-sm shadow-md hover:shadow-[#a93c49]/30 hover:shadow-lg transition-all flex items-center gap-2"
                  >
                    <Heart className="w-4 h-4 fill-current" /> I'm Interested
                  </button>
                </>
              )}
              {proposalStatus === "request_sent" && (
                <button
                  onClick={onWithdraw}
                  className="px-5 py-2.5 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl font-bold text-sm hover:bg-amber-100 transition-all"
                >
                  Withdraw Request
                </button>
              )}
              {proposalStatus === "owner_accepted" && !photoUnlocked && (
                <button
                  onClick={onUnlockPhoto}
                  className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white rounded-xl font-bold text-sm shadow-md animate-pulse transition-all flex items-center gap-2"
                >
                  <Camera className="w-4 h-4" /> Unlock Photo — Rs. 500
                </button>
              )}
              {photoUnlocked && !contactUnlocked && (
                <div className="flex items-center gap-2.5 px-5 py-2.5 bg-gradient-to-r from-[#eaa488]/15 to-[#a93c49]/10 border border-[#eaa488]/30 rounded-xl">
                  <div className="w-2 h-2 rounded-full bg-[#a93c49] animate-pulse flex-shrink-0" />
                  <span className="text-sm font-bold text-[#a93c49]">
                    Waiting for {profile.fullName || "them"} to like you back…
                  </span>
                </div>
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
            {proposalStatus === "request_sent" && (
              <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 animate-in slide-in-from-top-2 duration-200">
                <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                <div>
                  <p className="text-xs font-bold text-amber-800">Request Sent — Awaiting Response</p>
                  <p className="text-[11px] text-amber-600">We'll notify you when the member responds.</p>
                </div>
              </div>
            )}
            {proposalStatus === "owner_rejected" && (
              <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3 animate-in slide-in-from-top-2 duration-200">
                <X className="w-4 h-4 text-red-500 flex-shrink-0" />
                <p className="text-xs font-bold text-red-700">This member declined your request.</p>
              </div>
            )}
            {proposalStatus === "awaiting_mutual_like" && (
              <div className="flex items-center gap-3 bg-[#a93c49]/5 border border-[#a93c49]/15 rounded-xl px-4 py-3 animate-in slide-in-from-top-2 duration-200">
                <Heart className="w-4 h-4 text-[#a93c49] flex-shrink-0 animate-pulse" />
                <div>
                  <p className="text-xs font-bold text-[#a93c49]">Photo Unlocked — Waiting on Mutual Like</p>
                  <p className="text-[11px] text-zinc-500">
                    Contact details and chat unlock the moment {profile.fullName || "they"} like you back too.
                  </p>
                </div>
              </div>
            )}
            {contactUnlocked && chatUnlocked && (
              <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 animate-in slide-in-from-top-2 duration-200">
                <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-emerald-800">It's a Mutual Match!</p>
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
            <Phone className="w-4 h-4 text-[#a93c49]" /> Direct Contact
          </h4>
          {!contactUnlocked && (
            <span className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium">
              <Lock className="w-3 h-3" /> Unlocks after mutual consent
            </span>
          )}
        </div>

        {/* Journey stepper */}
        <div className="mb-5 px-1">
          <JourneyStepper steps={journeySteps} />
        </div>

        {contactUnlocked ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in slide-in-from-top-2 duration-300">
            <CopyRow icon={Phone} label="Phone" value={profile.phone} />
            <CopyRow icon={Mail} label="Email" value={profile.email} />
          </div>
        ) : (
          <div className="flex items-center gap-4 bg-zinc-50 border border-dashed border-zinc-200 rounded-2xl p-5">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center flex-shrink-0">
              <Lock className="w-5 h-5 text-zinc-300" />
            </div>
            <div>
              <p className="text-sm font-bold text-zinc-500">Contact information is protected</p>
              <p className="text-xs text-zinc-400 mt-0.5">
                Express interest → receive acceptance → unlock photo → wait for mutual like → contact unlocks
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-300 ml-auto" />
          </div>
        )}
      </div>

      {/* ── Chat panel ─────────────────────────────────────────────────────── */}
      <div className="bg-white border border-zinc-200/80 rounded-3xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h4 className="text-xs font-black text-zinc-800 uppercase tracking-wider flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-[#a93c49]" /> Chat
          </h4>
          {!chatUnlocked && (
            <span className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium">
              <Lock className="w-3 h-3" /> Unlocks with a mutual match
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
              Chat unlocks the moment you're a mutual match with {photoUnlocked ? profile.fullName : "this member"}.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
