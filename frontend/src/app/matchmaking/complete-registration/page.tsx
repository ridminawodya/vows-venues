// NEW FILE — app/matchmaking/complete-registration/page.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

import { useAppState } from "@/app/proposal_consent/AppStateContext";
import AuthLayout from "@/components/layout/AuthLayout";

const TRIAL_EMAIL_KEY = "vv_trial_email";

type Step = "register" | "sign_in" | "claim_check" | "claim_preview";

const COUPLE_ROOM_ROUTE = "/proposal_consent/marriage_seeker/couple-room";

const NIC_RE = /^([0-9]{9}[vVxX]|[0-9]{12})$/; // old 9-digit+letter or new 12-digit Sri Lankan NIC

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "application/pdf"];
const ALLOWED_EXT = [".jpg", ".jpeg", ".png", ".pdf"];

function validateDocFile(file: File): string {
  const ext = "." + (file.name.split(".").pop()?.toLowerCase() || "");
  const typeOk = ALLOWED_TYPES.includes(file.type) || ALLOWED_EXT.includes(ext);
  if (!typeOk) return "Only JPG, PNG or PDF files are allowed";
  if (file.size > MAX_FILE_SIZE) return "File size must be under 5MB";
  if (file.size === 0) return "File appears to be empty";
  return "";
}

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

  // ── Sign-in step (shown right after account creation, before the
  // KYC "under review" gate) ──
  const [signInPassword, setSignInPassword] = useState("");
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  const [signInError, setSignInError] = useState("");
  const [signInLoading, setSignInLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    password: "",
    confirm: "",
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // ── KYC fields, merged into this same form ──
  const [docType, setDocType] = useState<"nic" | "passport">("nic");
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const frontRef = useRef<HTMLInputElement>(null);
  const backRef = useRef<HTMLInputElement>(null);

  const [trialId, setTrialId] = useState<number | null>(null);
  const [preview, setPreview] = useState<TrialPreview | null>(null);

  const [fieldErrors, setFieldErrors] = useState<{
    first_name?: string; last_name?: string; password?: string; confirm?: string;
    nic?: string; front?: string; back?: string;
  }>({});

  const validateName = (value: string, label: string) => {
    if (!value.trim()) return `${label} is required`;
    if (value.trim().length < 2) return `${label} must be at least 2 characters`;
    return "";
  };
  const validatePassword = (value: string) => (value.length < 8 ? "Password must be at least 8 characters" : "");
  const validateConfirm = (value: string, password: string) => (value !== password ? "Passwords do not match" : "");

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setPhotoFile(file);
    setPhotoPreviewUrl(file ? URL.createObjectURL(file) : null);
  };

  const handleDocFile = (file: File, side: "front" | "back") => {
    const err = validateDocFile(file);
    if (err) {
      setFieldErrors((prev) => ({ ...prev, [side]: err }));
      if (side === "front" && frontRef.current) frontRef.current.value = "";
      if (side === "back" && backRef.current) backRef.current.value = "";
      return;
    }
    setFieldErrors((prev) => ({ ...prev, [side]: "" }));
    if (side === "front") setFrontFile(file);
    else setBackFile(file);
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

  const uploadKycSide = async (accessToken: string, file: File, side: "front" | "back") => {
    const body = new FormData();
    body.append("doc_type", docType);
    body.append("side", side);
    body.append("document", file);
    await fetch("http://127.0.0.1:8000/api/auth/kyc/upload/", {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      body,
    });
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
    const passwordError = validatePassword(form.password);
    const confirmError = validateConfirm(form.confirm, form.password);
    const frontError = !frontFile ? `Please upload the front of your ${docType === "nic" ? "NIC" : "passport"}` : "";
    const backError = docType === "nic" && !backFile ? "Please upload the back of your NIC" : "";

    setFieldErrors({
      first_name: firstNameError, last_name: lastNameError,
      password: passwordError, confirm: confirmError,
      front: frontError, back: backError,
    });
    if (firstNameError || lastNameError || passwordError || confirmError || frontError || backError) {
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

      // Upload identity documents right away — this account is now
      // pending sub-admin review; Couple Room's KycGate holds the user on
      // a "your account is under review" screen (auto-polling every 30s)
      // until it's approved, so no separate KYC page/step is needed.
      try {
        if (frontFile) await uploadKycSide(data.access, frontFile, "front");
        if (docType === "nic" && backFile) await uploadKycSide(data.access, backFile, "back");
      } catch (kycErr) {
        console.error("KYC upload failed", kycErr);
        // Non-fatal to the account itself, but the user will land on the
        // "not submitted" gate instead of "pending" — surface it so they
        // know to retry from KycGate's resubmit flow.
      }

      // Registration itself already returns tokens (the account is
      // technically logged in), but jumping straight to the "under
      // review" gate reads as if signing up never happened. Show the
      // familiar sign-in screen first — password pre-filled from what
      // they just chose — so the account-creation moment reads clearly
      // before the review gate takes over.
      setSignInPassword(form.password);
      setStep("sign_in");
    } catch (err) {
      console.error("Registration failed", err);
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignInError("");
    setSignInLoading(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/api/auth/login/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: signInPassword }),
      });
      if (!res.ok) {
        setSignInError("Incorrect email or password.");
        return;
      }
      const data = await res.json();
      // /auth/login/ (like /auth/register/) returns a flat token payload,
      // not a `user` object — see the same note in marriage_seeker/chat.
      // Persisting the tokens directly (as this page already does after
      // register) is all that's needed to keep the session valid.
      localStorage.setItem("access_token", data.access);
      localStorage.setItem("refresh_token", data.refresh);

      setStep("claim_check");
      await checkTrialClaim(data.access);
    } catch (err) {
      console.error("Sign in failed", err);
      setSignInError("Network error — please try again.");
    } finally {
      setSignInLoading(false);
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
        router.push(COUPLE_ROOM_ROUTE);
      }
    } catch (err) {
      console.error("Trial claim check failed", err);
      router.push(COUPLE_ROOM_ROUTE);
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
        router.push(COUPLE_ROOM_ROUTE);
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

  if (step === "sign_in") {
    return (
      <AuthLayout quote="Thousands of Sri Lankan families trust us to find their perfect match.">
        <div className="anim-fade-up" style={{ marginBottom: "28px" }}>
          <div style={{ fontSize: "12px", letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(101,29,50,0.7)", marginBottom: "8px" }}>
            Account created
          </div>
          <h1 className="display-title cream-text" style={{ fontSize: "40px", marginBottom: "6px" }}>
            Sign <span className="gold-text italic">in</span>
          </h1>
          <p style={{ fontSize: "13px", color: "rgba(92,85,77,0.68)", fontWeight: 300 }}>
            Your account was created — sign in to continue to Couple Room.
          </p>
        </div>

        <form onSubmit={handleSignIn} noValidate>
          <div className="anim-fade-up-1" style={{ marginBottom: "16px" }}>
            <label className="field-label">Email address</label>
            <input
              type="email"
              className="vv-input"
              value={email}
              disabled
              style={{ background: "rgba(0,0,0,0.05)", cursor: "not-allowed" }}
            />
          </div>

          <div className="anim-fade-up-2" style={{ marginBottom: "8px" }}>
            <label className="field-label">Password</label>
            <div style={{ position: "relative" }}>
              <input
                type={showSignInPassword ? "text" : "password"}
                className="vv-input"
                style={{ paddingRight: "48px" }}
                value={signInPassword}
                onChange={(e) => setSignInPassword(e.target.value)}
                required
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowSignInPassword((v) => !v)}
                style={{ position: "absolute", right: "14px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "rgba(101,29,50,0.6)", fontSize: "16px" }}
              >
                {showSignInPassword ? "👁️" : "🙈"}
              </button>
            </div>
          </div>

          {signInError && (
            <div className="anim-scale-in" style={{ margin: "16px 0", padding: "12px 16px", borderRadius: "10px", fontSize: "13px", background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.3)", color: "#fca5a5" }}>
              {signInError}
            </div>
          )}

          <div className="anim-fade-up-3" style={{ marginTop: "20px" }}>
            <button type="submit" disabled={signInLoading} className="btn-gold">
              {signInLoading ? "Signing in..." : "Sign In →"}
            </button>
          </div>
        </form>
      </AuthLayout>
    );
  }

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
            Finish creating your account and verify your identity to activate the match interest you just sent.
            Your submission is reviewed by our team before you can enter Couple Room.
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  onBlur={(e) => setFieldErrors((prev) => ({ ...prev, password: validatePassword(e.target.value) }))}
                  className={`vv-input pr-10${fieldErrors.password ? " vv-input-error" : ""}`}
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute -translate-y-1/2 right-3 top-1/2"
                  style={{ color: "rgba(101,29,50,0.5)", background: "none", border: "none", cursor: "pointer" }}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.password && <p className="vv-field-error">{fieldErrors.password}</p>}
            </div>
            <div>
              <label className="field-label">Confirm</label>
              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  value={form.confirm}
                  onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                  onBlur={(e) => setFieldErrors((prev) => ({ ...prev, confirm: validateConfirm(e.target.value, form.password) }))}
                  className={`vv-input pr-10${fieldErrors.confirm ? " vv-input-error" : ""}`}
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute -translate-y-1/2 right-3 top-1/2"
                  style={{ color: "rgba(101,29,50,0.5)", background: "none", border: "none", cursor: "pointer" }}
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.confirm && <p className="vv-field-error">{fieldErrors.confirm}</p>}
            </div>
            <p className="field-hint" style={{ gridColumn: "1 / -1", marginTop: "-4px" }}>
              At least 8 characters — used to sign back in and protect your account.
            </p>
          </div>

          <div className="gold-rule" />

          <div>
            <h2 className="font-cormorant text-xl font-light" style={{ color: "#4E1626" }}>Verify your identity</h2>
            <p className="field-hint" style={{ marginTop: "2px" }}>
              Required before you can enter Couple Room — our team reviews new submissions, usually within 24 hours.
            </p>
          </div>

          <div>
            <label className="field-label">Document Type</label>
            <div className="grid grid-cols-2 gap-2">
              {([
                { value: "nic", label: "NIC" },
                { value: "passport", label: "Passport" },
              ] as const).map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => { setDocType(d.value); setFrontFile(null); setBackFile(null); }}
                  className="role-card"
                  style={docType === d.value ? { borderColor: "#651D32", background: "rgba(101,29,50,0.06)" } : undefined}
                >
                  <div style={{ fontSize: "12px", color: docType === d.value ? "#651D32" : "#5C554D" }}>{d.label}</div>
                </button>
              ))}
            </div>
            <p className="field-hint">Used to confirm you're a real, verified person before matching begins.</p>
          </div>

          <div>
            <label className="field-label">
              {docType === "nic" ? "Front of NIC" : "Passport photo page"}
            </label>
            <input
              ref={frontRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,application/pdf"
              onChange={(e) => { if (e.target.files?.[0]) handleDocFile(e.target.files[0], "front"); }}
              className="text-xs text-[#5C554D] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[10px] file:tracking-widest file:uppercase file:font-bold file:bg-gradient-to-r file:from-[#8A4258] file:to-[#651D32] file:text-white"
            />
            {fieldErrors.front ? (
              <p className="vv-field-error">{fieldErrors.front}</p>
            ) : frontFile ? (
              <p className="field-hint">✓ {frontFile.name}</p>
            ) : (
              <p className="field-hint">JPG, PNG or PDF — max 5MB.</p>
            )}
          </div>

          {docType === "nic" && (
            <div>
              <label className="field-label">Back of NIC</label>
              <input
                ref={backRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,application/pdf"
                onChange={(e) => { if (e.target.files?.[0]) handleDocFile(e.target.files[0], "back"); }}
                className="text-xs text-[#5C554D] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[10px] file:tracking-widest file:uppercase file:font-bold file:bg-gradient-to-r file:from-[#8A4258] file:to-[#651D32] file:text-white"
              />
              {fieldErrors.back ? (
                <p className="vv-field-error">{fieldErrors.back}</p>
              ) : backFile ? (
                <p className="field-hint">✓ {backFile.name}</p>
              ) : (
                <p className="field-hint">JPG, PNG or PDF — max 5MB.</p>
              )}
            </div>
          )}

          <p className="field-hint" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            🔒 Documents are encrypted and stored securely — never shared without your consent.
          </p>

          {error && <p className="text-xs text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-[#8A4258] to-[#651D32] hover:brightness-110 text-white font-bold text-xs tracking-widest uppercase rounded-lg transition disabled:opacity-50"
          >
            {loading ? "Creating Account…" : "Create Account & Submit for Review"}
          </button>
        </Card>
      </form>
    </PageShell>
  );
}
