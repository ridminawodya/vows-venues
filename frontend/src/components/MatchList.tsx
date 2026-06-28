import React, { useState, useEffect, useRef } from 'react';
import { Heart, X, Check, Eye, HelpCircle, Star, Compass, Award, AlertTriangle } from 'lucide-react';

interface MatchSuggestion {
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
  match_id: string;
  status: 'Pending' | 'Accepted' | 'Rejected';
  porondam: {
    total_score: number;
    points_earned: number;
    points_max: number;
    breakdown: Record<string, { score: number; max: number; description: string }>;
    warnings: string[];
  } | null;
}

interface MatchListProps {
  matches: MatchSuggestion[];
  warnings: string[];
  onUpdateStatus: (matchId: string, status: 'Accepted' | 'Rejected') => Promise<void>;
  loading: boolean;
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'Accepted') return <span className="badge badge-success">Accepted</span>;
  if (status === 'Rejected') return <span className="badge bg-[var(--color-danger-bg)] text-[var(--color-danger)] border border-[var(--color-danger)]/20">Rejected</span>;
  return <span className="badge badge-gold">Pending Review</span>;
}

export default function MatchList({ matches, warnings, onUpdateStatus, loading }: MatchListProps) {
  const [selectedMatch, setSelectedMatch] = useState<MatchSuggestion | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const getScoreColor = (score: number) =>
    score >= 80 ? 'var(--color-primary)' : score >= 60 ? 'var(--color-secondary-dark)' : 'var(--color-text-muted)';

  // Focus the close button when the modal opens, and allow Escape to dismiss it.
  useEffect(() => {
    if (selectedMatch) {
      closeBtnRef.current?.focus();
      const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelectedMatch(null); };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }
  }, [selectedMatch]);

  return (
    <div className="space-y-6">
      {/* Warning Detection Banner */}
      {warnings.length > 0 && (
        <div className="rounded-[var(--radius-md)] p-4" style={{ background: 'var(--color-danger-bg)', border: '1px solid var(--color-danger)' }}>
          <div className="flex items-center gap-2 font-bold text-sm mb-1.5" style={{ color: 'var(--color-danger)' }}>
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>Missing information ({warnings.length})</span>
          </div>
          <ul className="list-disc list-inside text-xs space-y-1 ml-1 leading-relaxed" style={{ color: 'var(--color-danger)' }}>
            {warnings.map((warn, index) => <li key={index}>{warn}</li>)}
          </ul>
        </div>
      )}

      {loading ? (
        <div className="text-center py-14 premium-card">
          <div className="w-9 h-9 rounded-full spinner mx-auto mb-4" role="status" aria-label="Loading matches" />
          <p className="text-sm font-bold text-[var(--color-primary)]">Calculating compatible matches…</p>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">Applying hard filters and soft scoring weights</p>
        </div>
      ) : matches.length === 0 ? (
        <div className="text-center py-16 premium-card space-y-3 max-w-lg mx-auto">
          <HelpCircle className="w-12 h-12 mx-auto" style={{ color: 'var(--color-primary)', opacity: 0.3 }} />
          <h3 className="font-serif text-lg font-semibold text-[var(--color-primary)]">No matching suggestions found</h3>
          <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
            Try relaxing your <span className="font-semibold text-[var(--color-primary)]">Hard Constraints</span> — broaden the age range, add more locations, or allow other religions — to see compatible matches.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {matches.map((match, idx) => {
            const hasDosha = match.porondam?.warnings && match.porondam.warnings.length > 0;
            return (
              <div
                key={match.id}
                className="premium-card p-6 flex flex-col justify-between space-y-4 stagger-item"
                style={{ animationDelay: `${idx * 60}ms` }}
              >
                {/* Card Header */}
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <h3 className="font-serif font-semibold text-[var(--color-primary)] text-base flex items-center gap-1.5 flex-wrap">
                      {match.seeker_code}
                      {hasDosha && (
                        <span className="badge badge-gold !text-[8px]">⚠ Dosha Alert</span>
                      )}
                    </h3>
                    <p className="text-xs text-[var(--color-text-muted)] font-medium mt-0.5">
                      {match.age} yrs • {match.height} cm • {match.location}
                    </p>
                  </div>

                  {/* Circular Compatibility Indicator */}
                  <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
                      <path
                        strokeWidth="3.5" stroke="var(--color-border-solid)" fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        strokeDasharray={`${match.score}, 100`}
                        strokeWidth="3.5" strokeLinecap="round"
                        stroke={getScoreColor(match.score)} fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        style={{ transition: 'stroke-dasharray 0.6s var(--ease-standard)' }}
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center" role="img" aria-label={`${Math.round(match.score)} percent compatibility`}>
                      <span className="text-xs font-black" style={{ color: getScoreColor(match.score) }}>
                        {Math.round(match.score)}%
                      </span>
                      <span className="text-[6px] text-[var(--color-text-muted)] font-bold uppercase tracking-wider -mt-0.5">Match</span>
                    </div>
                  </div>
                </div>

                {/* Profile Brief */}
                <div className="space-y-1.5 text-xs font-semibold py-3" style={{ color: 'var(--color-text)', borderTop: '1px solid var(--color-border-solid)', borderBottom: '1px solid var(--color-border-solid)' }}>
                  <div className="grid grid-cols-2 gap-2">
                    <div><span className="text-[var(--color-text-muted)] font-normal">Religion:</span> {match.religion}</div>
                    <div><span className="text-[var(--color-text-muted)] font-normal">Caste:</span> {match.caste}</div>
                  </div>
                  <div><span className="text-[var(--color-text-muted)] font-normal">Education:</span> {match.education}</div>
                  <div><span className="text-[var(--color-text-muted)] font-normal">Profession:</span> {match.profession}</div>
                  {match.bio && (
                    <div className="text-[11px] leading-relaxed line-clamp-2 mt-2 p-2 rounded-[var(--radius-sm)] italic font-normal"
                      style={{ color: 'var(--color-text-muted)', background: 'var(--color-background-alt)' }}>
                      &ldquo;{match.bio}&rdquo;
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <StatusBadge status={match.status} />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedMatch(match)}
                      className="btn-icon"
                      title="View compatibility breakdown"
                      aria-label={`View compatibility breakdown for ${match.seeker_code}`}
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    {match.status !== 'Rejected' && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(match.match_id, 'Rejected')}
                        className="btn-icon"
                        style={{ color: 'var(--color-danger)' }}
                        title="Reject match"
                        aria-label={`Reject match with ${match.seeker_code}`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}

                    {match.status !== 'Accepted' && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(match.match_id, 'Accepted')}
                        className="w-10 h-10 inline-flex items-center justify-center rounded-[var(--radius-sm)] text-white transition-all cursor-pointer hover:-translate-y-0.5"
                        style={{ background: 'var(--color-primary)', boxShadow: 'var(--shadow-burgundy-glow)' }}
                        title="Accept match"
                        aria-label={`Accept match with ${match.seeker_code}`}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* COMPATIBILITY BREAKDOWN MODAL */}
      {selectedMatch && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedMatch(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="match-modal-title"
            className="rounded-[var(--radius-lg)] max-w-2xl w-full shadow-2xl overflow-hidden max-h-[90vh] flex flex-col scale-in"
            style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border-solid)' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 flex items-center justify-between text-white"
              style={{ background: 'linear-gradient(135deg, var(--brand-burgundy), var(--brand-burgundy-deep))' }}>
              <div>
                <h3 id="match-modal-title" className="font-serif font-semibold text-lg flex items-center gap-2">
                  <Heart className="w-5 h-5 fill-current" style={{ color: 'var(--brand-gold-light)' }} />
                  Compatibility: {selectedMatch.seeker_code}
                </h3>
                <p className="text-xs text-white/75 mt-0.5">Detailed compatibility scoring breakdown</p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => setSelectedMatch(null)}
                className="text-white/85 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-[var(--radius-sm)] cursor-pointer transition-all"
                aria-label="Close compatibility breakdown"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* Overall Score */}
              <div className="luxury-card flex items-center gap-4 p-4" style={{ background: 'var(--color-background-alt)' }}>
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center text-white font-black text-lg shrink-0"
                  style={{ background: 'var(--color-primary)', boxShadow: 'var(--shadow-burgundy-glow)', border: '2px solid var(--brand-gold)' }}
                >
                  {Math.round(selectedMatch.score)}%
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[var(--color-primary)]">Combined Match Score</h4>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {selectedMatch.porondam
                      ? 'Weighted average: 60% soft preferences + 40% astrological Porondam compatibility.'
                      : 'Based entirely on your configured soft preference weights and values.'}
                  </p>
                </div>
              </div>

              {/* Porondam Warnings */}
              {selectedMatch.porondam?.warnings && selectedMatch.porondam.warnings.length > 0 && (
                <div className="rounded-[var(--radius-md)] p-4 space-y-1" style={{ background: 'var(--color-warning-bg)', border: '1px solid var(--color-border-gold)' }}>
                  <div className="flex items-center gap-2 font-bold text-xs" style={{ color: 'var(--color-secondary-dark)' }}>
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Traditional astrological warnings</span>
                  </div>
                  <ul className="list-disc list-inside text-[11px] font-medium space-y-0.5" style={{ color: 'var(--color-text)' }}>
                    {selectedMatch.porondam.warnings.map((w, idx) => <li key={idx}>{w}</li>)}
                  </ul>
                </div>
              )}

              {/* Porondam Breakdown Table */}
              {selectedMatch.porondam ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 pb-2 flex-wrap" style={{ borderBottom: '1px solid var(--color-border-solid)' }}>
                    <Compass className="w-4 h-4 text-[var(--color-primary)]" />
                    <h4 className="text-sm font-bold text-[var(--color-primary)]">10-Porondam Astro Compatibility</h4>
                    <span className="ml-auto text-xs font-bold text-[var(--color-secondary-dark)]">
                      {selectedMatch.porondam.points_earned} / {selectedMatch.porondam.points_max} pts ({Math.round(selectedMatch.porondam.total_score)}%)
                    </span>
                  </div>

                  <div className="rounded-[var(--radius-md)] overflow-hidden text-xs" style={{ border: '1px solid var(--color-border-solid)' }}>
                    <div className="grid grid-cols-4 font-bold p-2.5" style={{ background: 'var(--color-background-alt)', color: 'var(--color-primary)', borderBottom: '1px solid var(--color-border-solid)' }}>
                      <div className="col-span-2">Porondam (Koota)</div>
                      <div className="text-center">Points</div>
                      <div>Meaning</div>
                    </div>
                    <div className="divide-y" style={{ borderColor: 'var(--color-border-solid)' }}>
                      {Object.entries(selectedMatch.porondam.breakdown).map(([name, detail]) => (
                        <div key={name} className="grid grid-cols-4 p-2.5 items-center">
                          <div className="col-span-2 font-bold" style={{ color: 'var(--color-text)' }}>{name} Porondam</div>
                          <div className="text-center">
                            <span
                              className="px-2 py-0.5 rounded font-black"
                              style={{
                                background: detail.score === detail.max ? 'var(--color-success-bg)' : detail.score > 0 ? 'var(--color-warning-bg)' : 'var(--color-danger-bg)',
                                color: detail.score === detail.max ? 'var(--color-success)' : detail.score > 0 ? 'var(--color-secondary-dark)' : 'var(--color-danger)',
                              }}
                            >
                              {detail.score} / {detail.max}
                            </span>
                          </div>
                          <div className="text-[10px] leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>{detail.description}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="luxury-card p-4 text-center text-xs" style={{ background: 'var(--color-background-alt)', color: 'var(--color-text-muted)' }}>
                  Astrological horoscope matching is not active. Enable it on the Horoscope tab — both seekers need their birth star details completed.
                </div>
              )}

              {/* Soft Preferences Brief */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 pb-2" style={{ borderBottom: '1px solid var(--color-border-solid)' }}>
                  <Award className="w-4 h-4 text-[var(--color-primary)]" />
                  <h4 className="text-sm font-bold text-[var(--color-primary)]">Soft Constraints Matched</h4>
                </div>
                <div className="luxury-card p-4 space-y-2 text-xs" style={{ background: 'var(--color-background-alt)' }}>
                  <p className="text-[11px] leading-relaxed text-[var(--color-text-muted)]">
                    This seeker matches your preferences on the following parameters:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 font-semibold" style={{ color: 'var(--color-text)' }}>
                    <div className="flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 shrink-0 fill-current" style={{ color: 'var(--color-secondary)' }} />
                      <span>Religion: {selectedMatch.religion}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 shrink-0 fill-current" style={{ color: 'var(--color-secondary)' }} />
                      <span>Location: {selectedMatch.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 shrink-0 fill-current" style={{ color: 'var(--color-secondary)' }} />
                      <span>Caste: {selectedMatch.caste}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 shrink-0 fill-current" style={{ color: 'var(--color-secondary)' }} />
                      <span>Education: {selectedMatch.education.split(' ')[0]}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 flex justify-end" style={{ background: 'var(--color-background-alt)', borderTop: '1px solid var(--color-border-solid)' }}>
              <button type="button" onClick={() => setSelectedMatch(null)} className="btn-primary">
                Close Breakdown
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}