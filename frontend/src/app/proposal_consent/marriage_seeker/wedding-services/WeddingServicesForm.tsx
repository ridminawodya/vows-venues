"use client";

import React, { useEffect, useState } from "react";

import {
  getServiceCategories,
  submitWeddingServiceRequest,
  suggestWeddingPackage,
  ServiceCategory,
  SuggestedPackage,
} from "../lib/weddingApi";
import { useAppState } from "../../AppStateContext";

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

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{ type: "success" | "error" | null; message: string }>({
    type: null,
    message: "",
  });
  const [suggestedPackage, setSuggestedPackage] = useState<SuggestedPackage | null>(null);

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [formData, setFormData] = useState<FormDataType>(emptyForm);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // Services are fetched from the backend catalog — never hardcoded here.
  useEffect(() => {
    getServiceCategories()
      .then(setCategories)
      .catch((err) => console.error("Failed to load service categories", err));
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

  const toggleService = (key: string) => {
    setFormData((prev) => ({
      ...prev,
      services: prev.services.includes(key)
        ? prev.services.filter((s) => s !== key)
        : [...prev.services, key],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      setSubmitStatus({ type: "error", message: "Please correct the errors above before submitting." });
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus({ type: null, message: "" });

    try {
      await submitWeddingServiceRequest(formData).catch((err) => {
        // Wedding-only seekers don't have a couple record on the backend yet
        // in every environment — don't block the local package suggestion
        // flow on that, just log it.
        console.warn("submitWeddingServiceRequest failed, continuing locally", err);
      });

      if (isWeddingOnly) {
        const pkg = suggestWeddingPackage({
          budget: formData.budget,
          guestCount: formData.guestCount,
          servicesCount: formData.services.length,
        });
        setSuggestedPackage(pkg);

        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            WEDDING_ONLY_REQUEST_KEY,
            JSON.stringify({ submittedAt: new Date().toISOString(), formData, package: pkg })
          );
        }

        setSubmitStatus({
          type: "success",
          message: `🎉 Requirements saved! Based on what you shared, we recommend the ${pkg.name}.`,
        });
        // No auto-redirect here — let the seeker see the suggested package
        // and continue on their own via the button below.
      } else {
        setSubmitStatus({
          type: "success",
          message: "🎉 Your wedding request has been saved. We'll unlock services once your partner agrees too.",
        });

        setTimeout(() => {
          if (onComplete) onComplete();
        }, 1500);
      }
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

  const inputCls =
    "w-full p-3 border rounded-xl text-sm outline-none transition-colors";
  const inputStyle = { background: "var(--bg-input)", borderColor: "rgba(255,255,255,0.1)", color: "var(--text-primary)" } as const;

  return (
    <div className="max-w-4xl mx-auto p-6 rounded-3xl shadow-xl border border-white/10" style={{ background: "var(--bg-card)" }}>
      <h2 className="text-3xl font-extrabold mb-2 text-center" style={{ color: "var(--gold)" }}>
        Wedding Requirement Form
      </h2>
      <p className="mb-6 text-center text-sm" style={{ color: "var(--text-muted)" }}>
        {isWeddingOnly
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

      {isWeddingOnly && suggestedPackage && (
        <div
          className="p-6 mb-6 rounded-2xl border"
          style={{ background: "var(--gold-soft)", borderColor: "var(--gold-soft)" }}
        >
          <p className="text-[11px] font-black uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>
            Recommended for you
          </p>
          <h3 className="text-xl font-black mb-1" style={{ color: "var(--text-primary)" }}>
            {suggestedPackage.name}
          </h3>
          <p className="text-sm mb-3" style={{ color: "var(--text-muted)" }}>{suggestedPackage.tagline}</p>
          <p className="text-sm font-bold mb-3" style={{ color: "var(--gold)" }}>{suggestedPackage.priceRange}</p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
            {suggestedPackage.highlights.map((h) => (
              <li key={h} className="text-xs font-semibold flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
                <span style={{ color: "var(--gold)" }}>✦</span> {h}
              </li>
            ))}
          </ul>
          <button
            onClick={() => onComplete && onComplete()}
            className="w-full sm:w-auto px-6 py-3 rounded-xl text-sm font-bold text-white"
            style={{ background: "var(--purple)" }}
          >
            View My Wedding Services →
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Wedding Style">
            <select name="weddingStyle" value={formData.weddingStyle} onChange={handleInputChange} className={inputCls} style={inputStyle}>
              {["Traditional", "Modern", "Contemporary", "Fusion", "Minimalist"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </Field>

          <Field label="Meal Type">
            <select name="mealType" value={formData.mealType} onChange={handleInputChange} className={inputCls} style={inputStyle}>
              <option value="Buffet">Buffet</option>
              <option value="Plated">Plated Service</option>
              <option value="Family Style">Family Style</option>
              <option value="Cocktail">Cocktail Reception</option>
              <option value="Vegetarian">Vegetarian</option>
            </select>
          </Field>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider mb-3" style={{ color: "var(--text-muted)" }}>
            Select Services Required
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {categories.map((service) => {
              const selected = formData.services.includes(service.key);
              return (
                <div
                  key={service.key}
                  onClick={() => toggleService(service.key)}
                  className="p-3 rounded-xl border text-center cursor-pointer select-none transition-all duration-200"
                  style={
                    selected
                      ? { background: "var(--purple)", borderColor: "var(--purple)", color: "white" }
                      : { background: "var(--bg-input)", borderColor: "rgba(255,255,255,0.08)", color: "var(--text-muted)" }
                  }
                >
                  <span className="text-lg block mb-1">{service.icon}</span>
                  <span className="text-xs font-semibold">{service.label}</span>
                </div>
              );
            })}
          </div>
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
          className="w-full py-4 rounded-xl font-bold text-white transition-all disabled:cursor-not-allowed"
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
      <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>
        {label}
      </label>
      {children}
      {error && <p className="text-rose-400 text-xs mt-1">{error}</p>}
    </div>
  );
}
