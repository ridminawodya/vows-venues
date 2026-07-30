"use client";

import React, { useEffect, useMemo, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Lock, CheckCircle2, Clock, Sparkles, ArrowRight, AlertTriangle, Heart, Send, FileText, ShieldAlert, Handshake, X } from "lucide-react";

import { useAppState } from "../../AppStateContext";
import {
  getServiceCategories,
  getUnlockStatus,
  giveServiceConsent,
  getServicePreferences,
  setServicePreference,
  matchVendorPackages,
  ServiceCategory,
  CategoryPreferenceField,
  SuggestedPackage,
  UnlockStatus,
  Choices,
  ServicePreferenceEntry,
  ServicePreferenceMap,
  VendorPackage,
  DowryAssetItem,
} from "../lib/weddingApi";
import { requestPackage, getHeldPackageIds, listEngagements, Engagement } from "@/lib/engagementApi";
import { ENGAGEMENT_STATUS_META } from "@/lib/engagementStatus";
import WeddingServicesForm, { WEDDING_ONLY_REQUEST_KEY } from "./WeddingServicesForm";
import PartnerCard from "./PartnerCard";

type Field = CategoryPreferenceField;
type Pref = ServicePreferenceEntry;
type PrefMap = ServicePreferenceMap;
type CardStatus = "locked" | "conflict" | "soft_conflict" | "matched";

// Field/option definitions are admin-managed (CategoryPreferenceField,
// served nested on each ServiceCategory) rather than hardcoded — see
// bookings_admin/preferences for the admin CRUD panel. Same fallback used
// server-side for categories an admin hasn't defined fields for yet, so an
// empty preference_fields list still behaves like "needs input" instead of
// instantly showing as matched.
const DEFAULT_PREFERENCE_FIELDS: Field[] = [
  { id: -1, key: "budget", label: "Budget range", options: ["Low", "Medium", "High"], order: 0 },
  { id: -2, key: "priority", label: "Priority", options: ["Nice to have", "Important", "Must have"], order: 1 },
];

const fieldsFor = (category: ServiceCategory): Field[] =>
  category.preference_fields.length > 0 ? category.preference_fields : DEFAULT_PREFERENCE_FIELDS;

// For an already-unlocked ("matched") category, every field has a single
// settled value: equal on both sides, or the "hard" side's choice when one
// partner was flexible. Only packages matching every settled value should
// be offered — this is what actually gates the post-unlock package list.
// Matching itself now happens server-side (matchVendorPackages, a real
// ServicePackage.attributes filter) — this just resolves which value to
// send per field.
function resolveEffectiveValue(f: Field, you: Choices, partner: Choices): string | undefined {
  const a = you[f.key];
  const b = partner[f.key];
  if (!a || !b) return a || b;
  if (a === b) return a;
  const pA = you[`${f.key}_priority`] === "hard" ? "hard" : "soft";
  return pA === "hard" ? a : b;
}

const isDowryCategory = (category: ServiceCategory) => category.key === "dowry";

function getCardStatus(category: ServiceCategory, pref?: Pref): CardStatus {
  if (isDowryCategory(category)) {
    const youHas = Array.isArray(pref?.you?.items) && pref!.you!.items.length > 0;
    const partnerHas = Array.isArray(pref?.partner?.items) && pref!.partner!.items.length > 0;
    if (youHas && partnerHas) return "matched";
    if (youHas || partnerHas) return "soft_conflict";
    return "locked";
  }

  const fields = fieldsFor(category);
  const you = pref?.you || {};
  const partner = pref?.partner || {};

  const bothDone = fields.every((f) => you[f.key] && partner[f.key]);
  if (!bothDone) return "locked";

  let hasHardConflict = false;
  let hasSoftConflict = false;

  for (const f of fields) {
    if (you[f.key] !== partner[f.key]) {
      const pA = you[`${f.key}_priority`] === "hard" ? "hard" : "soft";
      const pB = partner[`${f.key}_priority`] === "hard" ? "hard" : "soft";

      if (pA === "hard" && pB === "hard") {
        hasHardConflict = true; 
      } else if (pA === "soft" && pB === "soft") {
        hasSoftConflict = true; 
      }
      // If one is hard and one is soft, they auto-resolve and neither conflict flag is set
    }
  }

  if (hasHardConflict) return "conflict";
  if (hasSoftConflict) return "soft_conflict";
  return "matched";
}

function CardBadge({ status, dowry, engagement }: { status: CardStatus; dowry?: boolean; engagement?: Engagement }) {
  // A package request is couple-scoped, not per-user — whichever partner
  // sent it, this shows the same status to both, so no one can accidentally
  // send a second, conflicting request for the same category.
  if (engagement) {
    const meta = ENGAGEMENT_STATUS_META[engagement.status];
    return (
      <span className="absolute top-3 right-3 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
            style={{ background: meta.bg, color: meta.fg }}>
        <Handshake className="w-3 h-3" /> {meta.label}
      </span>
    );
  }
  if (status === "matched")
    return (
      <span className="absolute top-3 right-3 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
            style={{ background: "rgba(34,197,94,0.15)", color: "#4ade80" }}>
        <CheckCircle2 className="w-3 h-3" /> {dowry ? "Both Added" : "Unlocked"}
      </span>
    );
  if (status === "conflict")
    return (
      <span className="absolute top-3 right-3 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
            style={{ background: "rgba(239,68,68,0.15)", color: "#f87171" }}>
        <AlertTriangle className="w-3 h-3" /> Conflict
      </span>
    );
  if (status === "soft_conflict")
    return (
      <span className="absolute top-3 right-3 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
            style={{ background: "rgba(198,161,91,0.15)", color: "var(--gold)" }}>
        <Sparkles className="w-3 h-3" /> {dowry ? "Partner Pending" : "Needs System"}
      </span>
    );
  return (
    <span className="absolute top-3 right-3">
      <Lock className="w-3.5 h-3.5" style={{ color: "var(--text-faint)" }} />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Dowry Planning — free-form asset declaration, not a preference/     */
/* vendor-matching category. Each partner lists what they're bringing  */
/* (cash, vehicles, land, ...) with a value; both lists are shown to    */
/* both partners.                                                      */
/* ------------------------------------------------------------------ */
const DOWRY_ASSET_TYPES = ["Cash", "Vehicle", "Land", "Jewellery", "Property", "Other"];

function formatLKR(amount: number): string {
  return `LKR ${amount.toLocaleString("en-LK")}`;
}

function DowryPlanningModal({ category, pref, onSave, onClose, error }: {
  category: ServiceCategory;
  pref?: Pref;
  onSave: (id: string, choices: Choices) => void;
  onClose: () => void;
  error?: string | null;
}) {
  const youItems: DowryAssetItem[] = Array.isArray(pref?.you?.items) ? pref!.you!.items : [];
  const partnerItems: DowryAssetItem[] = Array.isArray(pref?.partner?.items) ? pref!.partner!.items : [];

  const [type, setType] = useState(DOWRY_ASSET_TYPES[0]);
  const [customType, setCustomType] = useState("");
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");

  const youTotal = youItems.reduce((sum, i) => sum + (Number(i.value) || 0), 0);
  const partnerTotal = partnerItems.reduce((sum, i) => sum + (Number(i.value) || 0), 0);

  const addItem = () => {
    const numericValue = Number(value);
    const resolvedType = type === "Other" ? customType.trim() : type;
    if (!resolvedType || !numericValue || numericValue <= 0) return;
    const newItem: DowryAssetItem = {
      id: `${Date.now()}`,
      type: resolvedType,
      value: numericValue,
      note: note.trim() || undefined,
    };
    onSave(String(category.id), { items: [...youItems, newItem] });
    setValue("");
    setNote("");
    setCustomType("");
  };

  const removeItem = (id: string) => {
    onSave(String(category.id), { items: youItems.filter((i) => i.id !== id) });
  };

  const inputStyle = {
    background: "var(--bg-card)",
    color: "var(--text-primary)",
    borderColor: "rgba(255,255,255,0.15)",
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

        <p className="mb-4 text-sm" style={{ color: "var(--text-muted)" }}>
          List what you're bringing — cash, vehicles, land, jewellery — with its value. Your partner sees your list, and you see theirs.
        </p>

        {error && (
          <div className="flex items-center gap-2 px-3 py-2 mb-4 text-xs font-semibold rounded-lg"
               style={{ background: "rgba(239,68,68,0.1)", color: "#f87171" }}>
            <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* You Column */}
          <div className="p-4 border rounded-2xl" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
            <h3 className="mb-3 text-xs font-bold tracking-wide uppercase" style={{ color: "var(--gold)" }}>
              You
            </h3>

            <div className="mb-4 space-y-2">
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none"
                style={inputStyle}
              >
                {DOWRY_ASSET_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              {type === "Other" && (
                <input
                  value={customType}
                  onChange={(e) => setCustomType(e.target.value)}
                  placeholder="Describe the item"
                  className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none"
                  style={inputStyle}
                />
              )}
              <input
                type="number"
                min="0"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Value (LKR)"
                className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none"
                style={inputStyle}
              />
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Note (optional)"
                className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none"
                style={inputStyle}
              />
              <button
                onClick={addItem}
                className="w-full py-2 text-sm font-bold text-white rounded-lg"
                style={{ background: "var(--purple)" }}
              >
                + Add
              </button>
            </div>

            {youItems.length === 0 ? (
              <p className="text-xs" style={{ color: "var(--text-faint)" }}>Nothing added yet.</p>
            ) : (
              <div className="space-y-2">
                {youItems.map((item) => (
                  <div key={item.id} className="flex items-start justify-between px-3 py-2 text-xs border rounded-lg"
                       style={{ borderColor: "rgba(255,255,255,0.1)" }}>
                    <div>
                      <p className="font-bold" style={{ color: "var(--text-primary)" }}>{item.type}</p>
                      <p style={{ color: "var(--gold)" }}>{formatLKR(item.value)}</p>
                      {item.note && <p style={{ color: "var(--text-muted)" }}>{item.note}</p>}
                    </div>
                    <button onClick={() => removeItem(item.id)} style={{ color: "var(--text-faint)" }}>✕</button>
                  </div>
                ))}
                <div className="pt-2 mt-2 text-xs font-bold border-t" style={{ borderColor: "rgba(255,255,255,0.1)", color: "var(--text-primary)" }}>
                  Your total: <span style={{ color: "var(--gold)" }}>{formatLKR(youTotal)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Partner Column */}
          <div className="p-4 border rounded-2xl" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
            <h3 className="mb-3 text-xs font-bold tracking-wide uppercase" style={{ color: "var(--gold)" }}>
              Your partner
            </h3>
            {partnerItems.length === 0 ? (
              <p className="text-xs" style={{ color: "var(--text-faint)" }}>Nothing added yet.</p>
            ) : (
              <div className="space-y-2">
                {partnerItems.map((item) => (
                  <div key={item.id} className="px-3 py-2 text-xs border rounded-lg" style={{ borderColor: "rgba(255,255,255,0.1)" }}>
                    <p className="font-bold" style={{ color: "var(--text-primary)" }}>{item.type}</p>
                    <p style={{ color: "var(--gold)" }}>{formatLKR(item.value)}</p>
                    {item.note && <p style={{ color: "var(--text-muted)" }}>{item.note}</p>}
                  </div>
                ))}
                <div className="pt-2 mt-2 text-xs font-bold border-t" style={{ borderColor: "rgba(255,255,255,0.1)", color: "var(--text-primary)" }}>
                  Partner's total: <span style={{ color: "var(--gold)" }}>{formatLKR(partnerTotal)}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {(youItems.length > 0 || partnerItems.length > 0) && (
          <div className="flex items-center justify-between px-4 py-3 mt-4 text-sm font-bold rounded-xl"
               style={{ background: "rgba(34,197,94,0.1)", color: "#4ade80" }}>
            <span>Combined total</span>
            <span>{formatLKR(youTotal + partnerTotal)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function PreferenceModal({ category, pref, onSave, onClose, error }: {
  category: ServiceCategory;
  pref?: Pref;
  onSave: (id: string, choices: Choices) => void;
  onClose: () => void;
  error?: string | null;
}) {
  const fields = fieldsFor(category);
  const you = pref?.you || {};
  const partner = pref?.partner || {};
  const status = getCardStatus(category, pref);

  const setYou = (key: string, value: string) => {
    onSave(String(category.id), { ...you, [key]: value });
  };

  const [conflictChoice, setConflictChoice] = useState<"ask" | "self" | "system">("ask");
  const [packages, setPackages] = useState<VendorPackage[] | null>(null);
  const [loadingPackages, setLoadingPackages] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<VendorPackage | null>(null);

  // Matched (unlocked, no conflict) path: browse real packages for this
  // category and actually request one — distinct from the conflict path's
  // browsing above, which is inspiration-only.
  const router = useRouter();
  const [browsingMatched, setBrowsingMatched] = useState(false);
  const [matchedPackages, setMatchedPackages] = useState<VendorPackage[] | null>(null);
  const [loadingMatchedPackages, setLoadingMatchedPackages] = useState(false);
  const [heldPackageIds, setHeldPackageIds] = useState<number[]>([]);
  // Index into matchedPackages (pre-shuffled) — instead of listing every
  // match at once, we offer one random suggestion at a time and only reveal
  // the next one if the couple isn't happy with the current pick.
  const [matchIndex, setMatchIndex] = useState(0);
  const [selectedMatchedPackage, setSelectedMatchedPackage] = useState<VendorPackage | null>(null);
  const [requestNotes, setRequestNotes] = useState("");
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [hadUnfilteredMatches, setHadUnfilteredMatches] = useState(false);

  const browseMatchedPackages = async () => {
    setBrowsingMatched(true);
    setLoadingMatchedPackages(true);
    try {
      const effectiveValues: Record<string, string> = {};
      fields.forEach((f) => {
        const v = resolveEffectiveValue(f, you, partner);
        if (v) effectiveValues[f.key] = v;
      });

      const [exactMatches, heldIds] = await Promise.all([
        matchVendorPackages(category.key, effectiveValues),
        getHeldPackageIds(category.id),
      ]);

      // Nothing matches every agreed preference exactly — fall back to
      // whatever's listed for this category rather than a dead end, since
      // real inventory is often sparse. hadUnfilteredMatches marks this so
      // the UI can say "closest available" instead of implying an exact fit.
      let results = exactMatches;
      let usedFallback = false;
      if (results.length === 0) {
        results = await matchVendorPackages(category.key, {});
        usedFallback = results.length > 0;
      }

      // Shuffle so the single suggestion we lead with isn't always the
      // same (e.g. always the first page result) — order only matters
      // for which one gets shown first.
      const shuffled = [...results].sort(() => Math.random() - 0.5);

      setHadUnfilteredMatches(usedFallback);
      setMatchedPackages(shuffled);
      setMatchIndex(0);
      setHeldPackageIds(heldIds);
    } catch (err) {
      console.error("Failed to load vendor packages", err);
      setMatchedPackages([]);
    } finally {
      setLoadingMatchedPackages(false);
    }
  };

  const handleSubmitRequest = async () => {
    if (!selectedMatchedPackage) return;
    setSubmittingRequest(true);
    setRequestError(null);
    try {
      const engagement = await requestPackage(category.id, selectedMatchedPackage.id, requestNotes.trim());
      router.push(`/proposal_consent/marriage_seeker/engagements/${engagement.id}`);
    } catch (err: any) {
      setRequestError(err?.response?.data?.detail || "Could not send your request. Please try again.");
      setSubmittingRequest(false);
    }
  };

  const findMatchingPackages = async () => {
    setConflictChoice("system");
    setLoadingPackages(true);
    try {
      const youValues: Record<string, string> = {};
      const partnerValues: Record<string, string> = {};
      fields.forEach((f) => {
        if (you[f.key]) youValues[f.key] = you[f.key];
        if (partner[f.key]) partnerValues[f.key] = partner[f.key];
      });

      // Neither side's picks are individually final pre-resolution, so this
      // ranks by relevance rather than applying a strict filter: packages
      // matching BOTH sides' exact criteria first, then either side alone.
      const [bothMatch, yourMatch, partnerMatch] = await Promise.all([
        matchVendorPackages(category.key, { ...partnerValues, ...youValues }),
        matchVendorPackages(category.key, youValues),
        matchVendorPackages(category.key, partnerValues),
      ]);

      const seen = new Set<number>();
      const ranked: VendorPackage[] = [];
      [bothMatch, yourMatch, partnerMatch].forEach((list) => {
        list.forEach((pkg) => {
          if (!seen.has(pkg.id)) {
            seen.add(pkg.id);
            ranked.push(pkg);
          }
        });
      });
      setPackages(ranked);
    } catch (err) {
      console.error("Failed to load vendor packages", err);
      setPackages([]);
    } finally {
      setLoadingPackages(false);
    }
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
          {/* You Column */}
          <div className="p-4 border rounded-2xl" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
            <h3 className="mb-3 text-xs font-bold tracking-wide uppercase" style={{ color: "var(--gold)" }}>
              You
            </h3>
            {fields.map((f) => (
              <div key={f.key} className="block mb-5">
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
                
                {/* PRIORITY TOGGLE FOR THIS FIELD */}
                {you[f.key] && (
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={() => setYou(`${f.key}_priority`, "soft")}
                      className="flex-1 py-1.5 text-[10px] font-bold rounded-lg border transition-colors"
                      style={{
                        background: you[`${f.key}_priority`] !== "hard" ? "rgba(255,255,255,0.1)" : "transparent",
                        borderColor: you[`${f.key}_priority`] !== "hard" ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.05)",
                        color: you[`${f.key}_priority`] !== "hard" ? "var(--text-primary)" : "var(--text-faint)"
                      }}
                    >
                      Can be change
                    </button>
                    <button
                      onClick={() => setYou(`${f.key}_priority`, "hard")}
                      className="flex-1 py-1.5 text-[10px] font-bold rounded-lg border transition-colors"
                      style={{
                        background: you[`${f.key}_priority`] === "hard" ? "rgba(255,255,255,0.1)" : "transparent",
                        borderColor: you[`${f.key}_priority`] === "hard" ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.05)",
                        color: you[`${f.key}_priority`] === "hard" ? "var(--text-primary)" : "var(--text-faint)"
                      }}
                    >
                      Definitely
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Partner Column */}
          <div className="p-4 border rounded-2xl" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
            <h3 className="mb-3 text-xs font-bold tracking-wide uppercase" style={{ color: "var(--gold)" }}>
              Your partner
            </h3>
            {fields.map((f) => (
              <div key={f.key} className="block mb-5">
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
                
                {/* SHOW PARTNER PRIORITY */}
                {partner[f.key] && (
                  <div className="mt-1.5 text-[10px] font-bold tracking-wide uppercase" style={{ color: "var(--text-muted)" }}>
                    Priority: <span style={{ color: partner[`${f.key}_priority`] === "hard" ? "var(--gold)" : "var(--text-faint)" }}>
                      {partner[`${f.key}_priority`] === "hard" ? "Definitely" : "Can be change"}
                    </span>
                  </div>
                )}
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
            const pA = you[`${f.key}_priority`] === "hard" ? "hard" : "soft";
            const pB = partner[`${f.key}_priority`] === "hard" ? "hard" : "soft";

            let bgColor = "rgba(34,197,94,0.1)"; 
            let textColor = "#4ade80"; 
            let text = "✓ Agree";

            if (!same) {
              if (pA === "hard" && pB === "soft") {
                text = `✓ Auto-Resolved (Using your choice: ${a})`;
              } else if (pA === "soft" && pB === "hard") {
                text = `✓ Auto-Resolved (Using partner's choice: ${b})`;
              } else if (pA === "hard" && pB === "hard") {
                bgColor = "rgba(239,68,68,0.1)"; 
                textColor = "#f87171";
                text = `✗ Hard Conflict: ${a} vs ${b}`;
              } else {
                bgColor = "rgba(198,161,91,0.1)"; 
                textColor = "var(--gold)";
                text = `✦ Flexible on: ${a} & ${b}`;
              }
            }

            return (
              <div key={f.key} className="flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-semibold"
                   style={{ background: bgColor, color: textColor }}>
                <span>{f.label}</span>
                <span>{text}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-5">
          {status === "locked" ? (
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              Both partners must choose every option to unlock this service.
            </p>
          ) : (status === "conflict" || status === "soft_conflict") ? (
            <div className="space-y-3">
              {status === "conflict" ? (
                <p className="flex items-center gap-2 text-sm font-semibold" style={{ color: "#f87171" }}>
                  <AlertTriangle className="w-4 h-4" /> You both selected "Definitely" for different options. Please resolve this.
                </p>
              ) : (
                <p className="flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--gold)" }}>
                  <Sparkles className="w-4 h-4" /> You're both flexible! Let the system suggest vendors that blend both ideas.
                </p>
              )}

              {conflictChoice === "ask" && (
                <div className="p-5 border rounded-2xl" style={{ 
                  background: status === "conflict" ? "linear-gradient(135deg, rgba(239,68,68,0.08), rgba(239,68,68,0.03))" : "linear-gradient(135deg, rgba(198,161,91,0.08), rgba(198,161,91,0.03))", 
                  borderColor: status === "conflict" ? "rgba(239,68,68,0.25)" : "rgba(198,161,91,0.25)" 
                }}>
                  <p className="mb-4 text-sm font-medium leading-relaxed" style={{ color: "var(--text-primary)" }}>
                    {status === "conflict" 
                      ? "Would you like to sort this out between yourselves, or should we suggest vendor packages that might work?"
                      : "Click below to instantly see vendor packages that cater to both of your selections."}
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {status === "conflict" && (
                      <button
                        onClick={() => setConflictChoice("self")}
                        className="px-4 py-3 text-sm font-bold transition-all border rounded-xl hover:bg-white/5"
                        style={{ color: "var(--text-primary)", borderColor: "rgba(255,255,255,0.15)" }}
                      >
                        We'll Resolve It Ourselves
                      </button>
                    )}
                    <button
                      onClick={findMatchingPackages}
                      className={`flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-white transition-all rounded-xl hover:brightness-110 ${status === "soft_conflict" ? "col-span-1 sm:col-span-2" : ""}`}
                      style={{ background: "linear-gradient(135deg, var(--purple), var(--gold))" }}
                    >
                      <Sparkles className="w-4 h-4" /> View Suggested Packages
                    </button>
                  </div>
                </div>
              )}

              {conflictChoice === "self" && (
                <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                  No rush — adjust the red options above whenever you've agreed.{" "}
                  <button onClick={findMatchingPackages} className="font-bold underline" style={{ color: "var(--gold)" }}>
                    Actually, let the system help →
                  </button>
                </p>
              )}

              {conflictChoice === "system" && (
                <div className="space-y-3">
                  {loadingPackages ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {Array.from({ length: 2 }).map((_, i) => (
                        <div key={i} className="h-28 border rounded-2xl animate-pulse" style={{ background: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.08)" }} />
                      ))}
                    </div>
                  ) : packages && packages.length > 0 ? (
                    <>
                      <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase" style={{ color: "var(--gold)" }}>
                        <Sparkles className="w-3.5 h-3.5" /> Best-matching {category.label} packages
                      </p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {packages.slice(0, 4).map((pkg, i) => (
                          <button
                            key={pkg.id}
                            onClick={() => setSelectedPackage(pkg)}
                            className="relative p-4 overflow-hidden text-left transition-all border-2 rounded-2xl hover:-translate-y-1 hover:shadow-lg group"
                            style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.1)" }}
                          >
                            {i === 0 && (
                              <span className="absolute px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide top-3 right-3"
                                    style={{ background: "var(--gold)", color: "var(--bg-primary-2, #1a1a1a)" }}>
                                Best Match
                              </span>
                            )}
                            <p className="pr-16 text-sm font-black transition-colors" style={{ color: "var(--text-primary)" }}>{pkg.name}</p>
                            <p className="mt-1.5 text-sm font-bold" style={{ color: "var(--gold)" }}>LKR {pkg.price}</p>
                            <p className="mt-1.5 text-xs leading-relaxed line-clamp-2" style={{ color: "var(--text-muted)" }}>{pkg.description}</p>
                            <span className="inline-flex items-center gap-1 mt-3 text-xs font-bold transition-transform group-hover:translate-x-0.5" style={{ color: "var(--purple)" }}>
                              View full details <ArrowRight className="w-3 h-3" />
                            </span>
                          </button>
                        ))}
                      </div>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        Use these as inspiration, then update your own choice above so it matches your partner's.
                      </p>
                    </>
                  ) : (
                    <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                      No {category.label.toLowerCase()} vendor packages are listed yet — check back soon, or resolve your preferences together for now.
                    </p>
                  )}
                </div>
              )}

              {selectedPackage && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }} onClick={() => setSelectedPackage(null)}>
                  <div className="w-full max-w-lg overflow-y-auto border max-h-[85vh] rounded-3xl" style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.12)" }} onClick={(e) => e.stopPropagation()}>
                    {selectedPackage.image && (
                      <Image 
                        src={selectedPackage.image} 
                        alt={selectedPackage.name} 
                        width={500}
                        height={160}
                        unoptimized
                        className="object-cover w-full h-40" 
                      />
                    )}
                    <div className="p-6">
                      <div className="flex items-start justify-between gap-3 mb-1">
                        <h3 className="text-xl font-black" style={{ color: "var(--text-primary)" }}>{selectedPackage.name}</h3>
                        <button onClick={() => setSelectedPackage(null)} className="p-1 rounded-full shrink-0" style={{ color: "var(--text-muted)" }}>✕</button>
                      </div>
                      <p className="mb-4 text-lg font-bold" style={{ color: "var(--gold)" }}>LKR {selectedPackage.price}</p>

                      <div className="space-y-3 mb-5">
                        <div>
                          <p className="mb-1 text-[10px] font-bold tracking-widest uppercase" style={{ color: "var(--text-faint)" }}>Description</p>
                          <p className="text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>{selectedPackage.description || "—"}</p>
                        </div>
                        {selectedPackage.inclusions && (
                          <div>
                            <p className="mb-1 text-[10px] font-bold tracking-widest uppercase" style={{ color: "var(--text-faint)" }}>Inclusions</p>
                            <p className="text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>{selectedPackage.inclusions}</p>
                          </div>
                        )}
                        {selectedPackage.category_details && (
                          <div>
                            <p className="mb-1 text-[10px] font-bold tracking-widest uppercase" style={{ color: "var(--text-faint)" }}>Category Details</p>
                            <p className="text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>{selectedPackage.category_details}</p>
                          </div>
                        )}
                        {selectedPackage.delivery_time && (
                          <div>
                            <p className="mb-1 text-[10px] font-bold tracking-widest uppercase" style={{ color: "var(--text-faint)" }}>Delivery Time</p>
                            <p className="text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>{selectedPackage.delivery_time}</p>
                          </div>
                        )}
                      </div>

                      <div className="p-4 mb-4 border rounded-2xl" style={{ background: "rgba(198,161,91,0.06)", borderColor: "rgba(198,161,91,0.2)" }}>
                        <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                          Talk it over with your partner, then adjust your own <strong style={{ color: "var(--text-primary)" }}>{category.label}</strong> choice above so they match.
                        </p>
                      </div>

                      <button onClick={() => setSelectedPackage(null)}
                        className="w-full px-4 py-2.5 text-sm font-bold rounded-xl border" style={{ color: "var(--text-primary)", borderColor: "rgba(255,255,255,0.15)" }}>
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : status === "matched" && (
            <div className="space-y-3">
              {!browsingMatched ? (
                <button onClick={browseMatchedPackages}
                  className="flex items-center justify-center w-full gap-2 py-3 text-sm font-bold text-white rounded-xl"
                  style={{ background: "var(--purple)" }}>
                  <CheckCircle2 className="w-4 h-4" /> Unlocked — Search {category.label} vendors
                </button>
              ) : loadingMatchedPackages ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="h-28 border rounded-2xl animate-pulse" style={{ background: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.08)" }} />
                  ))}
                </div>
              ) : matchedPackages && matchedPackages.length > 0 ? (
                matchIndex >= matchedPackages.length ? (
                  <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                    {`That was every ${category.label.toLowerCase()} package matching your preferences — check back later for new listings.`}
                  </p>
                ) : (
                  <>
                    <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase" style={{ color: "var(--gold)" }}>
                      <Sparkles className="w-3.5 h-3.5" /> Suggested {category.label.toLowerCase()} package
                    </p>
                    {hadUnfilteredMatches && (
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        Nothing matches everything you and your partner agreed on exactly — here's what's available in {category.label.toLowerCase()} instead.
                      </p>
                    )}
                    {(() => {
                      const pkg = matchedPackages[matchIndex];
                      const isHeld = heldPackageIds.includes(pkg.id);
                      return (
                        <div className="relative p-4 overflow-hidden border-2 rounded-2xl" style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.1)" }}>
                          {isHeld && (
                            <span className="absolute px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide top-3 right-3"
                                  style={{ background: "rgba(148,163,184,0.2)", color: "#94a3b8" }}>
                              On hold
                            </span>
                          )}
                          <p className="pr-16 text-sm font-black" style={{ color: "var(--text-primary)" }}>{pkg.name}</p>
                          <p className="mt-1.5 text-sm font-bold" style={{ color: "var(--gold)" }}>LKR {pkg.price}</p>
                          <p className="mt-1.5 text-xs leading-relaxed line-clamp-2" style={{ color: "var(--text-muted)" }}>{pkg.description}</p>
                          <div className="flex gap-2 mt-3">
                            {!isHeld && (
                              <button
                                onClick={() => setSelectedMatchedPackage(pkg)}
                                className="flex items-center justify-center flex-1 gap-1 px-3 py-2 text-xs font-bold text-white rounded-xl"
                                style={{ background: "var(--purple)" }}
                              >
                                Request this package <ArrowRight className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              onClick={() => setMatchIndex((i) => i + 1)}
                              className="flex-1 px-3 py-2 text-xs font-bold rounded-xl border"
                              style={{ color: "var(--text-primary)", borderColor: "rgba(255,255,255,0.15)" }}
                            >
                              Not satisfied? Show next
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </>
                )
              ) : (
                <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                  {`No ${category.label.toLowerCase()} vendor packages are listed yet — check back soon.`}
                </p>
              )}

              {selectedMatchedPackage && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }} onClick={() => { setSelectedMatchedPackage(null); setRequestError(null); }}>
                  <div className="w-full max-w-lg overflow-y-auto border max-h-[85vh] rounded-3xl" style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.12)" }} onClick={(e) => e.stopPropagation()}>
                    {selectedMatchedPackage.image && (
                      <Image
                        src={selectedMatchedPackage.image}
                        alt={selectedMatchedPackage.name}
                        width={500}
                        height={160}
                        unoptimized
                        className="object-cover w-full h-40"
                      />
                    )}
                    <div className="p-6">
                      <div className="flex items-start justify-between gap-3 mb-1">
                        <h3 className="text-xl font-black" style={{ color: "var(--text-primary)" }}>{selectedMatchedPackage.name}</h3>
                        <button onClick={() => { setSelectedMatchedPackage(null); setRequestError(null); }} className="p-1 rounded-full shrink-0" style={{ color: "var(--text-muted)" }}>✕</button>
                      </div>
                      <p className="mb-4 text-lg font-bold" style={{ color: "var(--gold)" }}>LKR {selectedMatchedPackage.price}</p>

                      <div className="space-y-3 mb-5">
                        <div>
                          <p className="mb-1 text-[10px] font-bold tracking-widest uppercase" style={{ color: "var(--text-faint)" }}>Description</p>
                          <p className="text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>{selectedMatchedPackage.description || "—"}</p>
                        </div>
                        {selectedMatchedPackage.inclusions && (
                          <div>
                            <p className="mb-1 text-[10px] font-bold tracking-widest uppercase" style={{ color: "var(--text-faint)" }}>Inclusions</p>
                            <p className="text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>{selectedMatchedPackage.inclusions}</p>
                          </div>
                        )}
                      </div>

                      <label className="block mb-4">
                        <span className="block mb-1 text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                          Anything to customize? (optional)
                        </span>
                        <textarea
                          value={requestNotes}
                          onChange={(e) => setRequestNotes(e.target.value)}
                          rows={3}
                          placeholder="e.g. we'd like this for 150 guests, add a drone shot"
                          className="w-full px-3 py-2.5 rounded-xl text-sm outline-none resize-none"
                          style={{ background: "var(--bg-input, rgba(255,255,255,0.05))", color: "var(--text-primary)", border: "1px solid rgba(255,255,255,0.12)" }}
                        />
                      </label>

                      {requestError && (
                        <p className="flex items-center gap-1.5 mb-3 text-xs font-semibold" style={{ color: "#f87171" }}>
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {requestError}
                        </p>
                      )}

                      <button onClick={handleSubmitRequest} disabled={submittingRequest}
                        className="flex items-center justify-center w-full gap-2 px-4 py-2.5 text-sm font-bold text-white rounded-xl disabled:opacity-60"
                        style={{ background: "linear-gradient(135deg, #651D32, #8b2a47)" }}>
                        <Send className="w-4 h-4" /> {submittingRequest ? "Sending…" : "Send Request to Vendor"}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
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
  const router = useRouter();
  const { serviceMode } = useAppState();
  const isWeddingOnly = serviceMode === "wedding_only";

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [status, setStatus] = useState<UnlockStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [consenting, setConsenting] = useState(false);
  const [soloRequest, setSoloRequest] = useState<SoloRequestRecord | null>(null);

  const [prefs, setPrefs] = useState<PrefMap>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Couple-scoped on the backend (not per-user), so whichever partner
  // requested a package, both see the same state here — no separate
  // "did my partner already request this?" check needed.
  const [engagements, setEngagements] = useState<Engagement[]>([]);

  const [packageSearchResults, setPackageSearchResults] = useState<
    { category: ServiceCategory; packages: VendorPackage[] }[] | null
  >(null);
  const [packageSearchLoading, setPackageSearchLoading] = useState(false);

  // Greets the couple with exactly one next step each time they land here:
  // no partner yet → invite prompt; partner confirmed but no requirements
  // submitted yet → the form. Checked once per fresh page load (not on
  // every state change) so dismissing one doesn't make it reappear
  // mid-session as other data refreshes.
  const [showPartnerPopup, setShowPartnerPopup] = useState(false);
  const [showFormPopup, setShowFormPopup] = useState(false);
  const [hasCheckedPopups, setHasCheckedPopups] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, unlock] = await Promise.all([getServiceCategories(), getUnlockStatus()]);

      // Removed couple-room redirect — all users can access wedding services directly.

      setCategories(cats);
      setStatus(unlock);

      if (unlock.has_couple) {
        const [prefsMap, engagementList] = await Promise.all([
          getServicePreferences(),
          listEngagements(),
        ]);
        setPrefs(prefsMap);
        setEngagements(engagementList);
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
  }, [isWeddingOnly, router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (loading || hasCheckedPopups || !status) return;
    setHasCheckedPopups(true);
    if (!status.has_couple) {
      setShowPartnerPopup(true);
    } else if (!status.has_submitted_request && !soloRequest) {
      setShowFormPopup(true);
    }
  }, [loading, status, soloRequest, hasCheckedPopups]);

  const handleSavePreference = async (categoryId: string, choices: Choices) => {
    if (!status?.has_couple) {
      setSaveError("You need a matched, confirmed partner before you can set preferences here.");
      return;
    }
    
    const previousChoices = prefs[categoryId]?.you || {};

    setPrefs((p) => ({ ...p, [categoryId]: { ...p[categoryId], you: choices } }));
    setSaveError(null);
    try {
      const res = await setServicePreference(categoryId, choices);
      setPrefs((p) => ({
        ...p,
        [categoryId]: { ...p[categoryId], partner: res.partner ?? undefined },
      }));
    } catch (err: any) {
      console.error("Failed to save service preference", err);
      setPrefs((p) => ({ ...p, [categoryId]: { ...p[categoryId], you: previousChoices } }));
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

  const cardStatuses = useMemo(() => {
    const map: Record<string, CardStatus> = {};
    categories.forEach((c) => { map[String(c.id)] = getCardStatus(c, prefs[String(c.id)]); });
    return map;
  }, [categories, prefs]);

  // Only one active engagement per (couple, category) can exist at a time
  // (backend-enforced), so a plain last-one-wins map is safe here.
  const engagementsByCategory = useMemo(() => {
    const map: Record<string, Engagement> = {};
    engagements.forEach((e) => { map[String(e.category.id)] = e; });
    return map;
  }, [engagements]);

  const matchedCount = Object.values(cardStatuses).filter((s) => s === "matched").length;
  const hardConflictCount = Object.values(cardStatuses).filter((s) => s === "conflict").length;
  const softConflictCount = Object.values(cardStatuses).filter((s) => s === "soft_conflict").length;
  const conflictCount = hardConflictCount + softConflictCount;

  // Searches every unlocked ("matched") category at once, using each
  // category's agreed (resolveEffectiveValue) preferences — real structured
  // matching against ServicePackage.attributes, same call the per-category
  // modal's "browse" flow uses.
  const handleSearchVendorPackages = async () => {
    setPackageSearchLoading(true);
    try {
      // Skip categories that already have a request in flight — that
      // package search belongs on the shared engagement page now, not here.
      const matchedCategories = categories.filter(
        (c) => cardStatuses[String(c.id)] === "matched" && !engagementsByCategory[String(c.id)]
      );
      const results = await Promise.all(
        matchedCategories.map(async (category) => {
          const fields = fieldsFor(category);
          const pref = prefs[String(category.id)];
          const you = pref?.you || {};
          const partner = pref?.partner || {};
          const effectiveValues: Record<string, string> = {};
          fields.forEach((f) => {
            const v = resolveEffectiveValue(f, you, partner);
            if (v) effectiveValues[f.key] = v;
          });
          let packages = await matchVendorPackages(category.key, effectiveValues).catch(() => []);
          if (packages.length === 0) {
            // Same fallback as the per-category browse flow: show whatever's
            // listed for this category rather than a dead end when nothing
            // matches every agreed preference exactly.
            packages = await matchVendorPackages(category.key, {}).catch(() => []);
          }
          return { category, packages };
        })
      );
      setPackageSearchResults(results);
    } finally {
      setPackageSearchLoading(false);
    }
  };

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

      <div id="my-partner" className="scroll-mt-24">
        <PartnerCard />
      </div>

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
      ) : !status?.has_submitted_request && !soloRequest ? (
        /* ── Requirements gate ── */
        <div className="relative rounded-3xl overflow-hidden">
          {/* Blurred preview of categories */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 blur-sm pointer-events-none select-none opacity-60">
            {categories.slice(0, 8).map((cat) => (
              <div key={cat.id} className="relative flex flex-col items-center justify-center gap-2 p-5 text-center border rounded-2xl"
                   style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.08)" }}>
                <Lock className="absolute top-3 right-3 w-3.5 h-3.5" style={{ color: "var(--text-faint)" }} />
                <span className="text-3xl">{cat.icon}</span>
                <span className="text-xs font-bold" style={{ color: "var(--text-primary)" }}>{cat.label}</span>
              </div>
            ))}
          </div>
          {/* Lock overlay */}
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 rounded-3xl px-6"
               style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(2px)" }}>
            <div className="flex items-center justify-center w-16 h-16 rounded-2xl"
                 style={{ background: "rgba(198,161,91,0.15)", border: "1px solid rgba(198,161,91,0.3)" }}>
              <ShieldAlert className="w-8 h-8" style={{ color: "var(--gold)" }} />
            </div>
            <div className="text-center max-w-sm">
              <h3 className="text-xl font-black mb-2" style={{ color: "var(--text-primary)" }}>
                Complete Requirements Form First
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                All service categories and packages are locked until you submit your wedding requirements. This helps us personalise your experience.
              </p>
            </div>
            <Link
              href="/proposal_consent/marriage_seeker/wedding-services/request"
              className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-black text-white"
              style={{ background: "linear-gradient(135deg, #651D32, #8b2a47)" }}
            >
              <FileText className="w-4 h-4" /> Fill Requirements Form
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {isWeddingOnly && (
            status?.has_couple ? (
              <div
                className="relative flex flex-col items-center justify-center gap-2 p-5 text-center border rounded-2xl opacity-60"
                style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.08)" }}
              >
                <span className="absolute top-3 right-3">
                  <Lock className="w-3.5 h-3.5" style={{ color: "var(--text-faint)" }} />
                </span>
                <Heart className="w-7 h-7" style={{ color: "var(--text-faint)" }} />
                <span className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>Partner Added</span>
              </div>
            ) : (
              <a
                href="#my-partner"
                className="relative flex flex-col items-center justify-center gap-2 p-5 text-center transition-all border rounded-2xl hover:-translate-y-0.5 focus:outline-none"
                style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.08)" }}
              >
                <Heart className="w-7 h-7" style={{ color: "var(--gold)" }} />
                <span className="text-xs font-bold" style={{ color: "var(--text-primary)" }}>Add Your Partner</span>
              </a>
            )
          )}
          {categories.map((cat) => {
            const cardStatus = cardStatuses[String(cat.id)];
            const engagement = engagementsByCategory[String(cat.id)];
            const ring =
              engagement ? "rgba(198,161,91,0.5)"
              : cardStatus === "matched" ? "rgba(34,197,94,0.5)"
              : cardStatus === "conflict" ? "rgba(239,68,68,0.5)"
              : cardStatus === "soft_conflict" ? "rgba(198,161,91,0.5)"
              : "rgba(255,255,255,0.08)";
            return (
              <button
                key={cat.id}
                onClick={() => {
                  // A request already exists for this category (either
                  // partner may have sent it) — go straight to the shared
                  // engagement instead of the browse/preferences modal, so
                  // no one accidentally tries to send a second request.
                  if (engagement) {
                    router.push(`/proposal_consent/marriage_seeker/engagements/${engagement.id}`);
                    return;
                  }
                  setOpenId(String(cat.id));
                  setSaveError(null);
                }}
                className="relative flex flex-col items-center justify-center gap-2 p-5 text-center transition-all border rounded-2xl hover:-translate-y-0.5 focus:outline-none"
                style={{ background: "var(--bg-card)", borderColor: ring }}
              >
                <CardBadge status={cardStatus} dowry={isDowryCategory(cat)} engagement={engagement} />
                <span className="text-3xl">{cat.icon}</span>
                <span className="text-xs font-bold" style={{ color: "var(--text-primary)" }}>{cat.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {!loading && categories.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-4 p-5 border rounded-2xl sm:flex-row"
             style={{ background: "var(--gold-soft)", borderColor: "var(--gold-soft)" }}>
          <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
            Unlock services by agreeing with your partner, then search matching vendor packages.
          </p>
          <button
            disabled={matchedCount === 0 || packageSearchLoading}
            onClick={handleSearchVendorPackages}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white shrink-0 disabled:opacity-50"
            style={{ background: "var(--purple)" }}
          >
            {packageSearchLoading ? "Searching…" : `Search Vendor Packages (${matchedCount})`} <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {packageSearchResults && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
             style={{ background: "rgba(0,0,0,0.6)" }} onClick={() => setPackageSearchResults(null)}>
          <div className="w-full max-w-2xl overflow-y-auto border max-h-[85vh] rounded-3xl p-6"
               style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.1)" }}
               onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-black" style={{ color: "var(--text-primary)" }}>Matching Vendor Packages</h2>
              <button onClick={() => setPackageSearchResults(null)} className="p-1 rounded-full" style={{ color: "var(--text-muted)" }}>✕</button>
            </div>

            {packageSearchResults.length === 0 && (
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>No unlocked categories yet.</p>
            )}

            <div className="space-y-6">
              {packageSearchResults.map(({ category, packages }) => (
                <div key={category.id}>
                  <h3 className="flex items-center gap-2 mb-2 text-sm font-black" style={{ color: "var(--text-primary)" }}>
                    <span>{category.icon}</span> {category.label}
                    <span className="text-xs font-normal" style={{ color: "var(--text-muted)" }}>({packages.length} match{packages.length === 1 ? "" : "es"})</span>
                  </h3>
                  {packages.length === 0 ? (
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      No packages match your agreed preferences for this category yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {packages.map((pkg) => (
                        <button
                          key={pkg.id}
                          onClick={() => { setPackageSearchResults(null); setOpenId(String(category.id)); }}
                          className="p-3 text-left transition-all border rounded-xl hover:-translate-y-0.5"
                          style={{ background: "var(--bg-input)", borderColor: "rgba(255,255,255,0.1)" }}
                        >
                          <p className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>{pkg.name}</p>
                          <p className="text-xs font-semibold" style={{ color: "var(--gold)" }}>LKR {pkg.price}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!isUnlocked && (
        <div
          className="flex flex-col items-center justify-between gap-4 p-5 border rounded-2xl sm:flex-row"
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
              Unlocked — here's the package we recommend for you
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

      {openCategory && (
        isDowryCategory(openCategory) ? (
          <DowryPlanningModal
            key={openId}
            category={openCategory}
            pref={prefs[openId as string]}
            onSave={handleSavePreference}
            onClose={() => { setOpenId(null); setSaveError(null); }}
            error={saveError}
          />
        ) : (
          <PreferenceModal
            key={openId}
            category={openCategory}
            pref={prefs[openId as string]}
            onSave={handleSavePreference}
            onClose={() => { setOpenId(null); setSaveError(null); }}
            error={saveError}
          />
        )
      )}

      {/* No partner yet — greet with an inviting prompt instead of leaving
          them to notice the inline "My Partner" card on their own. */}
      {showPartnerPopup && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 overflow-y-auto"
             style={{ background: "rgba(0,0,0,0.75)" }} onClick={() => setShowPartnerPopup(false)}>
          <div className="relative w-full max-w-md my-8" onClick={(e) => e.stopPropagation()}>
            <div className="absolute -inset-3 rounded-[2rem] opacity-70 blur-2xl pointer-events-none"
                 style={{ background: "linear-gradient(135deg,var(--gold),#8b2a47)" }} />
            <div className="relative rounded-3xl border p-6" style={{ background: "var(--bg-card)", borderColor: "rgba(198,161,91,0.3)" }}>
              <button onClick={() => setShowPartnerPopup(false)}
                      className="absolute top-4 right-4 p-1 rounded-full transition hover:bg-white/5"
                      style={{ color: "var(--text-faint)" }}>
                <X className="w-5 h-5" />
              </button>
              <div className="mb-5 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 mb-3 rounded-2xl"
                     style={{ background: "linear-gradient(135deg,#651D32,#8b2a47)" }}>
                  <Heart className="w-8 h-8 text-white" fill="currentColor" />
                </div>
                <h2 className="text-xl font-black" style={{ color: "var(--text-primary)" }}>Before we begin…</h2>
                <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
                  Wedding Services is a two-person job — add your partner first so you can plan everything together.
                </p>
              </div>
              <PartnerCard />
              <button onClick={() => setShowPartnerPopup(false)}
                      className="w-full mt-4 text-xs font-bold text-center transition hover:underline"
                      style={{ color: "var(--text-faint)" }}>
                I&apos;ll do this later
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Partner confirmed, requirements not submitted yet — pop the form
          up directly instead of making them find the "Fill Requirements
          Form" link themselves. */}
      {showFormPopup && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 overflow-y-auto"
             style={{ background: "rgba(0,0,0,0.75)" }} onClick={() => setShowFormPopup(false)}>
          <div className="relative w-full max-w-3xl my-8" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setShowFormPopup(false)}
                    className="absolute z-10 p-2 text-white rounded-full -top-2 -right-2 transition hover:bg-black/70"
                    style={{ background: "rgba(0,0,0,0.5)" }}>
              <X className="w-5 h-5" />
            </button>
            <WeddingServicesForm onComplete={() => { setShowFormPopup(false); loadData(); }} />
          </div>
        </div>
      )}
    </>
  );
}