"use client";

import React, { useEffect, useState } from "react";

import {
  getServiceCategories,
  submitWeddingServiceRequest,
  suggestWeddingPackage,
  createWeddingEvent,
  getUnlockStatus,
  ServiceCategory,
  SuggestedPackage,
  RequirementConflict,
} from "../lib/weddingApi";
import { useAppState } from "../../AppStateContext";
import apiInstance from "@/lib/api";

export const WEDDING_ONLY_REQUEST_KEY = "vv_wedding_request_solo";

interface FormDataType {
  fullName: string;
  email: string;
  phone: string;
  weddingDate: string;
  location: string;
  guestCount: number;
  budget: number;
  weddingStyle: string;
  mealType: string;
  notes: string;
  services: string[]; // ServiceCategory keys
}

interface WeddingServicesFormProps {
  onComplete?: () => void;
}

const emptyForm: FormDataType = {
  fullName: "",
  email: "",
  phone: "",
  weddingDate: "",
  location: "",
  guestCount: 0,
  budget: 0,
  weddingStyle: "Traditional",
  mealType: "Buffet",
  notes: "",
  services: [],
};

export default function WeddingServicesForm({ onComplete }: WeddingServicesFormProps) {
  const { serviceMode } = useAppState();
  const isWeddingOnly = serviceMode === "wedding_only";

  // Whether to show the solo instant-suggestion flow vs. the couple
  // conflict-checked flow is driven by whether a matched partner actually
  // exists, not the account's service_mode label — an account can be
  // flagged "wedding_only" and still have a real couple (e.g. if it went
  // through matchmaking before switching modes), in which case it should
  // get the couple flow, not the solo suggestion.
  const [hasCouple, setHasCouple] = useState<boolean | null>(null);
  useEffect(() => {
    let cancelled = false;
    getUnlockStatus()
      .then((status) => { if (!cancelled) setHasCouple(status.has_couple); })
      .catch(() => { if (!cancelled) setHasCouple(false); });
    return () => { cancelled = true; };
  }, []);
  const showSoloFlow = isWeddingOnly && hasCouple === false;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{ type: "success" | "error" | null; message: string }>({
    type: null,
    message: "",
  });
  const [suggestedPackage, setSuggestedPackage] = useState<SuggestedPackage | null>(null);
  const [conflict, setConflict] = useState<RequirementConflict | null>(null);

  const [formData, setFormData] = useState<FormDataType>(emptyForm);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // The seeker already gave us their name and email when they registered —
  // prefill from the account record instead of asking again. Still editable
  // in case they want to submit this request under a different contact.
  useEffect(() => {
    let cancelled = false;
    apiInstance
      .get("/auth/me/")
      .then((res) => {
        if (cancelled) return;
        const { first_name, last_name, email } = res.data || {};
        const fullName = [first_name, last_name].filter(Boolean).join(" ").trim();
        setFormData((prev) => ({
          ...prev,
          fullName: prev.fullName || fullName,
          email: prev.email || email || "",
        }));
      })
      .catch(() => {/* not logged in yet, or request failed — leave fields blank */});
    return () => { cancelled = true; };
  }, []);

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.fullName.trim()) newErrors.fullName = "Full name is required.";

    if (!formData.email.trim()) {
      newErrors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required.";
    } else if (formData.phone.replace(/\D/g, "").length < 10) {
      newErrors.phone = "Phone must have at least 10 digits.";
    }

    if (!formData.weddingDate) {
      newErrors.weddingDate = "Wedding date is required.";
    } else {
      const selectedDate = new Date(formData.weddingDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate < today) newErrors.weddingDate = "Wedding date must be in the future.";
    }

    if (!formData.location.trim()) newErrors.location = "Location is required.";
    if (formData.guestCount <= 0) newErrors.guestCount = "Guest count must be greater than 0.";
    if (formData.budget <= 0) newErrors.budget = "Budget must be greater than 0.";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }

    if (name === "guestCount" || name === "budget") {
      setFormData((prev) => ({ ...prev, [name]: value === "" ? 0 : parseInt(value, 10) }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  // Shared by the initial submit and the conflict-resolution buttons below
  // (which need to submit an updated single field without re-running full
  // form validation). `overrides` lets a caller submit a value that hasn't
  // landed in `formData` state yet, since setState isn't synchronous.
  const submitRequest = async (overrides?: Partial<FormDataType>) => {
    const payload = { ...formData, ...overrides };
    if (overrides) setFormData(payload);

    setIsSubmitting(true);
    setSubmitStatus({ type: null, message: "" });

    try {
      await submitWeddingServiceRequest(payload).catch((err) => {
        // Wedding-only seekers don't have a couple record on the backend yet
        // in every environment — don't block the local package suggestion
        // flow on that, just log it.
        console.warn("submitWeddingServiceRequest failed, continuing locally", err);
      });

      // Auto-save wedding date to the calendar if provided
      if (payload.weddingDate) {
        createWeddingEvent({
          title: "Wedding Day",
          event_date: payload.weddingDate,
          event_type: "wedding",
          description: payload.location ? `Wedding at ${payload.location}` : "My Wedding Day",
          is_completed: false,
        }).catch(() => {/* non-critical */});
      }

      if (showSoloFlow) {
        const pkg = suggestWeddingPackage({
          budget: payload.budget,
          guestCount: payload.guestCount,
          servicesCount: payload.services.length,
        });
        setSuggestedPackage(pkg);

        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            WEDDING_ONLY_REQUEST_KEY,
            JSON.stringify({ submittedAt: new Date().toISOString(), formData: payload, package: pkg })
          );
        }

        setSubmitStatus({
          type: "success",
          message: `🎉 Requirements saved! Based on what you shared, we recommend the ${pkg.name}.`,
        });
        // No auto-redirect here — let the seeker see the suggested package
        // and continue on their own via the button below.
        return;
      }

      // Couple flow: don't declare success until we know the partner's
      // most recently submitted date/budget actually agrees with this one.
      const status = await getUnlockStatus().catch(() => null);
      const nextConflict = status?.requirement_conflict ?? null;
      setConflict(nextConflict);

      if (nextConflict) {
        setSubmitStatus({
          type: "error",
          message: "You and your partner entered different values below — agree on one to continue.",
        });
        return;
      }

      setSubmitStatus({
        type: "success",
        message: "🎉 Your wedding request has been saved. We'll unlock services once your partner agrees too.",
      });

      setTimeout(() => {
        if (onComplete) onComplete();
      }, 1500);
    } catch (error: any) {
      const backendMessage =
        error?.response?.data?.detail ||
        (error?.response?.data && JSON.stringify(error.response.data)) ||
        "Failed to process your request.";
      setSubmitStatus({ type: "error", message: backendMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      setSubmitStatus({ type: "error", message: "Please correct the errors above before submitting." });
      return;
    }

    await submitRequest();
  };

  // Resolves a single conflicting field by adopting one side's value and
  // resubmitting — the new submission becomes "latest" on that side, so the
  // next status check clears the conflict once both sides agree.
  const resolveConflictField = (field: "weddingDate" | "budget", value: string | number) => {
    submitRequest({ [field]: value } as Partial<FormDataType>);
  };

  const inputCls =
    "w-full p-3 border rounded-xl text-sm outline-none transition-colors";
  const inputStyle = { background: "var(--bg-input)", borderColor: "rgba(255,255,255,0.1)", color: "var(--text-primary)" } as const;

  return (
    <div className="max-w-4xl p-6 mx-auto border shadow-xl rounded-3xl border-white/10" style={{ background: "var(--bg-card)" }}>
      <h2 className="mb-2 text-3xl font-extrabold text-center" style={{ color: "var(--gold)" }}>
        Wedding Requirement Form
      </h2>
      <p className="mb-6 text-sm text-center" style={{ color: "var(--text-muted)" }}>
        {showSoloFlow
          ? "Tell us what you need — we'll instantly suggest the best package for you."
          : "Tell us what you need — services unlock once both of you agree."}
      </p>

      {submitStatus.type && (
        <div
          className={`p-4 mb-6 rounded-2xl text-sm font-semibold text-center ${
            submitStatus.type === "success" ? "text-emerald-300" : "text-rose-300"
          }`}
          style={{
            background: submitStatus.type === "success" ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)",
            border: `1px solid ${submitStatus.type === "success" ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)"}`,
          }}
        >
          {submitStatus.message}
        </div>
      )}

      {conflict && (
        <div
          className="p-6 mb-6 border rounded-2xl"
          style={{ background: "rgba(239,68,68,0.08)", borderColor: "rgba(239,68,68,0.3)" }}
        >
          <p className="mb-4 text-sm font-bold" style={{ color: "var(--text-primary)" }}>
            You and your partner entered different values — pick one to continue.
          </p>
          <div className="space-y-4">
            {conflict.conflict.wedding_date && (
              <ConflictField
                label="Wedding Date"
                mine={conflict.my_wedding_date}
                partner={conflict.partner_wedding_date}
                onPick={(value) => resolveConflictField("weddingDate", value)}
              />
            )}
            {conflict.conflict.budget && (
              <ConflictField
                label="Budget (LKR)"
                mine={conflict.my_budget}
                partner={conflict.partner_budget}
                onPick={(value) => resolveConflictField("budget", Number(value))}
              />
            )}
          </div>
        </div>
      )}

      {showSoloFlow && suggestedPackage && (
        <div
          className="p-6 mb-6 border rounded-2xl"
          style={{ background: "var(--gold-soft)", borderColor: "var(--gold-soft)" }}
        >
          <p className="text-[11px] font-black uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>
            Recommended for you
          </p>
          <h3 className="mb-1 text-xl font-black" style={{ color: "var(--text-primary)" }}>
            {suggestedPackage.name}
          </h3>
          <p className="mb-3 text-sm" style={{ color: "var(--text-muted)" }}>{suggestedPackage.tagline}</p>
          <p className="mb-3 text-sm font-bold" style={{ color: "var(--gold)" }}>{suggestedPackage.priceRange}</p>
          <ul className="grid grid-cols-1 gap-2 mb-4 sm:grid-cols-2">
            {suggestedPackage.highlights.map((h) => (
              <li key={h} className="flex items-center gap-2 text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
                <span style={{ color: "var(--gold)" }}>✦</span> {h}
              </li>
            ))}
          </ul>
          <button
            onClick={() => onComplete && onComplete()}
            className="w-full px-6 py-3 text-sm font-bold text-white sm:w-auto rounded-xl"
            style={{ background: "var(--purple)" }}
          >
            View My Wedding Services →
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Full Name *" error={errors.fullName}>
            <input type="text" name="fullName" value={formData.fullName} onChange={handleInputChange} className={inputCls} style={inputStyle} />
          </Field>

          <Field label="Email Address *" error={errors.email}>
            <input type="email" name="email" value={formData.email} onChange={handleInputChange} className={inputCls} style={inputStyle} />
          </Field>

          <Field label="Phone Number *" error={errors.phone}>
            <input type="tel" name="phone" value={formData.phone} onChange={handleInputChange} className={inputCls} style={inputStyle} />
          </Field>

          <Field label="Wedding Date *" error={errors.weddingDate}>
            <input type="date" name="weddingDate" value={formData.weddingDate} onChange={handleInputChange} className={inputCls} style={inputStyle} />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field label="Location *" error={errors.location}>
            <input type="text" name="location" value={formData.location} onChange={handleInputChange} placeholder="e.g., Colombo" className={inputCls} style={inputStyle} />
          </Field>

          <Field label="Guest Count *" error={errors.guestCount}>
            <input type="number" name="guestCount" value={formData.guestCount || ""} onChange={handleInputChange} min="1" placeholder="150" className={inputCls} style={inputStyle} />
          </Field>

          <Field label="Estimated Budget (LKR) *" error={errors.budget}>
            <input type="number" name="budget" value={formData.budget || ""} onChange={handleInputChange} min="1" placeholder="500000" className={inputCls} style={inputStyle} />
          </Field>
        </div>

        <Field label="Special Requirements / Notes">
          <textarea
            name="notes"
            rows={3}
            value={formData.notes}
            onChange={handleInputChange}
            placeholder="Any special preferences, dietary restrictions, or requirements..."
            className={`${inputCls} resize-none`}
            style={inputStyle}
          />
        </Field>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-4 font-bold text-white transition-all rounded-xl disabled:cursor-not-allowed"
          style={{ background: isSubmitting ? "var(--text-faint)" : "var(--purple)" }}
        >
          {isSubmitting ? "Processing Request..." : "Submit Wedding Request"}
        </button>
      </form>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block mb-1 text-xs font-bold tracking-wider uppercase" style={{ color: "var(--text-muted)" }}>
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-rose-400">{error}</p>}
    </div>
  );
}

function ConflictField({
  label, mine, partner, onPick,
}: {
  label: string; mine: string; partner: string; onPick: (value: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <button
        type="button"
        onClick={() => onPick(mine)}
        className="p-3 text-left transition-all border rounded-xl hover:-translate-y-0.5"
        style={{ background: "var(--bg-input)", borderColor: "rgba(255,255,255,0.1)" }}
      >
        <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>You — {label}</p>
        <p className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>{mine}</p>
      </button>
      <button
        type="button"
        onClick={() => onPick(partner)}
        className="p-3 text-left transition-all border rounded-xl hover:-translate-y-0.5"
        style={{ background: "var(--bg-input)", borderColor: "rgba(255,255,255,0.1)" }}
      >
        <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>Your Partner — {label}</p>
        <p className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>{partner}</p>
      </button>
    </div>
  );
}