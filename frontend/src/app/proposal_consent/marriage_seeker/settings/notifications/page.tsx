"use client";

import { Bell } from "lucide-react";

import NotificationsPanel from "../NotificationsPanel";
import SettingsBackButton from "../SettingsBackButton";

export default function NotificationsSettingsPage() {
  return (
    <>
      <SettingsBackButton />
      <div className="rounded-3xl p-6 border border-white/10" style={{ background: "var(--bg-card)" }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
            <Bell className="w-5 h-5" style={{ color: "var(--gold)" }} />
          </div>
          <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>Notifications</h2>
        </div>
        <p className="text-base" style={{ color: "var(--text-muted)" }}>
          Manage email and in-app alerts.
        </p>
      </div>

      <div className="mt-6 rounded-2xl border border-white/10" style={{ background: "var(--bg-card)" }}>
        <NotificationsPanel />
      </div>
    </>
  );
}
