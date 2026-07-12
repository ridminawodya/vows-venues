"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, Save, User as UserIcon, Loader2 } from "lucide-react";

import DashboardShell from "../../DashboardShell";
import apiInstance from "@/lib/api";

interface ProfileForm {
  fullName: string;
  age: number;
  district: string;
  province: string;
  religion: string;
  education: string;
  profession: string;
  biography: string;
  familyBackground: string;
  expectations: string;
  phone: string;
  email: string;
  photoUrl: string | null;
}

const empty: ProfileForm = {
  fullName: "",
  age: 0,
  district: "",
  province: "",
  religion: "",
  education: "",
  profession: "",
  biography: "",
  familyBackground: "",
  expectations: "",
  phone: "",
  email: "",
  photoUrl: null,
};

/**
 * Expects an existing "my own profile" endpoint in your profiles app:
 *   GET   /api/profiles/me/       -> profile object
 *   PATCH /api/profiles/me/       -> update text fields
 *   POST  /api/profiles/me/photo/ -> multipart photo upload, field name "photo"
 * If your endpoint names differ, update the calls below — the form/UI
 * itself doesn't need to change.
 */
export default function ProfilePage() {
  const [form, setForm] = useState<ProfileForm>(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error" | null; message: string }>({
    type: null,
    message: "",
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiInstance.get("/profiles/me/");
        const p = res.data;
        setForm({
          fullName: p.full_name || "",
          age: p.age || 0,
          district: p.district || "",
          province: p.province || "",
          religion: p.religion || "",
          education: p.education || "",
          profession: p.profession || "",
          biography: p.biography || "",
          familyBackground: p.family_background || "",
          expectations: p.expectations || "",
          phone: p.phone || "",
          email: p.email || "",
          photoUrl: p.photo || null,
        });
      } catch (err) {
        console.warn("Could not load /profiles/me/ — check your profiles app endpoint.", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: name === "age" ? Number(value) : value }));
  };

  const handleSave = async () => {
    setSaving(true);
    setStatus({ type: null, message: "" });
    try {
      await apiInstance.patch("/profiles/me/", {
        full_name: form.fullName,
        age: form.age,
        district: form.district,
        province: form.province,
        religion: form.religion,
        education: form.education,
        profession: form.profession,
        biography: form.biography,
        family_background: form.familyBackground,
        expectations: form.expectations,
        phone: form.phone,
        email: form.email,
      });
      setStatus({ type: "success", message: "Profile updated successfully." });
    } catch (err) {
      setStatus({ type: "error", message: "Could not save profile. Please try again." });
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append("photo", file);
      const res = await apiInstance.post("/profiles/me/photo/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setForm((prev) => ({ ...prev, photoUrl: res.data.photo || URL.createObjectURL(file) }));
    } catch (err) {
      setForm((prev) => ({ ...prev, photoUrl: URL.createObjectURL(file) }));
      console.warn("Photo upload endpoint failed, showing local preview only.", err);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const inputCls = "w-full p-3 border rounded-xl text-sm outline-none";
  const inputStyle = { background: "var(--bg-input)", borderColor: "rgba(255,255,255,0.1)", color: "var(--text-primary)" } as const;

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex items-center justify-center h-64" style={{ color: "var(--text-muted)" }}>
          <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading your profile...
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div className="rounded-3xl p-6 border border-white/10 max-w-4xl mx-auto w-full" style={{ background: "var(--bg-card)" }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
            <UserIcon className="w-5 h-5" style={{ color: "var(--gold)" }} />
          </div>
          <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>My Profile</h2>
        </div>

        <div className="flex items-center gap-5 mb-8">
          <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 flex items-center justify-center" style={{ borderColor: "var(--gold)", background: "var(--bg-input)" }}>
            {form.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.photoUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <UserIcon className="w-10 h-10" style={{ color: "var(--text-faint)" }} />
            )}
          </div>
          <div>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPhoto}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-white disabled:opacity-60"
              style={{ background: "var(--purple)" }}
            >
              <Camera className="w-4 h-4" />
              {uploadingPhoto ? "Uploading..." : "Change Photo"}
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoSelect} />
            <p className="text-xs mt-2" style={{ color: "var(--text-faint)" }}>JPG or PNG, up to 5MB.</p>
          </div>
        </div>

        {status.type && (
          <div
            className={`p-3 mb-6 rounded-xl text-sm font-semibold text-center ${status.type === "success" ? "text-emerald-300" : "text-rose-300"}`}
            style={{
              background: status.type === "success" ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)",
            }}
          >
            {status.message}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <LabeledInput label="Full Name" name="fullName" value={form.fullName} onChange={handleChange} cls={inputCls} style={inputStyle} />
          <LabeledInput label="Age" name="age" type="number" value={form.age} onChange={handleChange} cls={inputCls} style={inputStyle} />
          <LabeledInput label="District" name="district" value={form.district} onChange={handleChange} cls={inputCls} style={inputStyle} />
          <LabeledInput label="Province" name="province" value={form.province} onChange={handleChange} cls={inputCls} style={inputStyle} />
          <LabeledInput label="Religion" name="religion" value={form.religion} onChange={handleChange} cls={inputCls} style={inputStyle} />
          <LabeledInput label="Education" name="education" value={form.education} onChange={handleChange} cls={inputCls} style={inputStyle} />
          <LabeledInput label="Profession" name="profession" value={form.profession} onChange={handleChange} cls={inputCls} style={inputStyle} />
          <LabeledInput label="Phone" name="phone" value={form.phone} onChange={handleChange} cls={inputCls} style={inputStyle} />
          <LabeledInput label="Email" name="email" value={form.email} onChange={handleChange} cls={inputCls} style={inputStyle} className="md:col-span-2" />
        </div>

        <div className="grid grid-cols-1 gap-4 mt-4">
          <LabeledTextarea label="Biography" name="biography" value={form.biography} onChange={handleChange} cls={inputCls} style={inputStyle} />
          <LabeledTextarea label="Family Background" name="familyBackground" value={form.familyBackground} onChange={handleChange} cls={inputCls} style={inputStyle} />
          <LabeledTextarea label="Partner Expectations" name="expectations" value={form.expectations} onChange={handleChange} cls={inputCls} style={inputStyle} />
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white disabled:opacity-60"
          style={{ background: "var(--purple)" }}
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </DashboardShell>
  );
}

function LabeledInput({
  label, name, value, onChange, cls, style, type = "text", className = "",
}: any) {
  return (
    <div className={className}>
      <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>{label}</label>
      <input type={type} name={name} value={value} onChange={onChange} className={cls} style={style} />
    </div>
  );
}

function LabeledTextarea({ label, name, value, onChange, cls, style }: any) {
  return (
    <div>
      <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>{label}</label>
      <textarea name={name} rows={3} value={value} onChange={onChange} className={`${cls} resize-none`} style={style} />
    </div>
  );
}
