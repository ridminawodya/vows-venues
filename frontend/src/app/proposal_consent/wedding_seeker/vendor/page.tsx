"use client";
import { useState, useMemo } from "react";
import { useCouple } from "../context/CoupleContext";
import { useQuery, useMutation } from "../hooks/useQuery";
import { vendorsApi, proposalsApi, formatLKR } from "@/lib/api";
import type { Vendor, VendorPackage } from "@/lib/types";
import { Badge, Card, Button, Divider, PriceRow, Alert } from "@/components/ui";

type Selection = Record<string, { vendor: Vendor; pkg: VendorPackage }>;

const CATEGORIES = ["Venue", "Photography", "Catering", "Music", "Decor"];
const CAT_ICON: Record<string, string> = {
  All: "✦", Venue: "🏛", Photography: "📷", Catering: "🍽", Music: "🎵", Decor: "🌸",
};

export default function VendorsPage() {
  const { coupleId, refreshProposals } = useCouple();
  const [activeCategory, setActiveCategory] = useState("All");
  const [selection,      setSelection]      = useState<Selection>({});
  const [notes,          setNotes]          = useState("");
  const [submitted,      setSubmitted]      = useState(false);

  // Note: If you have control over this custom useQuery hook, adding an internal
  // AbortController cleanup inside its useEffect will stop the duplicate terminal logs locally.
const { data: vendors, loading, error } = useQuery(
  ["vendors"],
  async () => {
    const res = await vendorsApi.list();
    return res.data; // <-- Extract the array payload explicitly here
  }
);

  const submitMutation = useMutation(async () => {
    const pkgIds = Object.values(selection).map(s => s.pkg.id);
    const res = await proposalsApi.create({
      couple_id:    coupleId,
      package_ids:  pkgIds,
      couple_notes: notes,
    });
    await refreshProposals();
    return res;
  });

  const filtered = useMemo(() => {
    if (!vendors) return [];
    return activeCategory === "All" ? vendors : vendors.filter(v => v.category.name === activeCategory);
  }, [vendors, activeCategory]);

  const covered = useMemo(() => new Set(Object.keys(selection)), [selection]);

  function selectPkg(vendor: Vendor, pkg: VendorPackage) {
    setSelection(prev => ({ ...prev, [vendor.category.name]: { vendor, pkg } }));
  }

  const selectedPkgs = Object.values(selection).map(s => s.pkg);
  const subtotal = selectedPkgs.reduce((s, p) => s + parseFloat(p.price), 0);
  const fee      = subtotal * 0.03;
  const total    = subtotal + fee;
  const advance  = total * 0.30;

  async function handleSubmit() {
    // Guard clause: Prevent submissions if loading or already submitted
    if (submitMutation.loading || submitted) return;
    
    const res = await submitMutation.mutate(undefined);
    if (res) setSubmitted(true);
  }

  // Determine which categories should render based on active filter
  const visibleCategories = useMemo(() => {
    return activeCategory === "All" ? CATEGORIES : CATEGORIES.filter(c => c === activeCategory);
  }, [activeCategory]);

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="font-display text-2xl text-[#1C1612]">Choose your vendors</h2>
          <p className="text-[13px] text-[#7A6E66] mt-0.5">Select one package per category, then submit your proposal for admin review</p>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          {CATEGORIES.map(cat => (
            <Badge key={cat} color={covered.has(cat) ? "success" : "neutral"}>
              {covered.has(cat) ? "✓" : "–"} {cat}
            </Badge>
          ))}
        </div>
      </div>

      {/* Category filter */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {["All", ...CATEGORIES].map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-all border
              ${activeCategory === cat
                ? "bg-[#8B1A2F] text-white border-[#8B1A2F]"
                : "bg-white text-[#7A6E66] border-[#E8E2D9] hover:border-[#C4607A] hover:text-[#8B1A2F]"
              }`}
          >
            {CAT_ICON[cat]} {cat}
          </button>
        ))}
      </div>

      {loading && <div className="animate-pulse space-y-4">{[0,1,2].map(i => <div key={i} className="h-56 bg-[#EDE9E1] rounded-2xl" />)}</div>}
      {error   && <Alert type="danger" title="Could not load vendors" message={error} />}

      {!loading && !error && (
        <div className="flex gap-6 items-start">
          {/* Vendor grid */}
          <div className="flex-1 min-w-0 space-y-6">
            {visibleCategories.map(cat => {
              const catVendors = filtered.filter(v => v.category.name === cat);
              if (!catVendors.length) return null;
              return (
                <div key={cat}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-[16px]">{CAT_ICON[cat]}</span>
                    <p className="text-[13px] font-medium text-[#4A3F36]">{cat}</p>
                    {covered.has(cat) && <Badge color="success">Selected</Badge>}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {catVendors.map(vendor => {
                      const isVendorSel = selection[cat]?.vendor.id === vendor.id;
                      return (
                        <div key={vendor.id} className={`bg-white border rounded-2xl p-4 transition-all ${isVendorSel ? "border-[#8B1A2F] ring-1 ring-[#8B1A2F]/20" : "border-[#E8E2D9] hover:border-[#C4607A]"}`}>
                          <div className="flex items-start justify-between mb-1">
                            <div>
                              <p className="text-[14px] font-medium text-[#1C1612]">{vendor.name}</p>
                              <p className="text-[12px] text-[#A89F98]">{vendor.description}</p>
                            </div>
                            {isVendorSel && (
                              <div className="w-5 h-5 rounded-full bg-[#8B1A2F] flex items-center justify-center shrink-0 ml-2">
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1 mb-3">
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="#E2B94A" stroke="#E2B94A" strokeWidth="1"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                            <span className="text-[12px] text-[#7A6E66]">{vendor.rating}</span>
                            {vendor.district && <span className="text-[11px] text-[#A89F98] ml-1">· {vendor.district}</span>}
                          </div>
                          <Divider className="my-2" />
                          <div className="space-y-2">
                            {vendor.packages.filter(p => p.is_active).map(pkg => {
                              const isPkgSel = selection[cat]?.pkg.id === pkg.id;
                              return (
                                <div
                                  key={pkg.id}
                                  onClick={() => selectPkg(vendor, pkg)}
                                  className={`flex items-start gap-2.5 p-2.5 rounded-xl cursor-pointer transition-all
                                    ${isPkgSel ? "bg-[#FAECEE] border border-[#C4607A]" : "bg-[#F7F4EF] hover:bg-[#F0EBE3]"}`}
                                >
                                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all ${isPkgSel ? "border-[#8B1A2F] bg-[#8B1A2F]" : "border-[#C4BEB5]"}`}>
                                    {isPkgSel && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-start">
                                      <p className="text-[12px] font-medium text-[#1C1612]">{pkg.name}</p>
                                      <p className="text-[12px] font-medium text-[#8B1A2F] shrink-0 ml-2">{formatLKR(pkg.price)}</p>
                                    </div>
                                    <p className="text-[11px] text-[#A89F98] mt-0.5">{pkg.detail}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sticky sidebar */}
          <div className="w-72 shrink-0 sticky top-20 space-y-3">
            <Card>
              <p className="text-[13px] font-medium text-[#1C1612] mb-3">Your custom proposal</p>
              {selectedPkgs.length === 0 ? (
                <p className="text-[12px] text-[#A89F98] text-center py-4">Select packages to see your total</p>
              ) : (
                <div className="space-y-2 mb-3">
                  {Object.values(selection).map(({ vendor, pkg }) => (
                    <div key={vendor.id} className="flex justify-between items-start">
                      <div>
                        <p className="text-[12px] font-medium text-[#1C1612]">{vendor.name}</p>
                        <p className="text-[11px] text-[#A89F98]">{pkg.name}</p>
                      </div>
                      <p className="text-[12px] text-[#1C1612] shrink-0 ml-2">{formatLKR(pkg.price)}</p>
                    </div>
                  ))}
                </div>
              )}
              {selectedPkgs.length > 0 && (
                <>
                  <Divider className="my-2" />
                  <div className="bg-[#F7F4EF] rounded-xl p-3">
                    <PriceRow label="Subtotal"        value={formatLKR(subtotal)} />
                    <PriceRow label="Service fee (3%)" value={formatLKR(fee)} />
                    <PriceRow label="Total"           value={formatLKR(total)} bold />
                    <div className="flex justify-between mt-2 pt-1">
                      <span className="text-[12px] text-[#92400E] font-medium">Advance (30%)</span>
                      <span className="text-[12px] text-[#92400E] font-medium">{formatLKR(advance)}</span>
                    </div>
                  </div>
                  <div className="mt-3">
                    <p className="text-[11px] text-[#A89F98] mb-1.5">Notes for admin (optional)</p>
                    <textarea
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      placeholder="Any special requirements..."
                      className="w-full px-3 py-2 bg-[#F7F4EF] border border-[#D4CEBE] rounded-[10px] text-[13px] text-[#1C1612] placeholder-[#A89F98] focus:border-[#8B1A2F] outline-none resize-none min-h-[60px] transition-all"
                    />
                  </div>
                  <Button
                    variant="primary"
                    className="w-full mt-3 justify-center"
                    onClick={handleSubmit}
                    loading={submitMutation.loading}
                    disabled={submitted}
                    icon={!submitMutation.loading ? <SendIcon /> : undefined}
                  >
                    {submitted ? "Submitted ✓" : "Submit to admin"}
                  </Button>
                  {submitMutation.error && (
                    <p className="text-[11px] text-[#991B1B] mt-2">{submitMutation.error}</p>
                  )}
                </>
              )}
            </Card>

            {submitted && (
              <Alert type="success" title="Proposal submitted" message="Admin will review within 24 hrs. You'll be notified once approved." />
            )}

            {/* Coverage checklist */}
            <Card>
              <p className="text-[12px] text-[#A89F98] mb-2">Coverage checklist</p>
              {CATEGORIES.map(cat => (
                <div key={cat} className="flex items-center gap-2 py-1">
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center ${covered.has(cat) ? "bg-[#2D6A4F]" : "bg-[#E8E2D9]"}`}>
                    {covered.has(cat) && <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                  </div>
                  <span className={`text-[12px] ${covered.has(cat) ? "text-[#2D6A4F] font-medium" : "text-[#A89F98]"}`}>{CAT_ICON[cat]} {cat}</span>
                </div>
              ))}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

const SendIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>;