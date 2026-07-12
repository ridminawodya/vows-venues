"use client";
import React, { useEffect } from "react";
import { AlertCircle, Sparkles, ArrowRight, X } from "lucide-react";

interface MissingInfoPromptProps {
  warnings: string[];
  onComplete: () => void;
  onSkip: () => void;
}

export default function MissingInfoPrompt({ warnings, onComplete, onSkip }: MissingInfoPromptProps) {
  // Close on Escape key — must be before any early returns (Rules of Hooks)
  useEffect(() => {
    if (!warnings || warnings.length === 0) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onSkip(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onSkip, warnings]);

  if (!warnings || warnings.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.60)", backdropFilter: "blur(6px)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="missing-prompt-title"
    >
      <div
        className="max-w-md w-full overflow-hidden rounded-3xl shadow-2xl scale-in"
        style={{
          background: "var(--color-surface)",
          border: "1.5px solid var(--color-border-solid)",
        }}
      >
        {/* Gold gradient header */}
        <div
          className="relative overflow-hidden p-6 text-white"
          style={{ background: "linear-gradient(135deg, var(--brand-gold-deep), var(--brand-gold))" }}
        >
          <div className="absolute inset-0 ornament opacity-[0.08] pointer-events-none" aria-hidden="true" />
          <div className="relative flex items-start gap-4">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
              style={{ background: "rgba(255,255,255,0.20)" }}
              aria-hidden="true"
            >
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h3
                id="missing-prompt-title"
                className="font-serif text-xl font-bold leading-tight"
              >
                Improve Your Matches
              </h3>
              <p className="font-sans text-sm mt-1" style={{ color: "rgba(255,255,255,0.72)" }}>
                Complete missing information to boost your AI match accuracy.
              </p>
            </div>
            <button
              onClick={onSkip}
              className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-all"
              style={{ background: "rgba(255,255,255,0.18)" }}
              aria-label="Dismiss this prompt"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Warning list */}
        <div className="p-6 space-y-3">
          <p
            className="font-sans text-xs font-semibold uppercase tracking-wider mb-4"
            style={{ color: "var(--color-text-muted)" }}
          >
            {warnings.length} item{warnings.length !== 1 ? "s" : ""} need your attention
          </p>

          <ul className="space-y-2.5" aria-label="Missing information items">
            {warnings.map((w, i) => (
              <li
                key={i}
                className="flex items-start gap-3 p-3.5 rounded-xl"
                style={{
                  background: "rgba(128,0,32,0.04)",
                  border: "1px solid rgba(128,0,32,0.10)",
                }}
              >
                <AlertCircle
                  className="w-4 h-4 flex-shrink-0 mt-0.5"
                  style={{ color: "var(--color-primary)" }}
                  aria-hidden="true"
                />
                <p className="font-sans text-sm text-[var(--color-text)] leading-relaxed">{w}</p>
              </li>
            ))}
          </ul>
        </div>

        {/* CTA buttons */}
        <div
          className="px-6 pb-6 flex flex-col gap-3"
          style={{ paddingTop: 0 }}
        >
          <button
            onClick={onComplete}
            className="btn-primary w-full py-4 text-base"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            Complete My Profile Now
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            onClick={onSkip}
            className="btn-secondary w-full py-3 text-sm"
          >
            Skip for Now — View Partial Matches
          </button>
        </div>
      </div>
    </div>
  );
}