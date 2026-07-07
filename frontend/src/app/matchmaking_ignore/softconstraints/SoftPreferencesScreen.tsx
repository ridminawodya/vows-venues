"use client";
import React, { useState } from "react";
import {
  Sliders, Brain, GraduationCap, Briefcase,
  DollarSign, Leaf, Home, Save, CheckCircle2,
} from "lucide-react";

/* ──────────────────────────────────────────── config */
const PREFS = [
  { key: "personality", label: "Personality Match",    Icon: Brain,          desc: "Values, interests & temperament" },
  { key: "education",   label: "Education Preference", Icon: GraduationCap,  desc: "Academic qualification alignment" },
  { key: "career",      label: "Career Preference",    Icon: Briefcase,       desc: "Professional ambition & goals" },
  { key: "income",      label: "Income Preference",    Icon: DollarSign,      desc: "Financial stability & earning" },
  { key: "lifestyle",   label: "Lifestyle Alignment",  Icon: Leaf,            desc: "Daily habits & social lifestyle" },
  { key: "family",      label: "Family Background",    Icon: Home,            desc: "Family values, structure & traditions" },
] as const;

type PrefKey = typeof PREFS[number]["key"];

const DEFAULT_WEIGHTS: Record<PrefKey, number> = {
  personality: 70, education: 60, career: 55, income: 40, lifestyle: 65, family: 80,
};
const DEFAULT_TOGGLES: Record<PrefKey, boolean> = {
  personality: true, education: true, career: true, income: false, lifestyle: true, family: true,
};

/* ──────────────────────────────────────────── helpers */
function compatStyle(v: number) {
  if (v >= 75) return { color: "var(--color-success)",      bar: "#1B7E4A", label: "Excellent" };
  if (v >= 50) return { color: "var(--color-secondary-dark)", bar: "var(--brand-gold-deep)", label: "Good" };
  return           { color: "var(--color-danger)",          bar: "var(--color-danger)",      label: "Low Match" };
}

/* ──────────────────────────────────────────── props */
interface SoftPrefScreenProps {
  initialData: any;
  onSave: (hard: any, soft: any) => Promise<boolean>;
}

export default function SoftPreferencesScreen({ initialData, onSave }: SoftPrefScreenProps) {
  const [weights,  setWeights]  = useState<Record<PrefKey, number>>(DEFAULT_WEIGHTS);
  const [toggles,  setToggles]  = useState<Record<PrefKey, boolean>>(DEFAULT_TOGGLES);
  const [saved,    setSaved]    = useState(false);
  const [loading,  setLoading]  = useState(false);

  const activeCount = Object.values(toggles).filter(Boolean).length;
  const overallScore = activeCount === 0 ? 0 : Math.round(
    Object.entries(weights).reduce((sum, [k, v]) =>
      sum + (toggles[k as PrefKey] ? v : 0), 0
    ) / activeCount
  );
  const overall = compatStyle(overallScore);

  const handleSave = async () => {
    setLoading(true);
    const softData = {
      preferred_religions: [], religion_weight:   weights.personality > 60 ? 4 : 2,
      preferred_castes:    [], caste_weight:       weights.family      > 60 ? 4 : 2,
      preferred_locations: [], location_weight:    3,
      preferred_educations:[], education_weight:   weights.education   > 60 ? 4 : 2,
      preferred_professions:[], profession_weight: weights.career      > 60 ? 4 : 2,
      height_weight: 2,
    };
    const ok = await onSave({}, softData);
    setLoading(false);
    if (ok) { setSaved(true); setTimeout(() => setSaved(false), 3000); }
  };

  return (
    <div className="space-y-6 fade-in-up">

      {/* ── Header + Overall Score ── */}
      <div className="luxury-card p-6">
        <div className="flex items-center gap-4 mb-5">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
            style={{ background: "linear-gradient(135deg, var(--brand-gold-deep), var(--brand-gold))", boxShadow: "var(--shadow-gold-glow)" }}
          >
            <Sliders className="w-6 h-6 text-white" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-serif text-xl font-bold text-[var(--color-primary)]">Soft Preferences</h2>
            <p className="font-sans text-sm text-[var(--color-text-muted)] mt-0.5">
              Weighted preferences that shape your compatibility score
            </p>
          </div>
        </div>

        {/* Overall compatibility indicator */}
        <div
          className="flex items-center gap-5 rounded-xl p-4"
          style={{
            background: `color-mix(in srgb, ${overall.bar} 8%, transparent)`,
            border: "1px solid",
            borderColor: `color-mix(in srgb, ${overall.bar} 22%, transparent)`,
          }}
          role="status"
          aria-label={`Overall compatibility setting: ${overallScore}% — ${overall.label}`}
        >
          {/* Circular progress */}
          <div className="relative w-[72px] h-[72px] flex-shrink-0" aria-hidden="true">
            <svg viewBox="0 0 36 36" fill="none" className="w-full h-full" style={{ transform: "rotate(-90deg)" }}>
              <circle cx="18" cy="18" r="15.9" stroke="#E8E2DA" strokeWidth="3" />
              <circle
                cx="18" cy="18" r="15.9"
                stroke={overall.bar}
                strokeWidth="3"
                strokeDasharray={`${overallScore * 0.942} 100`}
                strokeLinecap="round"
                style={{ transition: "stroke-dasharray 0.6s var(--ease-standard)" }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-serif font-black text-sm" style={{ color: overall.bar }}>
                {overallScore}%
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: overall.bar }} aria-hidden="true" />
              <span className="font-sans font-bold text-sm" style={{ color: overall.color }}>
                {overall.label} Compatibility Setting
              </span>
            </div>
            <p className="font-sans text-xs text-[var(--color-text-muted)]">
              Based on your current preference weights
            </p>
          </div>
        </div>
      </div>

      {/* ── Preference Sliders ── */}
      <div className="space-y-4" role="group" aria-label="Preference sliders">
        {PREFS.map(({ key, label, Icon, desc }) => {
          const val    = weights[key];
          const active = toggles[key];
          const style  = compatStyle(val);

          return (
            <div
              key={key}
              className="luxury-card p-5 transition-all"
              style={{ opacity: active ? 1 : 0.52 }}
            >
              <div className="flex items-start justify-between gap-4">
                {/* Icon + label */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all"
                    style={{
                      background: active
                        ? "linear-gradient(135deg, rgba(128,0,32,0.08), rgba(212,175,55,0.10))"
                        : "var(--color-background-alt)",
                    }}
                    aria-hidden="true"
                  >
                    <Icon
                      className="w-5 h-5"
                      style={{ color: active ? "var(--color-primary)" : "var(--color-text-muted)" }}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-sans font-semibold text-sm text-[var(--color-text)] truncate">{label}</p>
                    <p className="font-sans text-xs text-[var(--color-text-muted)]">{desc}</p>
                  </div>
                </div>

                {/* Toggle */}
                <label
                  className="toggle-wrapper flex-shrink-0 mt-1"
                  aria-label={`${active ? "Disable" : "Enable"} ${label}`}
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => setToggles((prev) => ({ ...prev, [key]: !prev[key] }))}
                  />
                  <span className="toggle-track" />
                </label>
              </div>

              {/* Slider — only when active */}
              {active && (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={val}
                      onChange={(e) => setWeights((prev) => ({ ...prev, [key]: +e.target.value }))}
                      style={{ "--val": `${val}%` } as React.CSSProperties}
                      aria-label={`${label} importance: ${val}%`}
                      className="flex-1"
                    />
                    <span
                      className="text-xs font-bold px-3 py-1 rounded-[var(--radius-pill)] whitespace-nowrap"
                      style={{
                        background: `color-mix(in srgb, ${style.bar} 10%, transparent)`,
                        color: style.color,
                        border: `1px solid color-mix(in srgb, ${style.bar} 25%, transparent)`,
                        minWidth: "80px",
                        textAlign: "center",
                      }}
                    >
                      {val}% · {style.label}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${val}%`, background: style.bar }}
                    />
                  </div>

                  <div
                    className="flex justify-between text-[10px] font-sans font-medium"
                    style={{ color: "var(--color-text-light)" }}
                    aria-hidden="true"
                  >
                    <span>Low Match</span>
                    <span style={{ color: "var(--color-secondary-dark)" }}>Good</span>
                    <span style={{ color: "var(--color-success)" }}>Excellent</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div
        className="luxury-card p-4 flex flex-wrap gap-5 justify-center"
        aria-label="Score legend"
      >
        {[
          { bar: "var(--color-success)",       label: "Excellent Match (75–100%)" },
          { bar: "var(--brand-gold-deep)",      label: "Good Match (50–74%)" },
          { bar: "var(--color-danger)",         label: "Low Match (0–49%)" },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <div
              className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
              style={{ background: item.bar }}
              aria-hidden="true"
            />
            <span className="font-sans text-xs text-[var(--color-text-muted)]">{item.label}</span>
          </div>
        ))}
      </div>

      {/* Save */}
      <button
        onClick={handleSave}
        disabled={loading}
        className="btn-primary w-full py-4 text-base"
        aria-live="polite"
      >
        {saved ? (
          <><CheckCircle2 className="w-5 h-5" aria-hidden="true" /> Preferences Saved!</>
        ) : loading ? (
          "Saving…"
        ) : (
          <><Save className="w-4 h-4" aria-hidden="true" /> Save Soft Preferences</>
        )}
      </button>
    </div>
  );
}
