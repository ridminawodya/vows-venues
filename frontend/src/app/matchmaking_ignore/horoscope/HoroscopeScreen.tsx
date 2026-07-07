"use client";
import React, { useState } from "react";
import {
  Sparkles, Upload, CheckCircle2, Save, FileText,
  ToggleLeft, ToggleRight, Star, X,
} from "lucide-react";

const NAKSHATRAS = [
  "Aswini","Bharani","Krittika","Rohini","Mrigashira","Ardra",
  "Punarvasu","Pushya","Ashlesha","Magha","Poorva Phalguni","Uttara Phalguni",
  "Hasta","Chitra","Swati","Vishakha","Anuradha","Jyeshta",
  "Moola","Poorvashadha","Uttarashadha","Shravana","Dhanishta","Shatabhisha",
  "Poorva Bhadrapada","Uttara Bhadrapada","Revati",
];
const RASIS = [
  "Mesha","Vrishabha","Mithuna","Kataka","Simha","Kanya",
  "Tula","Vrischika","Dhanu","Makara","Kumbha","Meena",
];

interface HoroscopeScreenProps {
  initialData: any;
  onSave: (horo: any) => Promise<boolean>;
}

type UploadState = "idle" | "uploading" | "done";

export default function HoroscopeScreen({ initialData, onSave }: HoroscopeScreenProps) {
  const [nakshatra, setNakshatra] = useState(initialData?.nakshatra || "");
  const [rasi,      setRasi]      = useState(initialData?.rasi      || "");
  const [lagnam,    setLagnam]    = useState(initialData?.lagnam    || "");
  const [kuja,      setKuja]      = useState(initialData?.kuja_dosha || "No");
  const [enabled,   setEnabled]   = useState(initialData?.is_enabled ?? true);
  const [upload,    setUpload]    = useState<UploadState>("idle");
  const [uploadName, setUploadName] = useState("");
  const [dragOver,  setDragOver]  = useState(false);
  const [saving,    setSaving]    = useState(false);
  const [saved,     setSaved]     = useState(false);

  const handleFakeUpload = () => {
    setUpload("uploading");
    setTimeout(() => {
      setUpload("done");
      setUploadName("kundali_chart_vows_venues.pdf");
    }, 1800);
  };

  const handleSave = async () => {
    setSaving(true);
    const ok = await onSave({ nakshatra, rasi, lagnam, kuja_dosha: kuja, is_enabled: enabled });
    setSaving(false);
    if (ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  const chartReady = nakshatra && rasi;

  return (
    <div className="space-y-6 fade-in-up">

      {/* ── Dark Hero Card ── */}
      <div className="glass-card-dark relative overflow-hidden rounded-[var(--radius-xl)]">
        <div className="absolute inset-0 ornament opacity-[0.06] pointer-events-none" aria-hidden="true" />

        {/* Decorative stars */}
        {["10%,15%", "82%,22%", "55%,60%", "30%,75%", "75%,80%"].map((pos, i) => (
          <span
            key={i}
            className="absolute text-[var(--brand-gold)] opacity-20 pointer-events-none select-none"
            style={{ top: pos.split(",")[1], left: pos.split(",")[0], fontSize: `${10 + i * 2}px` }}
            aria-hidden="true"
          >
            ✦
          </span>
        ))}

        <div className="relative p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            {/* Icon */}
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0"
              style={{ background: "rgba(212,175,55,0.18)", border: "1px solid rgba(212,175,55,0.30)" }}
            >
              <Sparkles className="w-7 h-7" style={{ color: "var(--brand-gold-light)" }} aria-hidden="true" />
            </div>

            <div className="flex-1 text-center sm:text-left">
              <h2 className="font-serif text-2xl font-bold text-white">Porondam Horoscope</h2>
              <p className="font-sans text-sm mt-1" style={{ color: "rgba(255,255,255,0.60)" }}>
                Traditional Sri Lankan astrological compatibility matching
              </p>
            </div>

            {/* Enable / disable toggle */}
            <button
              onClick={() => setEnabled((e: boolean) => !e)}
              className="flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all flex-shrink-0"
              style={{ background: "rgba(255,255,255,0.10)", border: "1px solid rgba(255,255,255,0.18)" }}
              aria-pressed={enabled}
              aria-label={enabled ? "Disable Porondam matching" : "Enable Porondam matching"}
            >
              {enabled
                ? <ToggleRight className="w-7 h-7 flex-shrink-0" style={{ color: "var(--brand-gold-light)" }} />
                : <ToggleLeft  className="w-7 h-7 flex-shrink-0" style={{ color: "rgba(255,255,255,0.40)" }} />
              }
              <div className="text-left">
                <p className="text-xs font-bold text-white">
                  {enabled ? "Porondam Active" : "Horoscope Skipped"}
                </p>
                <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.50)" }}>
                  {enabled ? "40% weight in scoring" : "Constraint scoring only"}
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* ── Chart Upload ── */}
      <div className="luxury-card p-6 space-y-4">
        <h3 className="font-serif font-bold text-base text-[var(--color-primary)] flex items-center gap-2">
          <FileText className="w-5 h-5 flex-shrink-0" style={{ color: "var(--color-secondary-dark)" }} aria-hidden="true" />
          Upload Horoscope Chart
        </h3>

        {upload === "uploading" && (
          <div
            className="border-2 rounded-2xl p-10 flex flex-col items-center gap-4"
            style={{ borderColor: "var(--color-border-gold)", background: "rgba(212,175,55,0.05)" }}
            role="status"
            aria-label="Uploading horoscope chart"
          >
            <div className="w-12 h-12 spinner" />
            <p className="font-sans text-sm font-semibold" style={{ color: "var(--color-secondary-dark)" }}>
              Processing horoscope scan…
            </p>
          </div>
        )}

        {upload === "done" && (
          <div
            className="border-2 rounded-2xl p-5 flex items-center justify-between gap-4"
            style={{ borderColor: "rgba(27,126,74,0.30)", background: "rgba(27,126,74,0.05)" }}
            role="status"
            aria-label="Horoscope chart uploaded successfully"
          >
            <div className="flex items-center gap-4">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: "var(--color-success-bg)" }}
              >
                <CheckCircle2 className="w-6 h-6" style={{ color: "var(--color-success)" }} aria-hidden="true" />
              </div>
              <div>
                <p className="font-sans font-bold text-sm" style={{ color: "var(--color-success)" }}>
                  Uploaded successfully
                </p>
                <p className="font-sans text-xs text-[var(--color-text-muted)] mt-0.5">{uploadName} · 2.4 MB</p>
              </div>
            </div>
            <button
              onClick={() => { setUpload("idle"); setUploadName(""); }}
              className="flex items-center gap-1 text-xs font-bold"
              style={{ color: "var(--color-danger)" }}
              aria-label="Remove uploaded chart"
            >
              <X className="w-3.5 h-3.5" /> Remove
            </button>
          </div>
        )}

        {upload === "idle" && (
          <>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFakeUpload(); }}
              onClick={handleFakeUpload}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") handleFakeUpload(); }}
              aria-label="Upload horoscope chart — click or drag and drop"
              className="border-2 border-dashed rounded-2xl p-10 flex flex-col items-center gap-3 cursor-pointer transition-all"
              style={{
                borderColor: dragOver ? "var(--color-primary)" : "var(--color-border-gold)",
                background: dragOver ? "rgba(128,0,32,0.05)" : "rgba(212,175,55,0.03)",
              }}
            >
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center"
                style={{ background: "rgba(128,0,32,0.08)" }}
              >
                <Upload className="w-8 h-8" style={{ color: "var(--color-primary)", opacity: 0.8 }} aria-hidden="true" />
              </div>
              <div className="text-center">
                <p className="font-sans font-bold text-sm text-[var(--color-primary)]">
                  Upload Horoscope PDF or Image
                </p>
                <p className="font-sans text-xs text-[var(--color-text-muted)] mt-1">
                  Drag &amp; drop here or click to browse · Max 5 MB
                </p>
              </div>
              <div className="flex gap-2">
                {["PDF", "JPG", "PNG"].map((t) => (
                  <span key={t} className="badge badge-neutral">{t}</span>
                ))}
              </div>
            </div>

            <button
              onClick={() => setEnabled(false)}
              className="w-full py-3 rounded-xl font-sans text-sm font-semibold transition-all"
              style={{
                border: "1.5px solid var(--color-border-solid)",
                color: "var(--color-text-muted)",
                background: "transparent",
              }}
            >
              Skip — use constraint scoring only
            </button>
          </>
        )}
      </div>

      {/* ── Birth Details + Kundli Preview ── */}
      <div
        className={`grid gap-5 transition-all ${!enabled ? "opacity-40 pointer-events-none select-none" : ""}`}
        style={{ gridTemplateColumns: "1fr 200px" }}
        aria-hidden={!enabled}
      >
        {/* Form */}
        <div className="luxury-card p-6 space-y-5">
          <h3 className="font-serif font-bold text-base text-[var(--color-primary)]">
            Astrological Birth Parameters
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="field-label" htmlFor="nakshatra">Birth Star (Nakshatra)</label>
              <select
                id="nakshatra"
                value={nakshatra}
                onChange={(e) => setNakshatra(e.target.value)}
                className="premium-select"
                required
              >
                <option value="">Select Nakshatra</option>
                {NAKSHATRAS.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="rasi">Moon Sign (Rasi)</label>
              <select
                id="rasi"
                value={rasi}
                onChange={(e) => setRasi(e.target.value)}
                className="premium-select"
                required
              >
                <option value="">Select Rasi</option>
                {RASIS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="lagnam">Ascendant (Lagnam)</label>
              <select
                id="lagnam"
                value={lagnam}
                onChange={(e) => setLagnam(e.target.value)}
                className="premium-select"
                required
              >
                <option value="">Select Lagnam</option>
                {RASIS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="kuja">Kuja Dosha (Mars)</label>
              <select
                id="kuja"
                value={kuja}
                onChange={(e) => setKuja(e.target.value)}
                className="premium-select"
              >
                <option value="No">No Dosha</option>
                <option value="Yes">Yes — Sevvai Dosham</option>
                <option value="Maybe">Mild / Neutralized</option>
              </select>
            </div>
          </div>
        </div>

        {/* Live Kundli preview */}
        <div
          className="luxury-card p-5 flex flex-col items-center justify-center gap-4"
          style={{ background: "var(--color-background-alt)" }}
          aria-label="Vedic Kundli preview"
        >
          <span className="field-label text-center" style={{ marginBottom: 0 }}>
            Vedic Kundli
          </span>

          {chartReady ? (
            <div
              className="relative w-40 h-40 rounded-xl overflow-hidden fade-in"
              style={{
                border: "2px solid var(--color-primary)",
                background: "var(--color-surface)",
                boxShadow: "var(--shadow-sm)",
              }}
              aria-label={`Kundli for ${rasi} rasi, ${nakshatra} nakshatra`}
            >
              <svg
                className="absolute inset-0 w-full h-full"
                viewBox="0 0 100 100"
                fill="none"
                aria-hidden="true"
              >
                <line x1="0" y1="0" x2="100" y2="100" stroke="var(--brand-gold)" strokeWidth="0.5" opacity="0.4" />
                <line x1="100" y1="0" x2="0" y2="100" stroke="var(--brand-gold)" strokeWidth="0.5" opacity="0.4" />
                <polygon
                  points="50,5 95,50 50,95 5,50"
                  stroke="var(--brand-burgundy)"
                  strokeWidth="0.8"
                  opacity="0.5"
                />
                <polygon
                  points="50,22 78,50 50,78 22,50"
                  stroke="var(--brand-gold)"
                  strokeWidth="0.5"
                  opacity="0.4"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2">
                <span className="font-serif font-bold text-sm text-[var(--color-primary)]">
                  {rasi.substring(0, 4)}
                </span>
                <span
                  className="font-sans text-[9px] font-bold mt-0.5"
                  style={{ color: "var(--color-secondary-dark)" }}
                >
                  {nakshatra.substring(0, 8)}
                </span>
                {lagnam && (
                  <span className="font-sans text-[9px] text-[var(--color-text-muted)] mt-1">
                    Lagna: {lagnam.substring(0, 4)}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div
              className="w-40 h-40 border-2 border-dashed rounded-xl flex items-center justify-center p-3 text-center text-xs"
              style={{
                borderColor: "var(--color-border-solid)",
                color: "var(--color-text-muted)",
              }}
              aria-live="polite"
            >
              Select Nakshatra &amp; Rasi to see your chart preview.
            </div>
          )}

          <span className={`badge ${enabled ? "badge-gold pulse-gold" : "badge-neutral"}`}>
            {enabled ? "Matching Enabled" : "Matching Disabled"}
          </span>
        </div>
      </div>

      {/* ── Save ── */}
      <button
        onClick={handleSave}
        disabled={saving}
        className="btn-primary w-full py-4 text-base"
        aria-live="polite"
      >
        {saved ? (
          <><CheckCircle2 className="w-5 h-5" aria-hidden="true" /> Horoscope Saved!</>
        ) : saving ? (
          "Saving…"
        ) : (
          <><Save className="w-4 h-4" aria-hidden="true" /> Save Horoscope Details</>
        )}
      </button>
    </div>
  );
}
