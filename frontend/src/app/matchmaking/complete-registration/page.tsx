// NEW FILE — app/matchmaking/complete-registration/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const TRIAL_EMAIL_KEY = "vv_trial_email";

type Step = "register" | "claim_check" | "claim_preview" | "done";

interface TrialPreview {
  preferred_name: string;
  date_of_birth: string;
  district: string;
  religion: string;
  occupation: string;
}

const inputCls =
  "w-full p-2.5 text-sm outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39] focus:border-[#e63f88]";
const labelCls = "block text-[10px] tracking-widest uppercase text-gray-400 mb-1";

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 text-[#4a1a39]" style={{ background: "var(--mm-bg-main)" }}>
      {children}
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`max-w-md w-full mx-auto rounded-2xl border backdrop-blur-md shadow-[0_20px_50px_rgba(230,63,136,0.14)] p-8 ${className}`}
      style={{ background: "var(--mm-panel)", borderColor: "var(--mm-border)" }}
    >
      {children}
    </div>
  );
}

export default function CompleteRegistrationPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("register");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    phone: "",
    password: "",
    confirm: "",
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);

  const [trialId, setTrialId] = useState<number | null>(null);
  const [preview, setPreview] = useState<TrialPreview | null>(null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setPhotoFile(file);
    setPhotoPreviewUrl(file ? URL.createObjectURL(file) : null);
  };

  const uploadPhoto = async (accessToken: string) => {
    if (!photoFile) return;
    try {
      const body = new FormData();
      body.append("photo", photoFile);
      await fetch("http://127.0.0.1:8000/api/profile/photo/", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
        body,
      });
    } catch (err) {
      // Non-fatal — registration itself already succeeded, so don't block the flow.
      console.error("Photo upload failed", err);
    }
  };

  // Lock the email to whatever the trial wizard stored — this page only
  // exists to finish the accept-before-registration flow, so the account
  // being created MUST match the trial identity that sent/received interest.
  useEffect(() => {
    // Already has a real account — this page only makes sense for
    // finishing a NEW registration, so send them to their real dashboard
    // instead of letting them attempt to register again.
    if (typeof window !== "undefined" && localStorage.getItem("access_token")) {
      router.push("/proposal_consent/marriage_seeker");
      return;
    }
    const stored = typeof window !== "undefined" ? localStorage.getItem(TRIAL_EMAIL_KEY) : null;
    if (stored) setEmail(stored);
  }, [router]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email) {
      setError("No trial email found. Please go back and complete the trial form first.");
      return;
    }
    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/api/auth/register/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: form.first_name,
          last_name: form.last_name,
          email,
          phone: form.phone,
          role: "seeker",
          password: form.password,
          confirm: form.confirm,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const firstError = Object.values(data)[0];
        setError(Array.isArray(firstError) ? String(firstError[0]) : String(firstError || "Registration failed."));
        return;
      }

      const data = await res.json();
      localStorage.setItem("access_token", data.access);
      localStorage.setItem("refresh_token", data.refresh);

      await uploadPhoto(data.access);

      setStep("claim_check");
      await checkTrialClaim(data.access);
    } catch (err) {
      console.error("Registration failed", err);
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  };

  const checkTrialClaim = async (accessToken: string) => {
    try {
      const res = await fetch("http://127.0.0.1:8000/api/auth/trial-claim/", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json();
      if (data.found) {
        setTrialId(data.trial_id);
        setPreview(data.preview);
        setStep("claim_preview");
      } else {
        // No unclaimed trial matched this email — shouldn't normally happen
        // given this page locks the email to the trial value, but handle
        // gracefully rather than block the person from reaching their dashboard.
        setStep("done");
      }
    } catch (err) {
      console.error("Trial claim check failed", err);
      setStep("done");
    }
  };

  const confirmClaim = async () => {
    if (!trialId) return;
    setLoading(true);
    try {
      const accessToken = localStorage.getItem("access_token");
      const res = await fetch("http://127.0.0.1:8000/api/auth/trial-claim/confirm/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ trial_id: trialId }),
      });
      if (res.ok) {
        setStep("done");
      } else {
        setError("Could not activate your profile. Please try again or contact support.");
      }
    } catch (err) {
      console.error("Trial claim confirm failed", err);
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (step === "done") {
    return (
      <PageShell>
        <Card className="text-center space-y-4">
          <h1 className="font-cormorant text-3xl font-light text-[#cc2d71]">You're all set!</h1>
          <p className="text-sm text-[#7f4968]">
            Your account is active and any interests you sent or received during your trial have been carried over.
          </p>
          <button
            onClick={() => router.push("/proposal_consent/marriage_seeker/couple-room")}
            className="w-full py-3 bg-gradient-to-r from-[#ff8eb8] to-[#e63f88] hover:brightness-110 text-white font-bold text-xs tracking-widest uppercase rounded-lg transition"
          >
            Go to My Dashboard
          </button>
        </Card>
      </PageShell>
    );
  }

  if (step === "claim_check") {
    return (
      <PageShell>
        <p className="text-sm text-[#7f4968]">Activating your matches…</p>
      </PageShell>
    );
  }

  if (step === "claim_preview" && preview) {
    return (
      <PageShell>
        <Card className="space-y-5">
          <h1 className="font-cormorant text-2xl font-light text-[#cc2d71]">Is this you?</h1>
          <p className="text-xs text-[#7f4968]">
            We found a trial profile matching your email. Confirm it's yours to activate your matches.
          </p>
          <div className="rounded-lg border p-4 space-y-1.5 text-xs" style={{ background: "var(--mm-panel-soft)", borderColor: "var(--mm-border)" }}>
            <p><span className="text-gray-400">Name:</span> {preview.preferred_name}</p>
            <p><span className="text-gray-400">District:</span> {preview.district}</p>
            <p><span className="text-gray-400">Religion:</span> {preview.religion}</p>
            <p><span className="text-gray-400">Occupation:</span> {preview.occupation}</p>
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <button
            onClick={confirmClaim}
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-[#ff8eb8] to-[#e63f88] hover:brightness-110 text-white font-bold text-xs tracking-widest uppercase rounded-lg transition disabled:opacity-50"
          >
            {loading ? "Activating…" : "Yes, that's me — Activate"}
          </button>
        </Card>
      </PageShell>
    );
  }

  // step === "register"
  return (
    <PageShell>
      <form onSubmit={handleRegister} className="w-full">
        <Card className="space-y-4">
          <h1 className="font-cormorant text-3xl font-light text-[#cc2d71]">Create Your Account</h1>
          <p className="text-xs text-[#7f4968]">
            Finish creating your account to activate the match interest you just sent.
          </p>

          <div className="flex items-center gap-4">
            <div
              className="w-16 h-16 rounded-full flex-shrink-0 overflow-hidden border-2 flex items-center justify-center bg-white/60"
              style={{ borderColor: "var(--mm-border)" }}
            >
              {photoPreviewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoPreviewUrl} alt="Profile preview" className="w-full h-full object-cover" />
              ) : (
                <span className="text-[9px] tracking-widest uppercase text-[#7f4968] text-center px-1">No Photo</span>
              )}
            </div>
            <div>
              <label className={labelCls}>Profile Picture (optional)</label>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="text-xs text-[#7f4968] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[10px] file:tracking-widest file:uppercase file:font-bold file:bg-gradient-to-r file:from-[#ff8eb8] file:to-[#e63f88] file:text-white"
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Email (from your trial)</label>
            <input
              type="email"
              value={email}
              disabled
              className="w-full p-2.5 text-sm rounded-lg bg-black/5 border border-[#e63f88]/15 text-[#7f4968] cursor-not-allowed"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>First Name</label>
              <input
                type="text"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                className={inputCls}
                required
              />
            </div>
            <div>
              <label className={labelCls}>Last Name</label>
              <input
                type="text"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                className={inputCls}
                required
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Phone</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className={inputCls}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Password</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className={inputCls}
                required
                minLength={8}
              />
            </div>
            <div>
              <label className={labelCls}>Confirm</label>
              <input
                type="password"
                value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                className={inputCls}
                required
                minLength={8}
              />
            </div>
          </div>

          {error && <p className="text-xs text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-[#ff8eb8] to-[#e63f88] hover:brightness-110 text-white font-bold text-xs tracking-widest uppercase rounded-lg transition disabled:opacity-50"
          >
            {loading ? "Creating Account…" : "Create Account & Activate Match"}
          </button>
        </Card>
      </form>
    </PageShell>
  );
}
