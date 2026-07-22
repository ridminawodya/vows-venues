"use client";

import { SlidersHorizontal } from "lucide-react";

import MatchPreferencesPanel from "../MatchPreferencesPanel";
import SettingsBackButton from "../SettingsBackButton";

export default function MatchPreferencesPage() {
  return (
    <>
      <SettingsBackButton />
      <div className="rounded-3xl p-6 border border-white/10" style={{ background: "var(--bg-card)" }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
            <SlidersHorizontal className="w-5 h-5" style={{ color: "var(--gold)" }} />
          </div>
          <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>Match Preferences</h2>
        </div>
        <p className="text-base" style={{ color: "var(--text-muted)" }}>
          Adjust your preferred age range, district, and religion.
        </p>
      </div>

      <div className="mt-6 rounded-2xl border border-white/10" style={{ background: "var(--bg-card)" }}>
        <MatchPreferencesPanel />
      </div>
    </>
  );
}
