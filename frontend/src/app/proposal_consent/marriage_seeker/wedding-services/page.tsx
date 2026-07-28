"use client";

import React, { useEffect, useMemo, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Lock, CheckCircle2, Clock, Sparkles, ArrowRight, AlertTriangle, Heart, Send, FileText, ShieldAlert, CreditCard } from "lucide-react";

import { useAppState } from "../../AppStateContext";
import {
  getServiceCategories,
  getUnlockStatus,
  giveServiceConsent,
  getServicePreferences,
  setServicePreference,
  listAllVendorPackages,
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
import { requestPackage, getHeldPackageIds } from "@/lib/engagementApi";
import { WEDDING_ONLY_REQUEST_KEY } from "./WeddingServicesForm";
import PartnerCard from "./PartnerCard";
import { norm } from "@/lib/servicePreferenceFields";
import PackagePaymentSimulator from "./PackagePaymentSimulator";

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

const VENDOR_CATEGORY_MAP: Record<string, string> = {
  venue: "Venue",
  receptionhall: "Venue",
  photography: "Photography",
  catering: "Catering",
  decorations: "Decoration",
  musicdj: "Music",
  weddingdress: "Dress",
  jewellery: "Jewellery",
  cake: "Cake",
  transport: "Transport",
  weddingplanner: "Planning",
};

/* ------------------------------------------------------------------ */
/* Priority-Weighted Matching Engine                                  */
/* ------------------------------------------------------------------ */
function rankPackagesForConflict(packages: VendorPackage[], fields: Field[], you: Choices, partner: Choices): VendorPackage[] {
  const scored = packages.map((pkg) => {
    const haystack = `${pkg.name || ""} ${pkg.category_details || ""} ${pkg.description || ""} ${pkg.inclusions || ""}`.toLowerCase();
    
    let score = 0;

    fields.forEach((f) => {
      const youVal = you[f.key]?.toLowerCase();
      const partnerVal = partner[f.key]?.toLowerCase();
      
      const youPriority = you[`${f.key}_priority`] === "hard" ? "hard" : "soft";
      const partnerPriority = partner[`${f.key}_priority`] === "hard" ? "hard" : "soft";

      const hardPoints = 10;
      const softPoints = 2;

      if (youVal && haystack.includes(youVal)) {
        score += youPriority === "hard" ? hardPoints : softPoints;
      }
      
      if (partnerVal && haystack.includes(partnerVal)) {
        score += partnerPriority === "hard" ? hardPoints : softPoints;
      }
    });

    return { pkg, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.pkg);
}

// For an already-unlocked ("matched") category, every field has a single
// settled value: equal on both sides, or the "hard" side's choice when one
// partner was flexible. Only packages mentioning every settled value should
// be offered — this is what actually gates the post-unlock package list.
function resolveEffectiveValue(f: Field, you: Choices, partner: Choices): string | undefined {
  const a = you[f.key];
  const b = partner[f.key];
  if (!a || !b) return a || b;
  if (a === b) return a;
  const pA = you[`${f.key}_priority`] === "hard" ? "hard" : "soft";
  return pA === "hard" ? a : b;
}

function filterPackagesByPreferences(packages: VendorPackage[], fields: Field[], you: Choices, partner: Choices): VendorPackage[] {
  const effectiveValues = fields
    .map((f) => resolveEffectiveValue(f, you, partner))
    .filter((v): v is string => !!v)
    .map((v) => v.toLowerCase());

  if (effectiveValues.length === 0) return packages;

  return packages.filter((pkg) => {
    const haystack = `${pkg.name || ""} ${pkg.category_details || ""} ${pkg.description || ""} ${pkg.inclusions || ""}`.toLowerCase();
    return effectiveValues.every((v) => haystack.includes(v));
  });
}

const isDowryCategory = (category: ServiceCategory) => category.key === "dowry";

// A package's `category` is vendor free text and can be a joined list like
// "Venue, Catering" when one package spans multiple category rows in the
// vendor dashboard — so this must be a membership check, not an exact match.
function packageInVendorCategory(pkg: VendorPackage, vendorCategory: string): boolean {
  const target = vendorCategory.toLowerCase();
  return (pkg.category || "")
    .split(",")
    .map((c) => c.trim().toLowerCase())
    .includes(target);
}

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

function CardBadge({ status, dowry }: { status: CardStatus; dowry?: boolean }) {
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
  const [selectedMatchedPackage, setSelectedMatchedPackage] = useState<VendorPackage | null>(null);
  const [requestNotes, setRequestNotes] = useState("");
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [hadUnfilteredMatches, setHadUnfilteredMatches] = useState(false);
  const [showPayment, setShowPayment] = useState(false);

  const browseMatchedPackages = async () => {
    setBrowsingMatched(true);
    setLoadingMatchedPackages(true);
    try {
      const [all, heldIds] = await Promise.all([
        listAllVendorPackages(),
        getHeldPackageIds(category.id),
      ]);
      const vendorCategory = VENDOR_CATEGORY_MAP[norm(category.label)];
      const inCategory = vendorCategory
        ? all.filter((p) => packageInVendorCategory(p, vendorCategory))
        : all;
      const matchingPreferences = filterPackagesByPreferences(inCategory, fields, you, partner);
      setHadUnfilteredMatches(inCategory.length > 0 && matchingPreferences.length === 0);
      setMatchedPackages(matchingPreferences);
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
      const all = await listAllVendorPackages();
      const vendorCategory = VENDOR_CATEGORY_MAP[norm(category.label)];
      const inCategory = vendorCategory
        ? all.filter((p) => packageInVendorCategory(p, vendorCategory))
        : all;
      setPackages(rankPackagesForConflict(inCategory, fields, you, partner));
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
                <>
                  <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase" style={{ color: "var(--gold)" }}>
                    <Sparkles className="w-3.5 h-3.5" /> {category.label} packages
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {matchedPackages.map((pkg) => {
                      const isHeld = heldPackageIds.includes(pkg.id);
                      return (
                        <button
                          key={pkg.id}
                          onClick={() => !isHeld && setSelectedMatchedPackage(pkg)}
                          disabled={isHeld}
                          className="relative p-4 overflow-hidden text-left transition-all border-2 rounded-2xl hover:-translate-y-1 hover:shadow-lg group disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none"
                          style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.1)" }}
                        >
                          {isHeld && (
                            <span className="absolute px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide top-3 right-3"
                                  style={{ background: "rgba(148,163,184,0.2)", color: "#94a3b8" }}>
                              On hold
                            </span>
                          )}
                          <p className="pr-16 text-sm font-black transition-colors" style={{ color: "var(--text-primary)" }}>{pkg.name}</p>
                          <p className="mt-1.5 text-sm font-bold" style={{ color: "var(--gold)" }}>LKR {pkg.price}</p>
                          <p className="mt-1.5 text-xs leading-relaxed line-clamp-2" style={{ color: "var(--text-muted)" }}>{pkg.description}</p>
                          {!isHeld && (
                            <span className="inline-flex items-center gap-1 mt-3 text-xs font-bold transition-transform group-hover:translate-x-0.5" style={{ color: "var(--purple)" }}>
                              Request this package <ArrowRight className="w-3 h-3" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                  {hadUnfilteredMatches
                    ? `No ${category.label.toLowerCase()} packages match what you and your partner agreed on yet — check back soon.`
                    : `No ${category.label.toLowerCase()} vendor packages are listed yet — check back soon.`}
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

                      <button onClick={() => setShowPayment(true)}
                        className="flex items-center justify-center w-full gap-2 px-4 py-2.5 text-sm font-bold text-white rounded-xl"
                        style={{ background: "linear-gradient(135deg, #651D32, #8b2a47)" }}>
                        <CreditCard className="w-4 h-4" /> Proceed to Payment
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {showPayment && selectedMatchedPackage && (
                <PackagePaymentSimulator
                  pkg={selectedMatchedPackage}
                  categoryName={category.label}
                  notes={requestNotes}
                  onSuccess={async (_ref) => {
                    setShowPayment(false);
                    await handleSubmitRequest();
                  }}
                  onCancel={() => setShowPayment(false)}
                />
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

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, unlock] = await Promise.all([getServiceCategories(), getUnlockStatus()]);

      // Removed couple-room redirect — all users can access wedding services directly.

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
  }, [isWeddingOnly, router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  const matchedCount = Object.values(cardStatuses).filter((s) => s === "matched").length;
  const hardConflictCount = Object.values(cardStatuses).filter((s) => s === "conflict").length;
  const softConflictCount = Object.values(cardStatuses).filter((s) => s === "soft_conflict").length;
  const conflictCount = hardConflictCount + softConflictCount;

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
            const ring =
              cardStatus === "matched" ? "rgba(34,197,94,0.5)"
              : cardStatus === "conflict" ? "rgba(239,68,68,0.5)"
              : cardStatus === "soft_conflict" ? "rgba(198,161,91,0.5)"
              : "rgba(255,255,255,0.08)";
            return (
              <button
                key={cat.id}
                onClick={() => { setOpenId(String(cat.id)); setSaveError(null); }}
                className="relative flex flex-col items-center justify-center gap-2 p-5 text-center transition-all border rounded-2xl hover:-translate-y-0.5 focus:outline-none"
                style={{ background: "var(--bg-card)", borderColor: ring }}
              >
                <CardBadge status={cardStatus} dowry={isDowryCategory(cat)} />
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
            disabled={matchedCount === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white shrink-0 disabled:opacity-50"
            style={{ background: "var(--purple)" }}
          >
            Search Vendor Packages ({matchedCount}) <ArrowRight className="w-4 h-4" />
          </button>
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
    </>
  );
}