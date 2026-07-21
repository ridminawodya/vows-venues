"use client";

import { useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";

import { changePassword } from "../lib/settingsApi";

export default function PrivacySecurityPanel() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const handleSubmit = async () => {
    setError("");
    setSaved(false);

    if (!currentPassword || !newPassword) {
      setError("Please fill in both your current and new password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation don't match.");
      return;
    }

    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      const data = err?.response?.data;
      const msg =
        data?.current_password?.[0] || data?.new_password?.join?.(" ") || data?.new_password?.[0] || "Couldn't change your password.";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center gap-3 mb-1">
        <ShieldCheck className="w-5 h-5 flex-shrink-0" style={{ color: "var(--gold)" }} />
        <p className="text-base font-bold" style={{ color: "var(--text-primary)" }}>Change Password</p>
      </div>

      <div className="space-y-3 max-w-md">
        <div>
          <label className="block mb-1.5 text-sm font-bold" style={{ color: "var(--text-muted)" }}>Current Password</label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-xl text-base border border-white/10 outline-none"
            style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
          />
        </div>
        <div>
          <label className="block mb-1.5 text-sm font-bold" style={{ color: "var(--text-muted)" }}>New Password</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-xl text-base border border-white/10 outline-none"
            style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
          />
        </div>
        <div>
          <label className="block mb-1.5 text-sm font-bold" style={{ color: "var(--text-muted)" }}>Confirm New Password</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-xl text-base border border-white/10 outline-none"
            style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
          />
        </div>
      </div>

      {error && <p className="text-sm font-bold" style={{ color: "var(--danger)" }}>{error}</p>}

      <button
        onClick={handleSubmit}
        disabled={saving}
        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold disabled:opacity-50"
        style={{ background: "var(--purple)", color: "white" }}
      >
        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
        {saved ? "Password Changed!" : "Change Password"}
      </button>

      <div className="pt-4 border-t border-white/10">
        <p className="text-sm" style={{ color: "var(--text-faint)" }}>
          Two-factor authentication (2FA) is coming soon.
        </p>
      </div>
    </div>
  );
}
