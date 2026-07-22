"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { getMatchFilterPreference, updateMatchFilterPreference } from "../lib/settingsApi";

const DISTRICTS = [
  "", "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya",
  "Galle", "Matara", "Hambantota", "Jaffna", "Kurunegala", "Puttalam",
  "Anuradhapura", "Polonnaruwa", "Badulla", "Monaragala", "Ratnapura", "Kegalle",
];

const RELIGIONS = ["", "Buddhist", "Hindu", "Christian", "Muslim", "Other"];

export default function MatchPreferencesPanel() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(45);
  const [district, setDistrict] = useState("");
  const [religion, setReligion] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const data = await getMatchFilterPreference();
        setMinAge(data.min_age);
        setMaxAge(data.max_age);
        setDistrict(data.preferred_district);
        setReligion(data.preferred_religion);
      } catch (err) {
        console.error("Failed to load match preferences", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      const data = await updateMatchFilterPreference({
        min_age: minAge,
        max_age: maxAge,
        preferred_district: district,
        preferred_religion: religion,
      });
      setMinAge(data.min_age);
      setMaxAge(data.max_age);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err?.response?.data?.non_field_errors?.[0] || "Couldn't save your preferences.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="p-6 text-base" style={{ color: "var(--text-muted)" }}>Loading...</p>;
  }

  return (
    <div className="p-6 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block mb-1 text-sm font-bold" style={{ color: "var(--text-muted)" }}>Minimum Age</label>
          <input
            type="number"
            min={18}
            max={80}
            value={minAge}
            onChange={(e) => setMinAge(Number(e.target.value))}
            className="w-full px-3 py-2.5 rounded-xl text-base border border-white/10 outline-none"
            style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
          />
        </div>
        <div>
          <label className="block mb-1 text-sm font-bold" style={{ color: "var(--text-muted)" }}>Maximum Age</label>
          <input
            type="number"
            min={18}
            max={80}
            value={maxAge}
            onChange={(e) => setMaxAge(Number(e.target.value))}
            className="w-full px-3 py-2.5 rounded-xl text-base border border-white/10 outline-none"
            style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
          />
        </div>
        <div>
          <label className="block mb-1 text-sm font-bold" style={{ color: "var(--text-muted)" }}>Preferred District</label>
          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl text-base border border-white/10 outline-none"
            style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
          >
            {DISTRICTS.map((d) => (
              <option key={d || "any"} value={d}>{d || "Any district"}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block mb-1 text-sm font-bold" style={{ color: "var(--text-muted)" }}>Preferred Religion</label>
          <select
            value={religion}
            onChange={(e) => setReligion(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl text-base border border-white/10 outline-none"
            style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
          >
            {RELIGIONS.map((r) => (
              <option key={r || "any"} value={r}>{r || "Any religion"}</option>
            ))}
          </select>
        </div>
      </div>
      {error && <p className="text-sm font-bold" style={{ color: "var(--danger)" }}>{error}</p>}
      <button
        onClick={handleSave}
        disabled={saving}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50"
        style={{ background: "var(--purple)", color: "white" }}
      >
        {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        {saved ? "Saved!" : "Save Preferences"}
      </button>
    </div>
  );
}
