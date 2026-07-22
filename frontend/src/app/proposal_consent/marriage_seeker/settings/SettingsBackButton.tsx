"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function SettingsBackButton() {
  return (
    <Link
      href="/proposal_consent/marriage_seeker/settings"
      aria-label="Back to Settings"
      className="group fixed bottom-6 right-6 z-40 inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1.5 rounded-full shadow-lg transition-all duration-200 hover:pl-1 hover:pr-3.5 hover:shadow-xl"
      style={{ background: "var(--gold-soft)", border: "1px solid var(--gold)" }}
    >
      <span className="w-5 h-5 rounded-full flex items-center justify-center transition-transform duration-200 group-hover:-translate-x-0.5" style={{ background: "var(--gold)" }}>
        <ArrowLeft className="w-3 h-3 text-white" strokeWidth={2.5} />
      </span>
      <span className="text-[11px] font-black uppercase tracking-wider" style={{ color: "var(--gold)" }}>Back to Settings</span>
    </Link>
  );
}
