"use client";
import React, { useState } from "react";
import { Save, X, Loader2 } from "lucide-react";

interface SeekerProfile {
  id: string;
  seeker_code: string;
  gender: string;
  date_of_birth: string;
  age: number;
  height: number;
  education: string;
  profession: string;
  location: string;
  religion: string;
  caste: string;
  bio: string;
  is_active: boolean;
  hard_constraints?: any;
  soft_constraints?: any;
  horoscope_details?: any;
}

interface ProfileFormProps {
  profile: SeekerProfile | null;
  onCancel?: () => void;
  onSaved: (data: Partial<SeekerProfile>) => Promise<void> | void;
}

type FormState = {
  gender: string;
  date_of_birth: string;
  height: string;
  education: string;
  profession: string;
  location: string;
  religion: string;
  caste: string;
  bio: string;
};

const GENDER_OPTIONS = ["Male", "Female", "Other"];

function toFormState(profile: SeekerProfile | null): FormState {
  return {
    gender: profile?.gender ?? "",
    date_of_birth: profile?.date_of_birth ?? "",
    height: profile?.height ? String(profile.height) : "",
    education: profile?.education ?? "",
    profession: profile?.profession ?? "",
    location: profile?.location ?? "",
    religion: profile?.religion ?? "",
    caste: profile?.caste ?? "",
    bio: profile?.bio ?? "",
  };
}

export default function ProfileForm({ profile, onCancel, onSaved }: ProfileFormProps) {
  const [form, setForm] = useState<FormState>(toFormState(profile));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (field: keyof FormState) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!form.gender || !form.date_of_birth || !form.height) {
      setError("Gender, date of birth, and height are required.");
      return;
    }

    const heightNum = Number(form.height);
    if (Number.isNaN(heightNum) || heightNum <= 0) {
      setError("Height must be a valid number in cm.");
      return;
    }

    setSaving(true);
    try {
      await onSaved({
        gender: form.gender,
        date_of_birth: form.date_of_birth,
        height: heightNum,
        education: form.education,
        profession: form.profession,
        location: form.location,
        religion: form.religion,
        caste: form.caste,
        bio: form.bio,
      });
    } catch (err: any) {
      const data = err?.response?.data;
      if (data) {
        const firstError = Object.values(data)[0];
        setError(Array.isArray(firstError) ? String(firstError[0]) : String(firstError));
      } else {
        setError("Failed to save profile. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="luxury-card p-6 sm:p-8 fade-in-up max-w-2xl mx-auto">
      <div className="mb-6">
        <h2 className="font-serif text-2xl font-bold text-[var(--color-primary)]">
          {profile ? "Edit Your Profile" : "Create Your Profile"}
        </h2>
        <p className="text-sm font-sans mt-1" style={{ color: "var(--color-text-muted)" }}>
          This information helps us find your best matches.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="field-label">Gender</label>
            <select className="vv-input" value={form.gender} onChange={set("gender")} required>
              <option value="">Select gender</option>
              {GENDER_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">Date of birth</label>
            <input
              type="date"
              className="vv-input"
              value={form.date_of_birth}
              onChange={set("date_of_birth")}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="field-label">Height (cm)</label>
            <input
              type="number"
              className="vv-input"
              placeholder="170"
              value={form.height}
              onChange={set("height")}
              min={0}
              required
            />
          </div>
          <div>
            <label className="field-label">Location</label>
            <input
              type="text"
              className="vv-input"
              placeholder="Colombo, Sri Lanka"
              value={form.location}
              onChange={set("location")}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="field-label">Education</label>
            <input
              type="text"
              className="vv-input"
              placeholder="BSc in Engineering"
              value={form.education}
              onChange={set("education")}
            />
          </div>
          <div>
            <label className="field-label">Profession</label>
            <input
              type="text"
              className="vv-input"
              placeholder="Software Engineer"
              value={form.profession}
              onChange={set("profession")}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="field-label">Religion</label>
            <input
              type="text"
              className="vv-input"
              placeholder="Buddhist"
              value={form.religion}
              onChange={set("religion")}
            />
          </div>
          <div>
            <label className="field-label">Caste</label>
            <input
              type="text"
              className="vv-input"
              placeholder="Govigama"
              value={form.caste}
              onChange={set("caste")}
            />
          </div>
        </div>

        <div>
          <label className="field-label">About you</label>
          <textarea
            className="vv-input"
            style={{ minHeight: 110, resize: "vertical" }}
            placeholder="Tell potential matches a bit about yourself…"
            value={form.bio}
            onChange={set("bio")}
            maxLength={1000}
          />
        </div>

        {error && (
          <div
            className="px-4 py-3 rounded-xl text-sm"
            style={{ background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.3)", color: "#fca5a5" }}
          >
            {error}
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn-gold flex-1">
            {saving ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Saving…
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <Save className="w-4 h-4" aria-hidden="true" />
                Save Profile
              </span>
            )}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="btn-ghost flex-1 flex items-center justify-center gap-2"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}