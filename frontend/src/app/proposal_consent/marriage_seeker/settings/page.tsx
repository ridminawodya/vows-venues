"use client";

import React from "react";
import { Settings as SettingsIcon, Bell, Lock, Eye } from "lucide-react";

import DashboardShell from "../../DashboardShell";

const rows = [
  { icon: Bell, label: "Notifications", desc: "Manage email and in-app alerts." },
  { icon: Eye, label: "Profile Visibility", desc: "Control who can see your profile." },
  { icon: Lock, label: "Privacy & Security", desc: "Password, 2FA, and account access." },
];

export default function SettingsPage() {
  return (
    <DashboardShell>
      <div className="rounded-3xl p-6 border border-white/10" style={{ background: "var(--bg-card)" }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
            <SettingsIcon className="w-5 h-5" style={{ color: "var(--gold)" }} />
          </div>
          <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>Settings</h2>
        </div>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>Manage your account settings.</p>
      </div>

      <div className="rounded-2xl border border-white/10 divide-y divide-white/5" style={{ background: "var(--bg-card)" }}>
        {rows.map(({ icon: Icon, label, desc }) => (
          <div key={label} className="flex items-center gap-4 p-5">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--bg-input)" }}>
              <Icon className="w-4 h-4" style={{ color: "var(--gold)" }} />
            </div>
            <div>
              <p className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>{label}</p>
              <p className="text-xs" style={{ color: "var(--text-faint)" }}>{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
