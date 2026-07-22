"use client";

import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";

import { getAccountPreference, updateAccountPreference, AccountPreference } from "../lib/settingsApi";

const OPTIONS: { value: AccountPreference["profile_visibility"]; label: string; desc: string }[] = [
  { value: "public", label: "Public", desc: "Visible to everyone browsing matches." },
  { value: "matches_only", label: "Matches Only", desc: "Only people you've mutually matched with can view your profile." },
  { value: "hidden", label: "Hidden", desc: "Your profile won't appear in search or match results." },
];

export default function ProfileVisibilityPanel() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [visibility, setVisibility] = useState<AccountPreference["profile_visibility"]>("public");

  useEffect(() => {
    (async () => {
      try {
        const data = await getAccountPreference();
        setVisibility(data.profile_visibility);
      } catch (err) {
        console.error("Failed to load profile visibility", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSelect = async (value: AccountPreference["profile_visibility"]) => {
    setVisibility(value);
    setSaving(true);
    try {
      const data = await updateAccountPreference({ profile_visibility: value });
      setVisibility(data.profile_visibility);
    } catch (err) {
      console.error("Failed to save profile visibility", err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="p-6 text-base" style={{ color: "var(--text-muted)" }}>Loading...</p>;
  }

  return (
    <div className="p-6 space-y-3">
      {OPTIONS.map((opt) => {
        const isActive = visibility === opt.value;
        return (
          <button
            key={opt.value}
            onClick={() => handleSelect(opt.value)}
            className="w-full flex items-center gap-4 p-4 rounded-xl border text-left transition-colors"
            style={{
              background: isActive ? "var(--gold-soft)" : "var(--bg-input)",
              borderColor: isActive ? "var(--gold)" : "rgba(255,255,255,0.1)",
            }}
          >
            <div
              className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 border-2"
              style={{ borderColor: isActive ? "var(--gold)" : "var(--text-faint)", background: isActive ? "var(--gold)" : "transparent" }}
            >
              {isActive && <Check className="w-3.5 h-3.5 text-white" />}
            </div>
            <div>
              <p className="font-bold text-base" style={{ color: "var(--text-primary)" }}>{opt.label}</p>
              <p className="text-sm" style={{ color: "var(--text-faint)" }}>{opt.desc}</p>
            </div>
          </button>
        );
      })}

      {saving && (
        <p className="inline-flex items-center gap-2 text-sm font-bold" style={{ color: "var(--text-muted)" }}>
          <Loader2 className="w-4 h-4 animate-spin" /> Saving...
        </p>
      )}
    </div>
  );
}
