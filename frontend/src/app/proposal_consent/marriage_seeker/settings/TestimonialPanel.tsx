"use client";

import { useEffect, useState } from "react";
import { Star, Loader2 } from "lucide-react";

import {
  listMyTestimonials,
  submitTestimonial,
  Testimonial,
} from "../lib/weddingApi";

const STATUS_LABEL: Record<Testimonial["status"], string> = {
  pending: "Awaiting review",
  approved: "Live on homepage",
  rejected: "Not approved",
};
const STATUS_COLOR: Record<Testimonial["status"], string> = {
  pending: "var(--gold)",
  approved: "#4ade80",
  rejected: "#f87171",
};

function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" onClick={() => onChange(n)} className="p-0.5">
          <Star
            className="w-6 h-6 transition-colors"
            style={{ color: n <= value ? "var(--gold)" : "var(--text-faint)" }}
            fill={n <= value ? "var(--gold)" : "none"}
          />
        </button>
      ))}
    </div>
  );
}

export default function TestimonialPanel() {
  const [loading, setLoading] = useState(true);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      setTestimonials(await listMyTestimonials());
    } catch (err) {
      console.error("Failed to load testimonials", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async () => {
    if (!reviewText.trim()) {
      setError("Please write a few words about your experience.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const created = await submitTestimonial(rating, reviewText.trim());
      setTestimonials((prev) => [created, ...prev]);
      setReviewText("");
      setRating(5);
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.response?.data?.[0] || "Couldn't submit your review. You need a confirmed partner first.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <p className="p-6 text-base" style={{ color: "var(--text-muted)" }}>Loading...</p>;
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <p className="mb-3 text-sm font-black uppercase tracking-wider" style={{ color: "var(--text-faint)" }}>
          Share your story
        </p>
        <p className="mb-4 text-base" style={{ color: "var(--text-muted)" }}>
          Tell other couples about your experience. Approved reviews appear on the Vows &amp; Venues homepage.
        </p>

        <div className="space-y-3">
          <StarPicker value={rating} onChange={setRating} />
          <textarea
            placeholder="How was your journey with us?"
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            rows={4}
            className="w-full px-3 py-2.5 rounded-xl text-base border border-white/10 outline-none resize-none"
            style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
          />
          {error && <p className="text-sm font-bold" style={{ color: "var(--danger, #f87171)" }}>{error}</p>}
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50"
            style={{ background: "var(--purple)", color: "white" }}
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Submit Review
          </button>
        </div>
      </div>

      {testimonials.length > 0 && (
        <div className="pt-4 border-t border-white/10 space-y-2">
          <p className="mb-1 text-sm font-black uppercase tracking-wider" style={{ color: "var(--text-faint)" }}>
            Your reviews
          </p>
          {testimonials.map((t) => (
            <div key={t.id} className="p-3.5 rounded-xl border border-white/10" style={{ background: "var(--bg-input)" }}>
              <div className="flex items-center justify-between gap-3 mb-1.5">
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className="w-3.5 h-3.5" style={{ color: n <= t.rating ? "var(--gold)" : "var(--text-faint)" }} fill={n <= t.rating ? "var(--gold)" : "none"} />
                  ))}
                </div>
                <span className="text-[11px] uppercase font-black" style={{ color: STATUS_COLOR[t.status] }}>
                  {STATUS_LABEL[t.status]}
                </span>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>{t.review_text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
