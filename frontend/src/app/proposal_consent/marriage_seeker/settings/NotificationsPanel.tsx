"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { getAccountPreference, updateAccountPreference } from "../lib/settingsApi";

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-7 w-13 items-center rounded-full transition-colors flex-shrink-0"
      style={{ background: checked ? "var(--purple)" : "var(--bg-input)", width: "52px" }}
    >
      <span
        className="inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform"
        style={{ transform: checked ? "translateX(28px)" : "translateX(4px)" }}
      />
    </button>
  );
}

export default function NotificationsPanel() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await getAccountPreference();
        setEmailNotifications(data.email_notifications);
        setPushNotifications(data.push_notifications);
      } catch (err) {
        console.error("Failed to load notification preferences", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleToggle = async (field: "email_notifications" | "push_notifications", value: boolean) => {
    if (field === "email_notifications") setEmailNotifications(value);
    else setPushNotifications(value);

    setSaving(true);
    try {
      const data = await updateAccountPreference({ [field]: value });
      setEmailNotifications(data.email_notifications);
      setPushNotifications(data.push_notifications);
    } catch (err) {
      console.error("Failed to save notification preferences", err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="p-6 text-base" style={{ color: "var(--text-muted)" }}>Loading...</p>;
  }

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-white/10" style={{ background: "var(--bg-input)" }}>
        <div>
          <p className="font-bold text-base" style={{ color: "var(--text-primary)" }}>Email Alerts</p>
          <p className="text-sm" style={{ color: "var(--text-faint)" }}>Match requests, wedding service updates, and account notices by email.</p>
        </div>
        <Toggle checked={emailNotifications} onChange={(v) => handleToggle("email_notifications", v)} />
      </div>

      <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-white/10" style={{ background: "var(--bg-input)" }}>
        <div>
          <p className="font-bold text-base" style={{ color: "var(--text-primary)" }}>In-App Alerts</p>
          <p className="text-sm" style={{ color: "var(--text-faint)" }}>Show the notification bell badge for new activity.</p>
        </div>
        <Toggle checked={pushNotifications} onChange={(v) => handleToggle("push_notifications", v)} />
      </div>

      {saving && (
        <p className="inline-flex items-center gap-2 text-sm font-bold" style={{ color: "var(--text-muted)" }}>
          <Loader2 className="w-4 h-4 animate-spin" /> Saving...
        </p>
      )}
    </div>
  );
}
