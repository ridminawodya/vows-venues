"use client";

import { Eye } from "lucide-react";

import ProfileVisibilityPanel from "../ProfileVisibilityPanel";
import SettingsBackButton from "../SettingsBackButton";

export default function ProfileVisibilitySettingsPage() {
  return (
    <>
      <SettingsBackButton />
      <div className="rounded-3xl p-6 border border-white/10" style={{ background: "var(--bg-card)" }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
            <Eye className="w-5 h-5" style={{ color: "var(--gold)" }} />
          </div>
          <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>Profile Visibility</h2>
        </div>
        <p className="text-base" style={{ color: "var(--text-muted)" }}>
          Control who can see your profile.
        </p>
      </div>

      <div className="mt-6 rounded-2xl border border-white/10" style={{ background: "var(--bg-card)" }}>
        <ProfileVisibilityPanel />
      </div>
    </>
  );
}
