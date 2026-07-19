"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Lock, CheckCircle2, Clock, Sparkles, ArrowRight } from "lucide-react";

import DashboardShell from "../../DashboardShell";
import { useAppState } from "../../AppStateContext";
import {
  getServiceCategories,
  getUnlockStatus,
  giveServiceConsent,
  suggestWeddingPackage,
  ServiceCategory,
  SuggestedPackage,
  UnlockStatus,
} from "../lib/weddingApi";
import { WEDDING_ONLY_REQUEST_KEY } from "./WeddingServicesForm";
import PartnerCard from "./PartnerCard";

interface SoloRequestRecord {
  submittedAt: string;
  formData: {
    budget: number;
    guestCount: number;
    services: string[];
    weddingDate?: string;
    location?: string;
  };
  package: SuggestedPackage;
}

export default function WeddingServicesPage() {
  const { serviceMode } = useAppState();
  const isWeddingOnly = serviceMode === "wedding_only";

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [status, setStatus] = useState<UnlockStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [consenting, setConsenting] = useState(false);
  const [soloRequest, setSoloRequest] = useState<SoloRequestRecord | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const cats = await getServiceCategories();
      setCategories(cats);

      if (isWeddingOnly) {
        // Wedding-only seekers unlock the moment they submit their
        // requirement form — no partner/couple consent involved.
        if (typeof window !== "undefined") {
          const stored = window.localStorage.getItem(WEDDING_ONLY_REQUEST_KEY);
          if (stored) {
            try {
              setSoloRequest(JSON.parse(stored));
            } catch {
              setSoloRequest(null);
            }
          }
        }
      } else {
        const unlock = await getUnlockStatus();
        setStatus(unlock);
      }
    } catch (err) {
      console.error("Failed to load wedding services", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isWeddingOnly]);

  const handleConsent = async () => {
    setConsenting(true);
    try {
      await giveServiceConsent();
      await loadData();
    } catch (err) {
      console.error("Failed to record consent", err);
    } finally {
      setConsenting(false);
    }
  };

  const isUnlocked = isWeddingOnly ? !!soloRequest : !!status?.is_unlocked;

  return (
    <DashboardShell>
      <div className="rounded-3xl p-6 border border-white/10" style={{ background: "var(--bg-card)" }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
            <Sparkles className="w-5 h-5" style={{ color: "var(--gold)" }} />
          </div>
          <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>Wedding Services</h2>
        </div>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          Unlock exclusive wedding services to make your journey easier.
        </p>
      </div>

      <PartnerCard />

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl animate-pulse" style={{ background: "var(--bg-card)" }} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className={`relative rounded-2xl p-5 border flex flex-col items-center justify-center text-center gap-2 transition-all ${
                isUnlocked ? "hover:-translate-y-0.5 cursor-pointer" : "opacity-80"
              }`}
              style={{
                background: "var(--bg-card)",
                borderColor: isUnlocked ? "var(--gold-soft)" : "rgba(255,255,255,0.08)",
              }}
            >
              {!isUnlocked && (
                <div className="absolute top-3 right-3">
                  <Lock className="w-3.5 h-3.5" style={{ color: "var(--text-faint)" }} />
                </div>
              )}
              <span className="text-3xl">{cat.icon}</span>
              <span className="text-xs font-bold" style={{ color: "var(--text-primary)" }}>{cat.label}</span>
            </div>
          ))}
        </div>
      )}

      {!isUnlocked && (
        <div
          className="rounded-2xl p-5 border flex flex-col sm:flex-row items-center justify-between gap-4"
          style={{ background: "var(--gold-soft)", borderColor: "var(--gold-soft)" }}
        >
          {isWeddingOnly ? (
            <>
              <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                Submit your wedding requirements and we'll instantly suggest the best package for you.
              </p>
              <Link
                href="/proposal_consent/marriage_seeker/wedding-services/request"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white shrink-0"
                style={{ background: "var(--purple)" }}
              >
                Fill Wedding Requirement Form <ArrowRight className="w-4 h-4" />
              </Link>
            </>
          ) : !status?.has_couple ? (
            <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
              {status?.message ?? "You need a matched partner before Wedding Services can unlock."}
            </p>
          ) : !status?.has_submitted_request ? (
            <>
              <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                Submit your wedding requirements to start unlocking these services.
              </p>
              <Link
                href="/proposal_consent/marriage_seeker/wedding-services/request"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white shrink-0"
                style={{ background: "var(--purple)" }}
              >
                Fill Wedding Requirement Form <ArrowRight className="w-4 h-4" />
              </Link>
            </>
          ) : status?.my_consent && !status?.partner_consent ? (
            <p className="text-sm font-semibold flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
              <Clock className="w-4 h-4" style={{ color: "var(--gold)" }} />
              Waiting for {status.partner_name || "your partner"} to agree too — services unlock once you both consent.
            </p>
          ) : !status?.my_consent ? (
            <>
              <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                {status.partner_name || "Your partner"} submitted a wedding requirement form. Agree to unlock services together.
              </p>
              <button
                onClick={handleConsent}
                disabled={consenting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white shrink-0 disabled:opacity-60"
                style={{ background: "var(--purple)" }}
              >
                {consenting ? "Confirming..." : "I Agree — Unlock Together"}
              </button>
            </>
          ) : (
            <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
              Almost there — finalizing your unlock.
            </p>
          )}
        </div>
      )}

      {isUnlocked && isWeddingOnly && soloRequest && (
        <div
          className="rounded-2xl p-6 border flex flex-col gap-4"
          style={{ background: "var(--gold-soft)", borderColor: "var(--gold-soft)" }}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" style={{ color: "var(--gold)" }} />
            <p className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
              Unlocked — here's the package we recommend for you
            </p>
          </div>
          <div>
            <h3 className="text-xl font-black mb-1" style={{ color: "var(--text-primary)" }}>
              {soloRequest.package.name}
            </h3>
            <p className="text-sm mb-2" style={{ color: "var(--text-muted)" }}>{soloRequest.package.tagline}</p>
            <p className="text-sm font-bold mb-3" style={{ color: "var(--gold)" }}>{soloRequest.package.priceRange}</p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {soloRequest.package.highlights.map((h) => (
                <li key={h} className="text-xs font-semibold flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
                  <span style={{ color: "var(--gold)" }}>✦</span> {h}
                </li>
              ))}
            </ul>
          </div>
          <Link
            href="/proposal_consent/marriage_seeker/wedding-services/request"
            className="inline-flex items-center gap-2 self-start px-4 py-2 rounded-xl text-xs font-bold"
            style={{ color: "var(--gold-light)" }}
          >
            Update my requirements
          </Link>
        </div>
      )}

      {isUnlocked && !isWeddingOnly && (
        <div
          className="rounded-2xl p-5 border flex items-center gap-3"
          style={{ background: "rgba(34,197,94,0.1)", borderColor: "rgba(34,197,94,0.3)" }}
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <p className="text-sm font-semibold text-emerald-300">
            Unlocked! You and {status?.partner_name} both agreed — browse and book any service above.
          </p>
        </div>
      )}
    </DashboardShell>
  );
}
