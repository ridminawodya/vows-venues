"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Heart, Sparkles, ArrowRight } from "lucide-react";

import { useAppState } from "./AppStateContext";

/**
 * DISABLED — this used to show right after sign-in, before the seeker saw
 * any dashboard content, asking whether they're here for matchmaking or
 * purely for wedding planning services.
 *
 * The picker is now switched off: AppStateContext defaults serviceMode to
 * "wedding_only" for everyone, so this component always renders nothing.
 * Left in place (rather than deleted) so it can be re-enabled later by
 * restoring the early-return condition below.
 */
export default function ServiceModeGate() {
  const router = useRouter();
  const { serviceMode, isServiceModeReady, chooseServiceMode } = useAppState();

  // Modal permanently disabled — every seeker defaults to "wedding_only",
  // so this never has anything to render.
  return null;

  // --- Original picker logic (unreachable, kept for reference) ---
  // eslint-disable-next-line no-unreachable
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
        className="w-full max-w-2xl overflow-hidden border shadow-2xl rounded-3xl border-white/20"
        style={{ background: "var(--bg-alert-grad)" }}
      >
        <div className="px-8 pt-8 pb-6 text-center border-b border-white/15">
          <p className="text-[11px] font-black uppercase tracking-[0.25em] mb-2" style={{ color: "var(--gold)" }}>
            Welcome to Vows &amp; Venues
          </p>
          <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>
            What would you like to do?
          </h2>
          <p className="mt-2 text-sm" style={{ color: "var(--text-muted)" }}>
            Choose how you'd like to use your account — you can always ask our support team to change this later.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
          <button
            onClick={() => handleChoose("matchmaking")}
            className="flex flex-col gap-4 p-6 text-left transition-all duration-200 border cursor-pointer group rounded-2xl hover:-translate-y-1"
            style={{ background: "rgba(255, 255, 255, 0.06)", borderColor: "rgba(255,192,219,0.28)" }}
          >
            <div className="flex items-center justify-center w-12 h-12 rounded-xl" style={{ background: "var(--gold-soft)" }}>
              <Heart className="w-6 h-6" style={{ color: "var(--gold)" }} />
            </div>
            <div>
              <h3 className="mb-1 text-base font-black" style={{ color: "var(--text-primary)" }}>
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
            className="flex flex-col gap-4 p-6 text-left transition-all duration-200 border cursor-pointer group rounded-2xl hover:-translate-y-1"
            style={{ background: "rgba(255, 255, 255, 0.06)", borderColor: "rgba(255,192,219,0.28)" }}
          >
            <div className="flex items-center justify-center w-12 h-12 rounded-xl" style={{ background: "rgba(107,33,168,0.18)" }}>
              <Sparkles className="w-6 h-6" style={{ color: "var(--purple-light)" }} />
            </div>
            <div>
              <h3 className="mb-1 text-base font-black" style={{ color: "var(--text-primary)" }}>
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