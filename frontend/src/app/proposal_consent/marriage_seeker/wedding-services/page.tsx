"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Lock, CheckCircle2, Clock, Sparkles, ArrowRight, AlertTriangle, Heart } from "lucide-react";

import { useAppState } from "../../AppStateContext";
import {
  getServiceCategories,
  getUnlockStatus,
  giveServiceConsent,
  suggestWeddingPackage,
  getServicePreferences,
  setServicePreference,
  ServiceCategory,
  SuggestedPackage,
  UnlockStatus,
  Choices,
  ServicePreferenceEntry,
  ServicePreferenceMap,
} from "../lib/weddingApi";
import { WEDDING_ONLY_REQUEST_KEY } from "./WeddingServicesForm";
import PartnerCard from "./PartnerCard";

/* ------------------------------------------------------------------ */
/*  Per-card preference matching (NEW)                                 */
/*  Both partners pick preferences inside a card's form.               */
/*    different choices -> conflict (locked, red flag)                 */
/*    same choices      -> matched (unlocked -> search vendors)        */
/* ------------------------------------------------------------------ */

type Field = { key: string; label: string; options: string[] };
type Pref = ServicePreferenceEntry;
type PrefMap = ServicePreferenceMap;
type CardStatus = "locked" | "conflict" | "matched";

/* Form fields per service, keyed by a normalized label.
   Any category that isn't listed falls back to DEFAULT_FIELDS,
   so every card still gets a working form. Edit these freely. */
const SERVICE_FIELDS: Record<string, Field[]> = {
  dowryplanning: [
    { key: "budget", label: "Budget range", options: ["Under 500k", "500k–1M", "1M–2M", "Above 2M"] },
    { key: "type", label: "Type", options: ["Cash", "Property", "Mixed"] },
  ],
  hotelbooking: [
    { key: "district", label: "District", options: ["Colombo", "Kandy", "Galle", "Negombo"] },
    { key: "rating", label: "Star rating", options: ["3 Star", "4 Star", "5 Star"] },
  ],
  photography: [
    { key: "style", label: "Style", options: ["Candid", "Traditional", "Cinematic"] },
    { key: "package", label: "Package", options: ["Photo only", "Photo + Video"] },
  ],
  catering: [
    { key: "cuisine", label: "Cuisine", options: ["Sri Lankan", "Indian", "Chinese", "Mixed"] },
    { key: "service", label: "Service style", options: ["Buffet", "Plated"] },
  ],
  transport: [
    { key: "vehicle", label: "Vehicle", options: ["Luxury Car", "Vintage Car", "Van", "Limousine"] },
    { key: "count", label: "Vehicles", options: ["1", "2", "3+"] },
  ],
  decorations: [
    { key: "theme", label: "Theme", options: ["Floral", "Modern", "Traditional", "Rustic"] },
    { key: "color", label: "Colour", options: ["Pink", "Gold", "White", "Red"] },
  ],
  musicdj: [
    { key: "type", label: "Type", options: ["DJ", "Live Band", "Both"] },
    { key: "genre", label: "Genre", options: ["Pop", "Traditional", "Mixed"] },
  ],
  cake: [
    { key: "flavor", label: "Flavour", options: ["Chocolate", "Vanilla", "Fruit", "Red Velvet"] },
    { key: "tiers", label: "Tiers", options: ["1", "2", "3", "4+"] },
  ],
  weddingdress: [
    { key: "style", label: "Style", options: ["Ball Gown", "Mermaid", "A-Line", "Saree"] },
    { key: "color", label: "Colour", options: ["White", "Ivory", "Red", "Gold"] },
  ],
  jewellery: [
    { key: "metal", label: "Metal", options: ["Gold", "Platinum", "White Gold"] },
    { key: "budget", label: "Budget", options: ["Under 200k", "200k–500k", "Above 500k"] },
  ],
  invitations: [
    { key: "style", label: "Style", options: ["Digital", "Printed", "Both"] },
    { key: "qty", label: "Quantity", options: ["Under 100", "100–300", "300+"] },
  ],
};

const DEFAULT_FIELDS: Field[] = [
  { key: "budget", label: "Budget range", options: ["Low", "Medium", "High"] },
  { key: "priority", label: "Priority", options: ["Nice to have", "Important", "Must have"] },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const fieldsFor = (label: string): Field[] => SERVICE_FIELDS[norm(label)] ?? DEFAULT_FIELDS;

function getCardStatus(label: string, pref?: Pref): CardStatus {
  const fields = fieldsFor(label);
  const you = pref?.you || {};
  const partner = pref?.partner || {};
  const bothDone = fields.every((f) => you[f.key] && partner[f.key]);
  if (!bothDone) return "locked";
  return fields.every((f) => you[f.key] === partner[f.key]) ? "matched" : "conflict";
}

function CardBadge({ status }: { status: CardStatus }) {
  if (status === "matched")
    return (
      <span className="absolute top-3 right-3 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
            style={{ background: "rgba(34,197,94,0.15)", color: "#4ade80" }}>
        <CheckCircle2 className="w-3 h-3" /> Unlocked
      </span>
    );
  if (status === "conflict")
    return (
      <span className="absolute top-3 right-3 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
            style={{ background: "rgba(239,68,68,0.15)", color: "#f87171" }}>
        <AlertTriangle className="w-3 h-3" /> Conflict
      </span>
    );
  return (
    <span className="absolute top-3 right-3">
      <Lock className="w-3.5 h-3.5" style={{ color: "var(--text-faint)" }} />
    </span>
  );
}

/* The pop-up form for one service, styled with your theme variables.
   Only "You" is editable — "Your partner" reflects what the real partner
   account saved on the backend, so it's read-only here. */
function PreferenceModal({ category, pref, onSave, onClose, error }: {
  category: ServiceCategory;
  pref?: Pref;
  onSave: (id: string, choices: Choices) => void;
  onClose: () => void;
  error?: string | null;
}) {
  const fields = fieldsFor(category.label);
  const you = pref?.you || {};
  const partner = pref?.partner || {};
  const status = getCardStatus(category.label, pref);

  const setYou = (key: string, value: string) => {
    onSave(String(category.id), { ...you, [key]: value });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
         style={{ background: "rgba(0,0,0,0.6)" }} onClick={onClose}>
      <div className="w-full max-w-2xl overflow-y-auto border max-h-[90vh] rounded-3xl p-6"
           style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.1)" }}
           onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="flex items-center gap-2 text-xl font-black" style={{ color: "var(--text-primary)" }}>
            <span className="text-2xl">{category.icon}</span> {category.label}
          </h2>
          <button onClick={onClose} className="p-1 rounded-full" style={{ color: "var(--text-muted)" }}>✕</button>
        </div>

        {error && (
          <div className="flex items-center gap-2 px-3 py-2 mb-4 text-xs font-semibold rounded-lg"
               style={{ background: "rgba(239,68,68,0.1)", color: "#f87171" }}>
            <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="p-4 border rounded-2xl" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
            <h3 className="mb-3 text-xs font-bold tracking-wide uppercase" style={{ color: "var(--gold)" }}>
              You
            </h3>
            {fields.map((f) => (
              <label key={f.key} className="block mb-3">
                <span className="block mb-1 text-xs font-medium" style={{ color: "var(--text-muted)" }}>{f.label}</span>
                <select
                  value={you[f.key] || ""}
                  onChange={(e) => setYou(f.key, e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none"
                  style={{ background: "var(--bg-card)", color: "var(--text-primary)", borderColor: "rgba(255,255,255,0.15)" }}
                >
                  <option value="">Select…</option>
                  {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </label>
            ))}
          </div>

          <div className="p-4 border rounded-2xl" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
            <h3 className="mb-3 text-xs font-bold tracking-wide uppercase" style={{ color: "var(--gold)" }}>
              Your partner
            </h3>
            {fields.map((f) => (
              <div key={f.key} className="block mb-3">
                <span className="block mb-1 text-xs font-medium" style={{ color: "var(--text-muted)" }}>{f.label}</span>
                <div
                  className="w-full px-3 py-2 text-sm border rounded-lg"
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    color: partner[f.key] ? "var(--text-primary)" : "var(--text-faint)",
                    borderColor: "rgba(255,255,255,0.15)",
                  }}
                >
                  {partner[f.key] || "Not chosen yet"}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Per-field agree / conflict feedback */}
        <div className="mt-4 space-y-1">
          {fields.map((f) => {
            const a = you[f.key]; const b = partner[f.key];
            if (!a || !b) return null;
            const same = a === b;
            return (
              <div key={f.key} className="flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-semibold"
                   style={{ background: same ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)", color: same ? "#4ade80" : "#f87171" }}>
                <span>{f.label}</span>
                <span>{same ? "✓ Agree" : `✗ ${a} vs ${b}`}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-5">
          {status === "locked" && (
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              Both partners must choose every option to unlock this service.
            </p>
          )}
          {status === "conflict" && (
            <p className="flex items-center gap-2 text-sm font-semibold" style={{ color: "#f87171" }}>
              <AlertTriangle className="w-4 h-4" /> Your choices don&apos;t match yet — adjust the red options to unlock.
            </p>
          )}
          {status === "matched" && (
            <button onClick={onClose}
              className="flex items-center justify-center w-full gap-2 py-3 text-sm font-bold text-white rounded-xl"
              style={{ background: "var(--purple)" }}>
              <CheckCircle2 className="w-4 h-4" /> Unlocked — Search {category.label} vendors
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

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

  // NEW: per-card preferences + which card's form is open
  const [prefs, setPrefs] = useState<PrefMap>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cats, unlock] = await Promise.all([getServiceCategories(), getUnlockStatus()]);
      setCategories(cats);
      setStatus(unlock);

      if (unlock.has_couple) {
        const prefsMap = await getServicePreferences();
        setPrefs(prefsMap);
      } else if (isWeddingOnly && typeof window !== "undefined") {
        const stored = window.localStorage.getItem(WEDDING_ONLY_REQUEST_KEY);
        if (stored) {
          try {
            setSoloRequest(JSON.parse(stored));
          } catch {
            setSoloRequest(null);
          }
        }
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

  const handleSavePreference = async (categoryId: string, choices: Choices) => {
    // Preference matching needs a confirmed couple on the backend — fail fast
    // with a clear message instead of letting the request 400.
    if (!status?.has_couple) {
      setSaveError("You need a matched, confirmed partner before you can set preferences here.");
      return;
    }
    // Optimistic update so the "You" select doesn't lag while the request is in flight.
    setPrefs((p) => ({ ...p, [categoryId]: { ...p[categoryId], you: choices } }));
    setSaveError(null);
    try {
      const res = await setServicePreference(categoryId, choices);
      // Only take "partner" from the response — if two fields are changed in
      // quick succession, an older request's response could otherwise arrive
      // after a newer one and wipe out the field that was just picked.
      setPrefs((p) => ({
        ...p,
        [categoryId]: { ...p[categoryId], partner: res.partner ?? undefined },
      }));
    } catch (err: any) {
      console.error("Failed to save service preference", err);
      setSaveError(err?.response?.data?.detail || "Could not save your choice. Please try again.");
    }
  };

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

  const isUnlocked = status?.has_couple ? !!status?.is_unlocked : !!soloRequest;

  // NEW: status per card + counters
  const cardStatuses = useMemo(() => {
    const map: Record<string, CardStatus> = {};
    categories.forEach((c) => { map[String(c.id)] = getCardStatus(c.label, prefs[String(c.id)]); });
    return map;
  }, [categories, prefs]);

  const matchedCount = Object.values(cardStatuses).filter((s) => s === "matched").length;
  const conflictCount = Object.values(cardStatuses).filter((s) => s === "conflict").length;

  const openCategory = categories.find((c) => String(c.id) === openId) || null;

  return (
    <>
      <div className="p-6 border rounded-3xl border-white/10" style={{ background: "var(--bg-card)" }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl" style={{ background: "var(--gold-soft)" }}>
            <Sparkles className="w-5 h-5" style={{ color: "var(--gold)" }} />
          </div>
          <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>Wedding Services</h2>
        </div>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          Both partners pick their preferences on each service. Agree and it unlocks.
        </p>
      </div>

      <PartnerCard />

      {/* Progress bar (NEW) */}
      {!loading && categories.length > 0 && (
        <div className="p-4 border rounded-2xl border-white/10" style={{ background: "var(--bg-card)" }}>
          <div className="flex items-center justify-between mb-2 text-sm font-semibold">
            <span style={{ color: "var(--text-muted)" }}>{matchedCount} of {categories.length} services unlocked</span>
            {conflictCount > 0 && (
              <span className="flex items-center gap-1" style={{ color: "#f87171" }}>
                <AlertTriangle className="w-4 h-4" /> {conflictCount} conflict{conflictCount > 1 ? "s" : ""} to resolve
              </span>
            )}
          </div>
          <div className="h-2 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.08)" }}>
            <div className="h-full transition-all rounded-full"
                 style={{ width: `${(matchedCount / categories.length) * 100}%`, background: "var(--gold)" }} />
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl animate-pulse" style={{ background: "var(--bg-card)" }} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {isWeddingOnly && (
            <Link
              href="/matchmaking/profile-form"
              className="relative flex flex-col items-center justify-center gap-2 p-5 text-center transition-all border rounded-2xl hover:-translate-y-0.5 focus:outline-none"
              style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.08)" }}
            >
              <Heart className="w-7 h-7" style={{ color: "var(--gold)" }} />
              <span className="text-xs font-bold" style={{ color: "var(--text-primary)" }}>Find Your Partner</span>
            </Link>
          )}
          {categories.map((cat) => {
            const cardStatus = cardStatuses[String(cat.id)];
            const ring =
              cardStatus === "matched" ? "rgba(34,197,94,0.5)"
              : cardStatus === "conflict" ? "rgba(239,68,68,0.5)"
              : "rgba(255,255,255,0.08)";
            return (
              <button
                key={cat.id}
                onClick={() => { setOpenId(String(cat.id)); setSaveError(null); }}
                className="relative flex flex-col items-center justify-center gap-2 p-5 text-center transition-all border rounded-2xl hover:-translate-y-0.5 focus:outline-none"
                style={{ background: "var(--bg-card)", borderColor: ring }}
              >
                <CardBadge status={cardStatus} />
                <span className="text-3xl">{cat.icon}</span>
                <span className="text-xs font-bold" style={{ color: "var(--text-primary)" }}>{cat.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Search vendors CTA (NEW) — enabled once at least one service is unlocked */}
      {!loading && categories.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-4 p-5 border rounded-2xl sm:flex-row"
             style={{ background: "var(--gold-soft)", borderColor: "var(--gold-soft)" }}>
          <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
            Unlock services by agreeing with your partner, then search matching vendor packages.
          </p>
          <button
            disabled={matchedCount === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white shrink-0 disabled:opacity-50"
            style={{ background: "var(--purple)" }}
          >
            Search Vendor Packages ({matchedCount}) <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ---- Your original consent / request flow, kept as-is (all links preserved) ---- */}
      {!isUnlocked && (
        <div
          className="flex flex-col items-center justify-between gap-4 p-5 border rounded-2xl sm:flex-row"
          style={{ background: "var(--gold-soft)", borderColor: "var(--gold-soft)" }}
        >
          {isWeddingOnly ? (
            <>
              <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                Submit your wedding requirements and we&apos;ll instantly suggest the best package for you.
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
            <p className="flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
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
          className="flex flex-col gap-4 p-6 border rounded-2xl"
          style={{ background: "var(--gold-soft)", borderColor: "var(--gold-soft)" }}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" style={{ color: "var(--gold)" }} />
            <p className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
              Unlocked — here&apos;s the package we recommend for you
            </p>
          </div>
          <div>
            <h3 className="mb-1 text-xl font-black" style={{ color: "var(--text-primary)" }}>
              {soloRequest.package.name}
            </h3>
            <p className="mb-2 text-sm" style={{ color: "var(--text-muted)" }}>{soloRequest.package.tagline}</p>
            <p className="mb-3 text-sm font-bold" style={{ color: "var(--gold)" }}>{soloRequest.package.priceRange}</p>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {soloRequest.package.highlights.map((h) => (
                <li key={h} className="flex items-center gap-2 text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
                  <span style={{ color: "var(--gold)" }}>✦</span> {h}
                </li>
              ))}
            </ul>
          </div>
          <Link
            href="/proposal_consent/marriage_seeker/wedding-services/request"
            className="inline-flex items-center self-start gap-2 px-4 py-2 text-xs font-bold rounded-xl"
            style={{ color: "var(--gold-light)" }}
          >
            Update my requirements
          </Link>
        </div>
      )}

      {isUnlocked && !isWeddingOnly && (
        <div
          className="flex items-center gap-3 p-5 border rounded-2xl"
          style={{ background: "rgba(34,197,94,0.1)", borderColor: "rgba(34,197,94,0.3)" }}
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <p className="text-sm font-semibold text-emerald-300">
            Unlocked! You and {status?.partner_name} both agreed — browse and book any service above.
          </p>
        </div>
      )}

      {/* The per-card preference form */}
      {openCategory && (
        <PreferenceModal
          category={openCategory}
          pref={prefs[openId as string]}
          onSave={handleSavePreference}
          onClose={() => { setOpenId(null); setSaveError(null); }}
          error={saveError}
        />
      )}
    </>
  );
}