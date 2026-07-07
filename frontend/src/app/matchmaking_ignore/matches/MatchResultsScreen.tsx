"use client";
import React, { useState } from "react";
import {
  Heart, Eye, X, Check, Shield, Sparkles, Star,
  MapPin, GraduationCap, Briefcase, AlertTriangle,
  ChevronDown, ChevronUp, Award,
} from "lucide-react";

/* ──────────────────────────────────────────── types */
interface Match {
  id: string;
  seeker_code: string;
  gender: string;
  age: number;
  height: number;
  education: string;
  profession: string;
  location: string;
  religion: string;
  caste: string;
  bio: string;
  score: number;
  soft_score?: number;
  match_id: string;
  status: "Pending" | "Accepted" | "Rejected";
  porondam: any;
  proposal_status?: string;
  hard_validation?: any;
}

interface MatchResultsScreenProps {
  matches: Match[];
  warnings: string[];
  loading: boolean;
  onUpdateStatus: (matchId: string, status: "Accepted" | "Rejected") => Promise<void>;
}

/* ──────────────────────────────────────────── helpers */
function scoreColor(s: number) {
  return s >= 80 ? "var(--color-success)" : s >= 60 ? "var(--brand-gold-deep)" : "var(--color-danger)";
}
function scoreLabel(s: number) {
  return s >= 80 ? "Excellent" : s >= 60 ? "Good" : "Low";
}
function getMonogram(code: string) {
  const p = code.split("-");
  return p.length > 1 ? p[1].substring(0, 2).toUpperCase() : code.substring(0, 2).toUpperCase();
}

/* ──────────────────────────────────────────── ScoreRing */
function ScoreRing({ score, size = 64 }: { score: number; size?: number }) {
  const r   = 15.9155;
  const circ = 2 * Math.PI * r;
  const col  = scoreColor(score);

  return (
    <div className="flex flex-col items-center gap-1" aria-label={`Compatibility score: ${score}%`}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="w-full h-full" style={{ transform: "rotate(-90deg)" }} viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r={r} fill="none" stroke="#EDE8E0" strokeWidth="3" />
          <circle
            cx="18" cy="18" r={r}
            fill="none"
            stroke={col}
            strokeWidth="3"
            strokeDasharray={`${circ * (score / 100)} ${circ}`}
            strokeLinecap="round"
            style={{ transition: "stroke-dasharray 1s cubic-bezier(.4,0,.2,1)" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-serif font-black" style={{ fontSize: size < 70 ? "13px" : "16px", color: col }}>
            {score}%
          </span>
        </div>
      </div>
      <span className="text-[10px] font-bold font-sans" style={{ color: col }}>
        {scoreLabel(score)}
      </span>
    </div>
  );
}

/* ──────────────────────────────────────────── Detail Modal */
function MatchDetailModal({
  match,
  onClose,
  onAccept,
  onReject,
}: {
  match: Match;
  onClose: () => void;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
}) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const monogram = getMonogram(match.seeker_code);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.62)", backdropFilter: "blur(6px)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-modal-title"
    >
      <div
        className="rounded-3xl max-w-xl w-full shadow-2xl flex flex-col overflow-hidden scale-in"
        style={{
          background: "var(--color-surface)",
          border: "1.5px solid var(--color-border-solid)",
          maxHeight: "92vh",
        }}
      >
        {/* Header */}
        <div
          className="p-6 text-white relative overflow-hidden flex-shrink-0"
          style={{ background: "linear-gradient(135deg, var(--brand-burgundy), var(--brand-burgundy-deep))" }}
        >
          <div className="absolute inset-0 ornament opacity-[0.07] pointer-events-none" aria-hidden="true" />
          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center font-serif font-bold text-lg flex-shrink-0"
                style={{
                  background: "rgba(212,175,55,0.20)",
                  border: "1px solid rgba(212,175,55,0.30)",
                  color: "var(--brand-gold-light)",
                }}
              >
                {monogram}
              </div>
              <div>
                <h3 id="match-modal-title" className="font-serif font-bold text-xl">
                  {match.seeker_code}
                </h3>
                <p className="text-xs font-sans" style={{ color: "rgba(255,255,255,0.60)" }}>
                  {match.age} yrs · {match.gender} · {match.location}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-all flex-shrink-0"
              style={{ background: "rgba(255,255,255,0.12)" }}
              aria-label="Close match details"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <ScoreRing score={Math.round(match.score)} size={80} />
            <div>
              <p className="font-sans text-sm font-semibold" style={{ color: "rgba(255,255,255,0.80)" }}>
                Combined Compatibility
              </p>
              <p className="font-sans text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.50)" }}>
                {match.porondam ? "60% Preferences + 40% Horoscope" : "100% Constraint Preferences"}
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 p-6 space-y-5">

          {/* Proposal approved banner */}
          {match.proposal_status === "approved" && (
            <div
              className="flex items-center gap-3 p-4 rounded-2xl"
              style={{ background: "var(--color-success-bg)", border: "1px solid rgba(27,126,74,0.20)" }}
              role="status"
            >
              <Check className="w-5 h-5 flex-shrink-0" style={{ color: "var(--color-success)" }} />
              <div>
                <p className="font-sans font-bold text-sm" style={{ color: "var(--color-success)" }}>
                  Proposal Approved
                </p>
                <p className="font-sans text-xs mt-0.5" style={{ color: "rgba(27,126,74,0.70)" }}>
                  Passed all hard constraints validation
                </p>
              </div>
            </div>
          )}

          {/* Score breakdown */}
          {(match.soft_score || match.porondam) && (
            <div>
              <button
                className="w-full flex items-center justify-between mb-3 font-sans text-xs font-bold uppercase tracking-wider"
                style={{ color: "var(--color-text-muted)" }}
                onClick={() => setShowBreakdown((s) => !s)}
                aria-expanded={showBreakdown}
              >
                Score Breakdown
                {showBreakdown
                  ? <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  : <ChevronDown className="w-4 h-4" aria-hidden="true" />
                }
              </button>
              {showBreakdown && (
                <div
                  className="rounded-2xl p-4 space-y-3 scale-in"
                  style={{ background: "var(--color-background-alt)", border: "1px solid var(--color-border-solid)" }}
                >
                  {match.soft_score && (
                    <div className="flex items-center justify-between">
                      <span className="font-sans text-sm text-[var(--color-text)]">Soft Preferences</span>
                      <span className="font-serif font-bold text-[var(--color-primary)]">{match.soft_score}%</span>
                    </div>
                  )}
                  {match.porondam && (
                    <div className="flex items-center justify-between">
                      <span className="font-sans text-sm text-[var(--color-text)]">Horoscope (Porondam)</span>
                      <span className="font-serif font-bold" style={{ color: "var(--color-secondary-dark)" }}>
                        {match.porondam.total_score}%
                      </span>
                    </div>
                  )}
                  <div className="h-px" style={{ background: "var(--color-border-solid)" }} />
                  <div className="flex items-center justify-between">
                    <span className="font-sans font-semibold text-sm text-[var(--color-text)]">Final Score</span>
                    <span className="font-serif font-black text-lg text-[var(--color-primary)]">
                      {Math.round(match.score)}%
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Astrological warnings */}
          {match.porondam?.warnings?.length > 0 && (
            <div
              className="p-4 rounded-2xl"
              style={{ background: "rgba(212,175,55,0.08)", border: "1px solid var(--color-border-gold)" }}
            >
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" style={{ color: "var(--brand-gold-deep)" }} aria-hidden="true" />
                <span className="font-sans font-bold text-sm" style={{ color: "var(--brand-gold-deep)" }}>
                  Astrological Warnings
                </span>
              </div>
              {match.porondam.warnings.map((w: string, i: number) => (
                <p key={i} className="font-sans text-xs text-[var(--color-text-muted)] mt-1 leading-relaxed">
                  · {w}
                </p>
              ))}
            </div>
          )}

          {/* Hard constraint cells */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Shield className="w-4 h-4 flex-shrink-0" style={{ color: "var(--color-primary)" }} aria-hidden="true" />
              <span className="field-label" style={{ marginBottom: 0 }}>Hard Constraints Verified</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Religion",  value: match.religion },
                { label: "Location",  value: match.location },
                { label: "Caste",     value: match.caste },
                { label: "Height",    value: `${match.height} cm` },
                { label: "Education", value: match.education?.split(" ")[0] },
                { label: "Age",       value: `${match.age} yrs` },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2 p-3 rounded-xl"
                  style={{ background: "var(--color-success-bg)", border: "1px solid rgba(27,126,74,0.18)" }}
                >
                  <Check className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--color-success)" }} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[9px] font-bold font-sans text-[var(--color-text-muted)] uppercase tracking-wide">
                      {item.label}
                    </p>
                    <p className="font-sans font-semibold text-xs text-[var(--color-text)] truncate">
                      {item.value || "—"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bio */}
          {match.bio && (
            <div>
              <p className="field-label">About</p>
              <p className="font-sans text-sm text-[var(--color-text-muted)] leading-relaxed italic">
                &ldquo;{match.bio}&rdquo;
              </p>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div
          className="p-5 flex gap-3 flex-shrink-0"
          style={{ borderTop: "1px solid var(--color-border-solid)" }}
        >
          {match.status !== "Rejected" && (
            <button
              onClick={() => onReject(match.match_id)}
              className="btn-ghost flex-1"
              aria-label={`Decline match with ${match.seeker_code}`}
            >
              <X className="w-4 h-4" aria-hidden="true" /> Decline
            </button>
          )}
          {match.status !== "Accepted" && (
            <button
              onClick={() => onAccept(match.match_id)}
              className="btn-primary flex-1"
              aria-label={`Accept match with ${match.seeker_code}`}
            >
              <Heart className="w-4 h-4" aria-hidden="true" /> Accept Match
            </button>
          )}
          {match.status === "Accepted" && (
            <div
              className="flex-1 flex items-center justify-center gap-2 text-sm font-bold rounded-[var(--radius-sm)]"
              style={{ background: "var(--color-success-bg)", color: "var(--color-success)" }}
              role="status"
            >
              <Check className="w-4 h-4" /> Accepted
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────── Main Component */
export default function MatchResultsScreen({
  matches,
  warnings,
  loading,
  onUpdateStatus,
}: MatchResultsScreenProps) {
  const [selected, setSelected] = useState<Match | null>(null);

  if (loading) {
    return (
      <div className="luxury-card p-16 text-center space-y-4" role="status" aria-label="Loading matches">
        <div className="w-10 h-10 spinner mx-auto" />
        <p className="font-sans text-sm text-[var(--color-text-muted)] font-semibold">
          Applying compatibility engine &amp; Porondam scoring…
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in-up">

      {/* Warnings banner */}
      {warnings.length > 0 && (
        <div
          className="luxury-card p-5 flex items-start gap-4"
          style={{ borderLeft: "4px solid var(--color-secondary)" }}
          role="alert"
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "rgba(212,175,55,0.12)" }}
          >
            <AlertTriangle className="w-5 h-5" style={{ color: "var(--color-secondary)" }} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-sans font-bold text-sm text-[var(--color-primary)] mb-1.5">
              Incomplete Profile — Matches may be limited
            </p>
            {warnings.slice(0, 3).map((w, i) => (
              <p key={i} className="font-sans text-xs text-[var(--color-text-muted)] leading-relaxed">
                · {w}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-serif text-xl font-bold text-[var(--color-primary)]">
            Top Match Suggestions
          </h2>
          <p className="font-sans text-xs text-[var(--color-text-muted)] mt-0.5">
            {matches.length} compatible profile{matches.length !== 1 ? "s" : ""} found
          </p>
        </div>
        <span className="badge badge-gold flex items-center gap-1.5">
          <Award className="w-3 h-3" aria-hidden="true" /> AI Ranked
        </span>
      </div>

      {/* Empty state */}
      {matches.length === 0 ? (
        <div className="luxury-card p-14 text-center space-y-4">
          <Heart
            className="w-12 h-12 mx-auto"
            style={{ color: "rgba(128,0,32,0.18)" }}
            aria-hidden="true"
          />
          <h3 className="font-serif font-bold text-lg text-[var(--color-primary)]">No Matches Found</h3>
          <p className="font-sans text-sm text-[var(--color-text-muted)] max-w-xs mx-auto leading-relaxed">
            Try relaxing your hard constraints or completing your horoscope to discover more compatible profiles.
          </p>
        </div>
      ) : (
        <div className="space-y-4" role="list" aria-label="Top match suggestions">
          {matches.map((m, idx) => {
            const monogram = getMonogram(m.seeker_code);
            const col      = scoreColor(Math.round(m.score));

            return (
              <div
                key={m.id}
                className={`luxury-card p-5 relative overflow-hidden transition-all ${
                  m.status === "Accepted" ? "ring-2 ring-[var(--color-success)] ring-opacity-30" :
                  m.status === "Rejected" ? "opacity-55" : ""
                }`}
                role="listitem"
              >
                {/* Rank */}
                <div
                  className="absolute top-4 left-4 w-7 h-7 rounded-full flex items-center justify-center"
                  style={{ background: "rgba(128,0,32,0.08)" }}
                  aria-hidden="true"
                >
                  <span className="font-serif font-black text-xs text-[var(--color-primary)]">
                    #{idx + 1}
                  </span>
                </div>

                <div className="flex items-start gap-4 pl-9">
                  {/* Avatar */}
                  <div
                    className="relative w-14 h-14 rounded-2xl flex items-center justify-center font-serif font-bold text-lg text-white shadow-md flex-shrink-0 mt-0.5"
                    style={{ background: "linear-gradient(135deg, var(--brand-burgundy-soft), var(--brand-burgundy-deep))" }}
                    aria-hidden="true"
                  >
                    {monogram}
                    {m.porondam && (
                      <span
                        className="absolute -bottom-1.5 -right-1.5 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center"
                        style={{ background: "linear-gradient(135deg, var(--brand-gold), var(--brand-gold-deep))" }}
                        aria-label="Porondam matching available"
                      >
                        <Sparkles className="w-2.5 h-2.5 text-white" aria-hidden="true" />
                      </span>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-sans font-bold text-sm text-[var(--color-text)]">
                        {m.seeker_code}
                      </span>
                      {m.status === "Accepted" && (
                        <span className="badge badge-success">
                          <Check className="w-2.5 h-2.5" aria-hidden="true" /> Accepted
                        </span>
                      )}
                      {m.status === "Rejected" && (
                        <span className="badge badge-neutral">Declined</span>
                      )}
                      {m.status === "Pending" && (
                        <span className="badge badge-neutral">Pending</span>
                      )}
                    </div>

                    <p className="font-sans text-xs text-[var(--color-text-muted)] mt-1">
                      {m.age} yrs · {m.height} cm · {m.location}
                    </p>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs font-sans">
                      <span className="text-[var(--color-text-muted)] flex items-center gap-1">
                        <Star className="w-3 h-3 flex-shrink-0" style={{ color: "var(--color-secondary-dark)" }} aria-hidden="true" />
                        {m.religion}
                      </span>
                      <span className="text-[var(--color-text-muted)] flex items-center gap-1">
                        <GraduationCap className="w-3 h-3 flex-shrink-0" style={{ color: "var(--color-secondary-dark)" }} aria-hidden="true" />
                        {m.education?.split(" ")[0]}
                      </span>
                      <span className="text-[var(--color-text-muted)] flex items-center gap-1">
                        <Briefcase className="w-3 h-3 flex-shrink-0" style={{ color: "var(--color-secondary-dark)" }} aria-hidden="true" />
                        {m.profession}
                      </span>
                    </div>
                  </div>

                  {/* Score ring */}
                  <div className="flex-shrink-0">
                    <ScoreRing score={Math.round(m.score)} size={64} />
                  </div>
                </div>

                {/* Horoscope strip */}
                {m.porondam && (
                  <div
                    className="mt-3 ml-9 flex items-center gap-2 rounded-xl p-2.5"
                    style={{ background: "rgba(212,175,55,0.07)", border: "1px solid rgba(212,175,55,0.20)" }}
                  >
                    <Sparkles className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--color-secondary)" }} aria-hidden="true" />
                    <span className="font-sans text-xs font-semibold" style={{ color: "var(--color-secondary-dark)" }}>
                      Porondam: {Math.round(m.porondam.total_score)}% · {m.porondam.points_earned}/{m.porondam.points_max} pts
                    </span>
                    {m.porondam.warnings?.length > 0 && (
                      <span className="ml-auto badge badge-primary flex items-center gap-1">
                        <AlertTriangle className="w-2.5 h-2.5" aria-hidden="true" /> Dosha
                      </span>
                    )}
                  </div>
                )}

                {/* Soft score strip */}
                {m.soft_score && (
                  <div
                    className="mt-3 ml-9 flex items-center gap-2 rounded-xl p-2.5"
                    style={{ background: "rgba(128,0,32,0.05)", border: "1px solid rgba(128,0,32,0.12)" }}
                  >
                    <Award className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--color-primary)" }} aria-hidden="true" />
                    <span className="font-sans text-xs font-semibold text-[var(--color-primary)]">
                      Preferences Match: {m.soft_score}%
                    </span>
                    {m.proposal_status === "approved" && (
                      <span className="ml-auto badge badge-success flex items-center gap-1">
                        <Check className="w-2.5 h-2.5" aria-hidden="true" /> Approved
                      </span>
                    )}
                  </div>
                )}

                {/* Actions */}
                <div
                  className="mt-4 ml-9 flex items-center gap-2"
                  style={{ paddingTop: "14px", borderTop: "1px solid var(--color-border-solid)" }}
                >
                  <button
                    onClick={() => setSelected(m)}
                    className="btn-ghost text-xs py-2 px-4 flex items-center gap-1.5 rounded-xl"
                    aria-label={`View details for ${m.seeker_code}`}
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" /> View Details
                  </button>

                  {m.status !== "Rejected" && (
                    <button
                      onClick={() => onUpdateStatus(m.match_id, "Rejected")}
                      className="w-8 h-8 rounded-xl flex items-center justify-center transition-all flex-shrink-0"
                      style={{ border: "1.5px solid rgba(179,48,63,0.25)", color: "var(--color-danger)" }}
                      aria-label={`Decline ${m.seeker_code}`}
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}

                  {m.status !== "Accepted" && (
                    <button
                      onClick={() => onUpdateStatus(m.match_id, "Accepted")}
                      className="btn-primary text-xs py-2 px-4 rounded-xl"
                      aria-label={`Accept match with ${m.seeker_code}`}
                    >
                      <Heart className="w-3.5 h-3.5" aria-hidden="true" /> Accept
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail modal */}
      {selected && (
        <MatchDetailModal
          match={selected}
          onClose={() => setSelected(null)}
          onAccept={(id) => { onUpdateStatus(id, "Accepted"); setSelected(null); }}
          onReject={(id) => { onUpdateStatus(id, "Rejected"); setSelected(null); }}
        />
      )}
    </div>
  );
}
