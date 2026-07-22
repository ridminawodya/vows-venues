"use client";

import { useEffect, useState } from "react";
import { Loader2, Moon, Sun } from "lucide-react";

import { getAccountPreference, updateAccountPreference, AccountPreference } from "../lib/settingsApi";
import { useTheme } from "../../ThemeContext";

const LANGUAGES: { value: AccountPreference["language"]; label: string }[] = [
  { value: "en", label: "English" },
  { value: "si", label: "සිංහල (Sinhala)" },
  { value: "ta", label: "தமிழ் (Tamil)" },
];

export default function AppPreferencesPanel() {
  const { theme, setTheme, ready } = useTheme();
  const [language, setLanguage] = useState<AccountPreference["language"]>("en");
  const [loadingLanguage, setLoadingLanguage] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !localStorage.getItem("access_token")) {
      setLoadingLanguage(false);
      return;
    }
    (async () => {
      try {
        const data = await getAccountPreference();
        setLanguage(data.language);
      } catch (err) {
        console.error("Failed to load language preference", err);
      } finally {
        setLoadingLanguage(false);
      }
    })();
  }, []);

  const save = async (next: { language?: AccountPreference["language"]; theme?: AccountPreference["theme"] }) => {
    // Flip the whole dashboard's visual scope immediately — this is what
    // makes "pick Dark, see dark" feel instant instead of waiting on a
    // round trip.
    if (next.theme) setTheme(next.theme);
    if (next.language) setLanguage(next.language);

    setSaving(true);
    setSaved(false);
    try {
      const data = await updateAccountPreference({ language, theme, ...next });
      setTheme(data.theme);
      setLanguage(data.language);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error("Failed to save app preferences", err);
    } finally {
      setSaving(false);
    }
  };

  if (!ready || loadingLanguage) {
    return <p className="p-6 text-base" style={{ color: "var(--text-muted)" }}>Loading...</p>;
  }

  return (
    <div className="p-6 space-y-7">
      <div>
        <label className="block mb-2 text-sm font-bold" style={{ color: "var(--text-muted)" }}>Language</label>
        <select
          value={language}
          onChange={(e) => save({ language: e.target.value as AccountPreference["language"] })}
          className="w-full sm:w-72 px-4 py-3 rounded-xl text-base border border-white/10 outline-none"
          style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
        >
          {LANGUAGES.map((l) => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>
        <p className="mt-2 text-sm" style={{ color: "var(--text-faint)" }}>
          Saved to your account. Full interface translation is coming soon — the app currently reads in English regardless of this setting.
        </p>
      </div>

      <div>
        <label className="block mb-2 text-sm font-bold" style={{ color: "var(--text-muted)" }}>Theme</label>
        <div className="flex gap-3">
          <button
            onClick={() => save({ theme: "light" })}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold border transition-colors"
            style={
              theme === "light"
                ? { background: "var(--purple)", color: "white", borderColor: "var(--purple)" }
                : { color: "var(--text-muted)", borderColor: "rgba(255,255,255,0.1)" }
            }
          >
            <Sun className="w-4 h-4" /> Light
          </button>
          <button
            onClick={() => save({ theme: "dark" })}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold border transition-colors"
            style={
              theme === "dark"
                ? { background: "var(--purple)", color: "white", borderColor: "var(--purple)" }
                : { color: "var(--text-muted)", borderColor: "rgba(255,255,255,0.1)" }
            }
          >
            <Moon className="w-4 h-4" /> Dark
          </button>
        </div>
        <p className="mt-2 text-sm" style={{ color: "var(--text-faint)" }}>
          Applies instantly across the whole dashboard — sidebar, header, and every page.
        </p>
      </div>

      {saving && (
        <p className="inline-flex items-center gap-2 text-sm font-bold" style={{ color: "var(--text-muted)" }}>
          <Loader2 className="w-4 h-4 animate-spin" /> Saving...
        </p>
      )}
      {saved && !saving && (
        <p className="text-sm font-bold" style={{ color: "var(--gold)" }}>Saved!</p>
      )}
    </div>
  );
}
