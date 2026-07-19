"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Heart, Sparkles, ArrowRight } from "lucide-react";

import { useAppState } from "./AppStateContext";

/**
 * Shown right after sign-in, before the seeker sees any dashboard content.
 * Asks whether they're here for matchmaking (find a partner, then plan the
 * wedding together) or purely for wedding planning services (they already
 * have a partner / date and just need vendors, venues, packages, etc).
 *
 * The choice drives:
 *  - which sidebar items are visible (DashboardShell)
 *  - where "wedding only" seekers land (straight into the requirement form)
 *  - how the Wedding Services unlock logic behaves (no partner-consent step
 *    for wedding-only seekers — filling the form immediately unlocks and
 *    surfaces a suggested package)
 */
export default function ServiceModeGate() {
  const router = useRouter();
  const { serviceMode, isServiceModeReady, chooseServiceMode } = useAppState();

  if (!isServiceModeReady || serviceMode !== null) return null;

  const handleChoose = (mode: "matchmaking" | "wedding_only") => {
    chooseServiceMode(mode);
    if (mode === "wedding_only") {
      router.push("/proposal_consent/marriage_seeker/wedding-services/request");
    } else {
      router.push("/proposal_consent/marriage_seeker");
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-[#220a1b]/60 backdrop-blur-[6px] animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl rounded-3xl border border-white/20 shadow-2xl overflow-hidden"
        style={{ background: "var(--bg-alert-grad)" }}
      >
        <div className="px-8 pt-8 pb-6 text-center border-b border-white/15">
          <p className="text-[11px] font-black uppercase tracking-[0.25em] mb-2" style={{ color: "var(--gold)" }}>
            Welcome to Vows &amp; Venues
          </p>
          <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>
            What would you like to do?
          </h2>
          <p className="text-sm mt-2" style={{ color: "var(--text-muted)" }}>
            Choose how you'd like to use your account — you can always ask our support team to change this later.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-6">
          <button
            onClick={() => handleChoose("matchmaking")}
            className="group text-left rounded-2xl border p-6 flex flex-col gap-4 transition-all duration-200 hover:-translate-y-1 cursor-pointer"
            style={{ background: "rgba(255, 255, 255, 0.06)", borderColor: "rgba(255,192,219,0.28)" }}
          >
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
              <Heart className="w-6 h-6" style={{ color: "var(--gold)" }} />
            </div>
            <div>
              <h3 className="text-base font-black mb-1" style={{ color: "var(--text-primary)" }}>
                Find My Match
              </h3>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Browse profiles, send proposals, chat once matched, and plan the wedding together once you're a couple.
              </p>
            </div>
            <span
              className="inline-flex items-center gap-1.5 text-xs font-bold mt-auto"
              style={{ color: "var(--gold-light)" }}
            >
              Start matchmaking <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </span>
          </button>

          <button
            onClick={() => handleChoose("wedding_only")}
            className="group text-left rounded-2xl border p-6 flex flex-col gap-4 transition-all duration-200 hover:-translate-y-1 cursor-pointer"
            style={{ background: "rgba(255, 255, 255, 0.06)", borderColor: "rgba(255,192,219,0.28)" }}
          >
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: "rgba(107,33,168,0.18)" }}>
              <Sparkles className="w-6 h-6" style={{ color: "var(--purple-light)" }} />
            </div>
            <div>
              <h3 className="text-base font-black mb-1" style={{ color: "var(--text-primary)" }}>
                Wedding Planning Only
              </h3>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Already have your partner? Skip matchmaking and go straight to venues, vendors, and packages tailored to you.
              </p>
            </div>
            <span
              className="inline-flex items-center gap-1.5 text-xs font-bold mt-auto"
              style={{ color: "var(--purple-light)" }}
            >
              Plan my wedding <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
