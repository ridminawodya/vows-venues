"use client";
import { useEffect, useState } from "react";
import { Smile, GraduationCap, TrendingUp, Users } from "lucide-react";
import api from "@/lib/api";
import PreferenceSlider from "../PreferenceSlider";

// Section 1: fields with a concrete value — these CAN be hard-filtered,
// so they get the full Must Match / Preferred / Don't Care toggle.
const FIELD_DEFS = [
  { name: "religion", label: "Religion", type: "select", options: ["Buddhism", "Hindu", "Christian", "Islam", "Any"] },
  { name: "caste", label: "Caste", type: "select", options: ["Govigama", "Karawa", "Any"] },
  { name: "age_range", label: "Age Range", type: "range" },
  { name: "height_range", label: "Height (cm)", type: "range" },
  { name: "education_min", label: "Minimum Education", type: "select", options: ["O/L", "A/L", "Diploma", "Bachelor's", "Master's", "PhD"] },
  { name: "profession_category", label: "Profession", type: "select", options: ["Engineering", "Medical", "Business", "Education", "Any"] },
  { name: "district", label: "District", type: "select", options: ["Colombo", "Kandy", "Galle", "Negombo", "Any"] },
];

const EDUCATION_CODES: Record<string, number> = {
  "O/L": 1, "A/L": 2, "Diploma": 3, "Bachelor's": 4, "Master's": 5, "PhD": 6,
};

// Section 2: derived similarity scores — no single value to filter on,
// so these are weight-only. "Must Match" wouldn't mean anything here.
const COMPATIBILITY_ATTRS = [
  { key: "personality_compatibility", label: "Personality Compatibility", icon: <Smile size={16} /> },
  { key: "education_preference", label: "Education Compatibility", icon: <GraduationCap size={16} /> },
  { key: "career_preference", label: "Career Compatibility", icon: <TrendingUp size={16} /> },
  { key: "lifestyle", label: "Lifestyle Compatibility", icon: <Users size={16} /> },
];

const TYPE_OPTIONS = [
  { value: "must", label: "Must Match", className: "bg-rose-100 text-rose-700" },
  { value: "preferred", label: "Preferred", className: "bg-amber-100 text-amber-700" },
  { value: "none", label: "Don't Care", className: "bg-stone-100 text-stone-500" },
];

const STEP = 25;
const snap = (v: number) => Math.round(v / STEP) * STEP;

export default function PreferencesPage() {
  const [constraints, setConstraints] = useState<Record<string, any>>({});
  const [compat, setCompat] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [poolEstimate, setPoolEstimate] = useState<{ estimated_matches: number; total_candidates: number } | null>(null);
  const [estimating, setEstimating] = useState(false);

  useEffect(() => {
    api.get("/matchmaking/constraints/").then((res) => {
      const list: any[] = res.data;
      const byField: Record<string, any> = {};
      list.forEach((c) => (byField[c.field_name] = c));
      setConstraints(byField);
    });
    api.get("/matchmaking/preferences/").then((res) => {
      const list: any[] = res.data;
      const byAttr: Record<string, any> = {};
      list.forEach((p) => (byAttr[p.attribute] = p));
      setCompat(byAttr);
    });
  }, []);

  // Live pool-size estimate — only the Section 1 "Specific Requirements"
  // affect the hard filter, so only those feed the estimator.
  useEffect(() => {
    const timer = setTimeout(async () => {
      const draft = Object.values(constraints).filter((c: any) => c?.value);
      if (draft.length === 0) return;
      setEstimating(true);
      try {
        const res = await api.post("/matchmaking/estimate-pool-size/", draft);
        setPoolEstimate(res.data);
      } finally {
        setEstimating(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [constraints]);

  function setValue(field: string, value: any) {
    setConstraints((prev) => ({
      ...prev,
      [field]: { ...prev[field], field_name: field, value, constraint_type: prev[field]?.constraint_type ?? "none" },
    }));
  }
  function setType(field: string, constraint_type: string) {
    setConstraints((prev) => ({ ...prev, [field]: { ...prev[field], constraint_type } }));
  }
  function setFieldWeight(field: string, weight: number) {
    setConstraints((prev) => ({ ...prev, [field]: { ...prev[field], weight } }));
  }

  async function setCompatWeight(attr: string, value: number) {
    const weight = snap(value) / 100;
    // Optimistic update FIRST — the slider should move immediately,
    // not wait on the network round-trip before reflecting the drag.
    setCompat((prev) => ({ ...prev, [attr]: { ...prev[attr], attribute: attr, weight } }));

    const existing = compat[attr];
    const payload = { attribute: attr, weight };
    try {
      const saved = existing?.id
        ? (await api.patch(`/matchmaking/preferences/${existing.id}/`, payload)).data
        : (await api.post("/matchmaking/preferences/", payload)).data;
      setCompat((prev) => ({ ...prev, [attr]: saved }));
    } catch (err) {
      console.error(`Failed to save preference '${attr}':`, err);
      // Keep the optimistic value on screen rather than reverting to 50% —
      // a failed save shouldn't visually undo the user's action. They'll
      // just need to hit "Save Preferences" again, or we retry on next change.
    }
  }

  async function saveAll() {
    setSaving(true);
    for (const field of Object.keys(constraints)) {
      const c = constraints[field];
      if (!c.value) continue;
      const payload = {
        field_name: field,
        operator: "in",
        value: c.value,
        constraint_type: c.constraint_type || "none",
        weight: c.weight ?? 0.5,
      };
      if (c.id) await api.patch(`/matchmaking/constraints/${c.id}/`, payload);
      else await api.post("/matchmaking/constraints/", payload);
    }
    setSaving(false);
  }

  const mustCount = Object.values(constraints).filter((c: any) => c?.constraint_type === "must").length;

  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-2xl mb-1">Preferences</h1>
      <p className="text-stone-500 mb-6">
        Tell us what matters — specific requirements you want filtered, and how much each compatibility factor should count.
      </p>

      {/* ---------- Section 1: Specific Requirements ---------- */}
      <h2 className="text-sm font-medium text-stone-500 uppercase tracking-wide mb-3">Specific Requirements</h2>

      {poolEstimate && (
        <div
          className={`text-sm rounded-lg px-3 py-2 mb-4 border ${
            poolEstimate.estimated_matches < 5
              ? "bg-rose-50 border-rose-200 text-rose-700"
              : "bg-emerald-50 border-emerald-200 text-emerald-700"
          }`}
        >
          {estimating ? "Estimating…" : (
            <>
              Based on your "Must Match" choices, approximately{" "}
              <strong>{poolEstimate.estimated_matches}</strong> of {poolEstimate.total_candidates} candidates qualify.
              {poolEstimate.estimated_matches < 5 && " That's quite narrow — consider moving a field to 'Preferred'."}
            </>
          )}
        </div>
      )}

      {mustCount > 3 && (
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-4">
          You've marked {mustCount} fields as "Must Match." More than 2–3 dealbreakers tends to shrink your match pool fast.
        </p>
      )}

      <div className="grid sm:grid-cols-2 gap-4 mb-10">
        {FIELD_DEFS.map((field) => {
          const c = constraints[field.name];
          const type = c?.constraint_type || "none";
          return (
            <div key={field.name} className="rounded-xl border border-stone-200 bg-white p-4">
              <span className="text-sm font-medium text-stone-700 block mb-2">{field.label}</span>

              <div className="flex gap-1 mb-3">
                {TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setType(field.name, opt.value)}
                    className={`text-xs px-2 py-1 rounded-full font-medium flex-1 ${
                      type === opt.value ? opt.className : "bg-stone-50 text-stone-400"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {field.type === "select" ? (
                <select
                  className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm mb-2"
                  value={c?.value?.in?.[0] || ""}
                  onChange={(e) => setValue(field.name, { in: [e.target.value] })}
                  disabled={type === "none"}
                >
                  <option value="">Select {field.label}</option>
                  {field.options!.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              ) : (
                <div className="flex gap-2 mb-2">
                  <input
                    type="number"
                    placeholder="Min"
                    disabled={type === "none"}
                    className="w-1/2 border border-stone-300 rounded-lg px-3 py-2 text-sm"
                    value={c?.value?.min ?? ""}
                    onChange={(e) => setValue(field.name, { ...c?.value, min: Number(e.target.value) })}
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    disabled={type === "none"}
                    className="w-1/2 border border-stone-300 rounded-lg px-3 py-2 text-sm"
                    value={c?.value?.max ?? ""}
                    onChange={(e) => setValue(field.name, { ...c?.value, max: Number(e.target.value) })}
                  />
                </div>
              )}

              {type === "preferred" && (
                <div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={STEP}
                    value={snap((c?.weight ?? 0.5) * 100)}
                    onChange={(e) => setFieldWeight(field.name, Number(e.target.value) / 100)}
                    className="w-full accent-amber-600"
                  />
                  <p className="text-xs text-stone-400 text-right">Weight: {snap((c?.weight ?? 0.5) * 100)}%</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ---------- Section 2: Compatibility Factors ---------- */}
      <h2 className="text-sm font-medium text-stone-500 uppercase tracking-wide mb-3">Compatibility Factors</h2>
      <p className="text-xs text-stone-400 mb-4">
        These are similarity scores, not yes/no filters — so they're weighted only, never a dealbreaker.
      </p>

      <div className="space-y-4 mb-6">
        {COMPATIBILITY_ATTRS.map((a) => (
          <PreferenceSlider
            key={a.key}
            icon={a.icon}
            label={a.label}
            value={Math.round((compat[a.key]?.weight ?? 0.5) * 100)}
            onChange={(v) => setCompatWeight(a.key, v)}
          />
        ))}
      </div>

      <button
        onClick={saveAll}
        disabled={saving}
        className="bg-gradient-to-r from-brand-700 to-brand-500 text-white px-5 py-2 rounded-lg font-medium disabled:opacity-50"
      >
        {saving ? "Saving…" : "Save Preferences"}
      </button>
    </div>
  );
}