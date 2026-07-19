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

  const [trialId, setTrialId] = useState<number | null>(null);
  const [preview, setPreview] = useState<TrialPreview | null>(null);

  // Lock the email to whatever the trial wizard stored — this page only
  // exists to finish the accept-before-registration flow, so the account
  // being created MUST match the trial identity that sent/received interest.
  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem(TRIAL_EMAIL_KEY) : null;
    if (stored) setEmail(stored);
  }, []);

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
      <div className="min-h-screen bg-[#0f0620] text-[#fdf8f0] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#1e0f38]/60 border border-[#C5A059]/20 p-8 rounded-sm text-center space-y-4">
          <h1 className="font-cormorant text-3xl text-[#dfc07a]">You're all set!</h1>
          <p className="text-sm text-gray-300">
            Your account is active and any interests you sent or received during your trial have been carried over.
          </p>
          <button
            onClick={() => router.push("/proposal_consent/marriage_seeker/couple-room")}
            className="w-full py-3 bg-[#C5A059] text-[#0f0620] font-bold text-xs tracking-widest uppercase rounded-none hover:brightness-110 transition"
          >
            Go to My Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (step === "claim_check") {
    return (
      <div className="min-h-screen bg-[#0f0620] text-[#fdf8f0] flex items-center justify-center p-6">
        <p className="text-sm text-gray-300">Activating your matches…</p>
      </div>
    );
  }

  if (step === "claim_preview" && preview) {
    return (
      <div className="min-h-screen bg-[#0f0620] text-[#fdf8f0] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#1e0f38]/60 border border-[#C5A059]/20 p-8 rounded-sm space-y-5">
          <h1 className="font-cormorant text-2xl text-[#dfc07a]">Is this you?</h1>
          <p className="text-xs text-gray-400">
            We found a trial profile matching your email. Confirm it's yours to activate your matches.
          </p>
          <div className="bg-[#0f0620] border border-white/10 p-4 space-y-1.5 text-xs">
            <p><span className="text-gray-500">Name:</span> {preview.preferred_name}</p>
            <p><span className="text-gray-500">District:</span> {preview.district}</p>
            <p><span className="text-gray-500">Religion:</span> {preview.religion}</p>
            <p><span className="text-gray-500">Occupation:</span> {preview.occupation}</p>
          </div>
          {error && <p className="text-xs text-red-400">{error}</p>}
          <button
            onClick={confirmClaim}
            disabled={loading}
            className="w-full py-3 bg-[#C5A059] text-[#0f0620] font-bold text-xs tracking-widest uppercase rounded-none hover:brightness-110 transition disabled:opacity-50"
          >
            {loading ? "Activating…" : "Yes, that's me — Activate"}
          </button>
        </div>
      </div>
    );
  }

  // step === "register"
  return (
    <div className="min-h-screen bg-[#0f0620] text-[#fdf8f0] flex items-center justify-center p-6">
      <form onSubmit={handleRegister} className="max-w-md w-full bg-[#1e0f38]/60 border border-[#C5A059]/20 p-8 rounded-sm space-y-4">
        <h1 className="font-cormorant text-3xl text-[#dfc07a]">Create Your Account</h1>
        <p className="text-xs text-gray-400">
          Finish creating your account to activate the match interest you just sent.
        </p>

        <div>
          <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-1">Email (from your trial)</label>
          <input
            type="email"
            value={email}
            disabled
            className="w-full bg-white/5 border border-white/10 p-2.5 text-sm text-gray-400 cursor-not-allowed"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-1">First Name</label>
            <input
              type="text"
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              className="w-full bg-[#0f0620] border border-white/10 p-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
              required
            />
          </div>
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-1">Last Name</label>
            <input
              type="text"
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              className="w-full bg-[#0f0620] border border-white/10 p-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-1">Phone</label>
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full bg-[#0f0620] border border-white/10 p-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-1">Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full bg-[#0f0620] border border-white/10 p-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
              required
              minLength={8}
            />
          </div>
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-1">Confirm</label>
            <input
              type="password"
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              className="w-full bg-[#0f0620] border border-white/10 p-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
              required
              minLength={8}
            />
          </div>
        </div>

        {error && <p className="text-xs text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-[#C5A059] text-[#0f0620] font-bold text-xs tracking-widest uppercase rounded-none hover:brightness-110 transition disabled:opacity-50"
        >
          {loading ? "Creating Account…" : "Create Account & Activate Match"}
        </button>
      </form>
    </div>
  );
}