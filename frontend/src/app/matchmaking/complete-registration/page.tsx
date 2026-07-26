// NEW FILE — app/matchmaking/complete-registration/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAppState } from "@/app/proposal_consent/AppStateContext";

const TRIAL_EMAIL_KEY = "vv_trial_email";

type Step = "register" | "claim_check" | "claim_preview";

const KYC_NEXT = `/registration/kyc/upload?next=${encodeURIComponent("/proposal_consent/marriage_seeker/couple-room")}`;

const PHONE_RE = /^0[0-9]{9}$/; // local 10-digit format, e.g. 0771234567

interface TrialPreview {
  preferred_name: string;
  date_of_birth: string;
  district: string;
  religion: string;
  occupation: string;
}

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 text-[#2E2B2B]" style={{ background: "var(--mm-bg-main)" }}>
      {children}
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`max-w-md w-full mx-auto rounded-2xl border backdrop-blur-md shadow-[0_20px_50px_rgba(101,29,50,0.14)] p-8 ${className}`}
      style={{ background: "var(--mm-panel)", borderColor: "var(--mm-border)" }}
    >
      {children}
    </div>
  );
}

export default function CompleteRegistrationPage() {
  const router = useRouter();
  const { chooseServiceMode } = useAppState();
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

  const [fieldErrors, setFieldErrors] = useState<{
    first_name?: string; last_name?: string; phone?: string; password?: string; confirm?: string;
  }>({});

  const validateName = (value: string, label: string) => {
    if (!value.trim()) return `${label} is required`;
    if (value.trim().length < 2) return `${label} must be at least 2 characters`;
    return "";
  };
  const validatePhone = (value: string) => {
    if (!value.trim()) return "Phone number is required";
    return PHONE_RE.test(value.trim()) ? "" : "Enter a valid 10-digit phone number (e.g. 0771234567)";
  };
  const validatePassword = (value: string) => (value.length < 8 ? "Password must be at least 8 characters" : "");
  const validateConfirm = (value: string, password: string) => (value !== password ? "Passwords do not match" : "");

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

    const firstNameError = validateName(form.first_name, "First name");
    const lastNameError = validateName(form.last_name, "Last name");
    const phoneError = validatePhone(form.phone);
    const passwordError = validatePassword(form.password);
    const confirmError = validateConfirm(form.confirm, form.password);
    setFieldErrors({
      first_name: firstNameError, last_name: lastNameError,
      phone: phoneError, password: passwordError, confirm: confirmError,
    });
    if (firstNameError || lastNameError || phoneError || passwordError || confirmError) return;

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
      // This page only exists for people finishing registration after
      // sending matchmaking interest, so their service mode is always
      // matchmaking — persist it so a later re-login (not just this
      // session's next=couple-room redirect) still routes them correctly.
      chooseServiceMode("matchmaking");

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
        router.push(KYC_NEXT);
      }
    } catch (err) {
      console.error("Trial claim check failed", err);
      router.push(KYC_NEXT);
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
        router.push(KYC_NEXT);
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

  if (step === "claim_check") {
    return (
      <PageShell>
        <p className="text-sm text-[#5C554D]">Activating your matches…</p>
      </PageShell>
    );
  }

  if (step === "claim_preview" && preview) {
    return (
      <PageShell>
        <Card className="space-y-5">
          <h1 className="font-cormorant text-2xl font-light text-[#4E1626]">Is this you?</h1>
          <p className="text-xs text-[#5C554D]">
            We found a trial profile matching your email. Confirm it's yours to activate your matches.
          </p>
          <div className="rounded-lg border p-4 space-y-1.5 text-xs" style={{ background: "var(--mm-panel-soft)", borderColor: "var(--mm-border)" }}>
            <p><span className="text-gray-600">Name:</span> {preview.preferred_name}</p>
            <p><span className="text-gray-600">District:</span> {preview.district}</p>
            <p><span className="text-gray-600">Religion:</span> {preview.religion}</p>
            <p><span className="text-gray-600">Occupation:</span> {preview.occupation}</p>
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <button
            onClick={confirmClaim}
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-[#8A4258] to-[#651D32] hover:brightness-110 text-white font-bold text-xs tracking-widest uppercase rounded-lg transition disabled:opacity-50"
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
          <h1 className="font-cormorant text-3xl font-light text-[#4E1626]">Create Your Account</h1>
          <p className="text-xs text-[#5C554D]">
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
                <span className="text-[9px] tracking-widest uppercase text-[#5C554D] text-center px-1">No Photo</span>
              )}
            </div>
            <div>
              <label className="field-label">Profile Picture (optional)</label>
              <input
                type="file"
                accept="image/jpeg,image/jpg,image/png"
                onChange={handlePhotoChange}
                className="text-xs text-[#5C554D] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[10px] file:tracking-widest file:uppercase file:font-bold file:bg-gradient-to-r file:from-[#8A4258] file:to-[#651D32] file:text-white"
              />
              <p className="field-hint">Shown to your match once you both unlock contact — not before.</p>
            </div>
          </div>

          <div>
            <label className="field-label">Email (from your trial)</label>
            <input
              type="email"
              value={email}
              disabled
              className="vv-input"
              style={{ background: "rgba(0,0,0,0.05)", cursor: "not-allowed" }}
            />
            <p className="field-hint">Locked to the email you used earlier — this links your new account to the match interest you just sent.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">First Name</label>
              <input
                type="text"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                onBlur={(e) => setFieldErrors((prev) => ({ ...prev, first_name: validateName(e.target.value, "First name") }))}
                className={`vv-input${fieldErrors.first_name ? " vv-input-error" : ""}`}
                required
              />
              {fieldErrors.first_name && <p className="vv-field-error">{fieldErrors.first_name}</p>}
            </div>
            <div>
              <label className="field-label">Last Name</label>
              <input
                type="text"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                onBlur={(e) => setFieldErrors((prev) => ({ ...prev, last_name: validateName(e.target.value, "Last name") }))}
                className={`vv-input${fieldErrors.last_name ? " vv-input-error" : ""}`}
                required
              />
              {fieldErrors.last_name && <p className="vv-field-error">{fieldErrors.last_name}</p>}
            </div>
            <p className="field-hint" style={{ gridColumn: "1 / -1", marginTop: "-4px" }}>
              Your real name — stays hidden from your match as "Anonymous Match" until you unlock contact together.
            </p>
          </div>

          <div>
            <label className="field-label">Phone</label>
            <input
              type="tel"
              placeholder="0771234567"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              onBlur={(e) => setFieldErrors((prev) => ({ ...prev, phone: validatePhone(e.target.value) }))}
              className={`vv-input${fieldErrors.phone ? " vv-input-error" : ""}`}
              required
            />
            {fieldErrors.phone ? (
              <p className="vv-field-error">{fieldErrors.phone}</p>
            ) : (
              <p className="field-hint">For account security and support — never shown to matches until contact unlocks.</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Password</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                onBlur={(e) => setFieldErrors((prev) => ({ ...prev, password: validatePassword(e.target.value) }))}
                className={`vv-input${fieldErrors.password ? " vv-input-error" : ""}`}
                required
                minLength={8}
              />
              {fieldErrors.password && <p className="vv-field-error">{fieldErrors.password}</p>}
            </div>
            <div>
              <label className="field-label">Confirm</label>
              <input
                type="password"
                value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                onBlur={(e) => setFieldErrors((prev) => ({ ...prev, confirm: validateConfirm(e.target.value, form.password) }))}
                className={`vv-input${fieldErrors.confirm ? " vv-input-error" : ""}`}
                required
                minLength={8}
              />
              {fieldErrors.confirm && <p className="vv-field-error">{fieldErrors.confirm}</p>}
            </div>
            <p className="field-hint" style={{ gridColumn: "1 / -1", marginTop: "-4px" }}>
              At least 8 characters — used to sign back in and protect your account.
            </p>
          </div>

          {error && <p className="text-xs text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-[#8A4258] to-[#651D32] hover:brightness-110 text-white font-bold text-xs tracking-widest uppercase rounded-lg transition disabled:opacity-50"
          >
            {loading ? "Creating Account…" : "Create Account & Activate Match"}
          </button>
        </Card>
      </form>
    </PageShell>
  );
}
