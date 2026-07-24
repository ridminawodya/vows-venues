"use client";

import { Star } from "lucide-react";

import TestimonialPanel from "../TestimonialPanel";
import SettingsBackButton from "../SettingsBackButton";

export default function TestimonialSettingsPage() {
  return (
    <>
      <SettingsBackButton />
      <div className="rounded-3xl p-6 border border-white/10" style={{ background: "var(--bg-card)" }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
            <Star className="w-5 h-5" style={{ color: "var(--gold)" }} />
          </div>
          <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>Share Your Story</h2>
        </div>
        <p className="text-base" style={{ color: "var(--text-muted)" }}>
          Leave a review of your experience — approved reviews are shown on our homepage.
        </p>
      </div>

      <div className="mt-6 rounded-2xl border border-white/10" style={{ background: "var(--bg-card)" }}>
        <TestimonialPanel />
      </div>
    </>
  );
}
