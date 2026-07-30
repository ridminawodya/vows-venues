"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CalendarClock, CheckCircle2, Clock, Heart, TrendingUp, Wallet, AlertTriangle, MessageSquarePlus, Check, X, Star, Calendar } from "lucide-react";
import VendorSidebar from "../../../VendorSidebar";
import {
  getEngagement, completeMilestone, sendOffer, addChecklistItem, toggleChecklistItem, deleteChecklistItem, setChecklistComment,
  addRequestToChecklist, dismissRequest, Engagement,
} from "@/lib/engagementApi";
import { ENGAGEMENT_STATUS_META, daysRemaining, holdCountdown } from "@/lib/engagementStatus";
import EngagementChecklist from "@/components/EngagementChecklist";

function StatTile({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: React.ReactNode }) {
  return (
    <div className="vv-card p-4">
      <div className="flex items-center gap-1.5 mb-1.5">
        <Icon className="w-3.5 h-3.5" style={{ color: "var(--gold)" }} />
        <span className="text-[10px] font-bold uppercase tracking-widest vv-text-muted">{label}</span>
      </div>
      <p className="text-xl font-black text-white">{value}</p>
    </div>
  );
}

function SendOfferForm({
  engagement,
  onOffer,
}: {
  engagement: Engagement;
  onOffer: (finalPrice: string, timelineDays: number, offerNotes: string) => Promise<void>;
}) {
  const [finalPrice, setFinalPrice] = useState(engagement.package?.price ?? "");
  const [timelineDays, setTimelineDays] = useState(30);
  const [offerNotes, setOfferNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onOffer(finalPrice, timelineDays, offerNotes);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Could not send the offer. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="vv-card p-6">
      <h2 className="text-xl font-bold text-white mb-1">Send this couple a final offer</h2>
      <p className="vv-text-muted text-sm mb-4">
        They requested your <strong className="text-white">{engagement.package?.name}</strong> package — adjust the price for their
        customization if needed, set a timeline, and send it back. Nothing is payable until you do.
      </p>

      {engagement.customization_notes && (
        <div className="p-4 mb-4 rounded-xl border" style={{ borderColor: "var(--border-gold)", background: "var(--gold-soft)" }}>
          <p className="text-[10px] font-bold uppercase tracking-widest vv-text-muted mb-1">What they asked for</p>
          <p className="text-sm text-white">{engagement.customization_notes}</p>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 px-3 py-2 mb-4 text-xs font-semibold rounded-lg" style={{ background: "rgba(239,68,68,0.1)", color: "#f87171" }}>
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}

      <label className="block mb-4">
        <span className="block text-xs font-semibold vv-text-muted mb-1">Final price (LKR)</span>
        <input
          type="number"
          min={1}
          value={finalPrice}
          onChange={(e) => setFinalPrice(e.target.value)}
          className="vv-input w-full px-3 py-2 rounded-lg text-sm"
        />
      </label>

      <label className="block mb-4">
        <span className="block text-xs font-semibold vv-text-muted mb-1">Days to complete everything</span>
        <input
          type="number"
          min={1}
          value={timelineDays}
          onChange={(e) => setTimelineDays(Number(e.target.value) || 1)}
          className="vv-input w-32 px-3 py-2 rounded-lg text-sm"
        />
      </label>

      <label className="block mb-4">
        <span className="block text-xs font-semibold vv-text-muted mb-1">Notes for the couple (optional)</span>
        <textarea
          value={offerNotes}
          onChange={(e) => setOfferNotes(e.target.value)}
          rows={3}
          placeholder="e.g. confirming the drone shot add-on, +LKR 20,000"
          className="vv-input w-full px-3 py-2 rounded-lg text-sm resize-none"
        />
      </label>

      <button
        onClick={handleSubmit}
        disabled={!finalPrice || submitting}
        className="px-5 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-40"
        style={{ background: "linear-gradient(120deg, #7A2740 0%, #651D32 55%, #4E1626 100%)" }}
      >
        {submitting ? "Sending…" : "Send Offer"}
      </button>
    </div>
  );
}

export default function VendorEngagementDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [engagement, setEngagement] = useState<Engagement | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [requestActionError, setRequestActionError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    getEngagement(id)
      .then(setEngagement)
      .catch((err) => console.error("Failed to load engagement", err))
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  // Live 72h pencil-booking countdown — re-render every minute while held.
  const [, forceTick] = useState(0);
  useEffect(() => {
    if (engagement?.status !== "held") return;
    const interval = setInterval(() => forceTick((n) => n + 1), 60_000);
    return () => clearInterval(interval);
  }, [engagement?.status]);

  const handleComplete = async (milestoneId: number) => {
    setBusyKey(`milestone-${milestoneId}`);
    try {
      setEngagement(await completeMilestone(id, milestoneId));
    } catch (err) {
      console.error("Failed to mark milestone done", err);
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleItem = async (itemId: number) => {
    setBusyKey(`checklist-${itemId}`);
    try {
      setEngagement(await toggleChecklistItem(id, itemId));
    } catch (err) {
      console.error("Failed to update checklist item", err);
    } finally {
      setBusyKey(null);
    }
  };

  const handleAddItem = async (title: string, responsible: "couple" | "vendor") => {
    try {
      setEngagement(await addChecklistItem(id, title, responsible));
    } catch (err) {
      console.error("Failed to add checklist item", err);
    }
  };

  const handleDeleteItem = async (itemId: number) => {
    setBusyKey(`checklist-${itemId}`);
    try {
      setEngagement(await deleteChecklistItem(id, itemId));
    } catch (err) {
      console.error("Failed to delete checklist item", err);
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveComment = async (itemId: number, comment: string) => {
    setBusyKey(`checklist-${itemId}`);
    try {
      setEngagement(await setChecklistComment(id, itemId, comment));
    } catch (err) {
      console.error("Failed to save comment", err);
    } finally {
      setBusyKey(null);
    }
  };

  const handleActionRequest = async (requestId: number) => {
    setBusyKey(`request-${requestId}`);
    setRequestActionError(null);
    try {
      setEngagement(await addRequestToChecklist(id, requestId));
    } catch (err: any) {
      setRequestActionError(err?.response?.data?.detail || "Could not add that request to the checklist.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleDismissRequest = async (requestId: number) => {
    setBusyKey(`request-${requestId}`);
    setRequestActionError(null);
    try {
      setEngagement(await dismissRequest(id, requestId));
    } catch (err: any) {
      setRequestActionError(err?.response?.data?.detail || "Could not dismiss that request.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleOffer = async (finalPrice: string, timelineDays: number, offerNotes: string) => {
    setEngagement(await sendOffer(id, finalPrice, timelineDays, offerNotes));
  };

  if (loading || !engagement) {
    return (
      <div className="flex">
        <VendorSidebar />
        <div className="md:ml-72 p-6 pt-20 md:p-10 vv-page w-full min-h-screen vv-text-muted">Loading…</div>
      </div>
    );
  }

  const done = engagement.milestones.filter((m) => m.status === "done").length;
  const total = engagement.milestones.length;
  const remaining = daysRemaining(engagement.due_date);
  const statusMeta = ENGAGEMENT_STATUS_META[engagement.status];
  const hasOffer = engagement.status !== "requested";
  const countdown = engagement.status === "held" ? holdCountdown(engagement.hold_expires_at) : null;

  return (
    <div className="flex">
      <VendorSidebar />
      <div className="md:ml-72 p-6 pt-20 md:p-10 min-h-screen w-full vv-page space-y-8">
        {/* Hero header */}
        <div className="vv-card p-6">
          <div className="flex items-center gap-4 flex-wrap">
            <div
              className="flex items-center justify-center w-14 h-14 rounded-2xl shrink-0"
              style={{ background: "linear-gradient(120deg, #7A2740 0%, #651D32 55%, #4E1626 100%)" }}
            >
              <Heart className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-white">
                  {engagement.couple.partner_one_name} &amp; {engagement.couple.partner_two_name}
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold" style={{ background: statusMeta.bg, color: statusMeta.fg }}>
                  {statusMeta.label}
                </span>
              </div>
              <p className="vv-text-muted mt-1">
                <span className="mr-1.5">{engagement.category.icon}</span>{engagement.category.label} — {engagement.package?.name}
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold" style={{ color: "var(--gold)" }}>
                <Calendar className="w-3.5 h-3.5" />
                {engagement.couple.wedding_date
                  ? new Date(engagement.couple.wedding_date + "T00:00:00").toLocaleDateString("en-LK", {
                      weekday: "long", day: "numeric", month: "long", year: "numeric",
                    })
                  : "Wedding date not set yet"}
              </p>
            </div>
          </div>
        </div>

        {/* Stat tiles */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatTile icon={TrendingUp} label="Progress" value={total > 0 ? `${done}/${total}` : "—"} />
          <StatTile
            icon={CalendarClock}
            label="Timeline"
            value={remaining !== null ? `${remaining}d left` : hasOffer ? "Not started" : "—"}
          />
          <StatTile icon={Wallet} label="Order Value" value={hasOffer ? `LKR ${engagement.total_amount}` : "—"} />
          <StatTile
            icon={CheckCircle2}
            label="Payment"
            value={engagement.balance_paid ? "Fully paid" : engagement.advance_paid ? "Advance paid" : hasOffer ? "Unpaid" : "No offer yet"}
          />
        </div>

        {engagement.status === "requested" && (
          <SendOfferForm engagement={engagement} onOffer={handleOffer} />
        )}

        {(engagement.status === "offered" || engagement.status === "held") && (
          <div className="vv-card p-6 space-y-3">
            <h2 className="text-xl font-bold text-white">Offer sent — awaiting the couple</h2>
            {engagement.offer_notes && <p className="vv-text-muted text-sm">{engagement.offer_notes}</p>}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-center">
              <div>
                <p className="vv-text-muted text-xs uppercase tracking-widest">Total</p>
                <p className="text-white font-bold mt-1">LKR {engagement.total_amount}</p>
              </div>
              <div>
                <p className="vv-text-muted text-xs uppercase tracking-widest">Advance</p>
                <p className="font-bold mt-1" style={{ color: "var(--gold)" }}>LKR {engagement.advance_amount}</p>
              </div>
              <div>
                <p className="vv-text-muted text-xs uppercase tracking-widest">Timeline</p>
                <p className="text-white font-bold mt-1">{engagement.timeline_days}d</p>
              </div>
            </div>
            {engagement.status === "held" && (
              <p className="flex items-center gap-2 text-sm font-bold" style={{ color: "#f59e0b" }}>
                <Clock className="w-4 h-4" />
                {countdown && !countdown.expired
                  ? `Pencil booked — held for ${countdown.hours}h ${countdown.minutes}m more`
                  : "Their hold is expiring…"}
              </p>
            )}
          </div>
        )}

        {(engagement.status === "in_progress" || engagement.status === "completed") && (
          <>
            {/* Payment status */}
            <div className="vv-card p-6">
              <h2 className="text-xl font-bold text-white mb-4">Payment</h2>
              <p className="vv-text-muted text-xs mb-4">
                Payments are held by the platform and released to you after review — not paid directly.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-center">
                <div>
                  <p className="vv-text-muted text-xs uppercase tracking-widest">Total</p>
                  <p className="text-white font-bold mt-1">LKR {engagement.total_amount}</p>
                </div>
                <div>
                  <p className="vv-text-muted text-xs uppercase tracking-widest">Advance</p>
                  <p className="font-bold mt-1" style={{ color: engagement.advance_paid ? "#4ade80" : "var(--gold)" }}>
                    {engagement.advance_paid ? "Paid" : "Pending"}
                  </p>
                </div>
                <div>
                  <p className="vv-text-muted text-xs uppercase tracking-widest">Balance</p>
                  <p className="font-bold mt-1" style={{ color: engagement.balance_paid ? "#4ade80" : "var(--gold)" }}>
                    {engagement.balance_paid ? "Paid" : "Pending"}
                  </p>
                </div>
              </div>
            </div>

            <EngagementChecklist
              engagement={engagement}
              viewerRole="vendor"
              onToggleItem={handleToggleItem}
              onAddItem={handleAddItem}
              onDeleteItem={handleDeleteItem}
              onSaveComment={handleSaveComment}
              onCompleteMilestone={handleComplete}
              busyKey={busyKey}
            />
          </>
        )}

        {["offered", "held", "in_progress", "completed"].includes(engagement.status) && engagement.requests.length > 0 && (
          <div className="vv-card p-6 space-y-3">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="w-5 h-5" style={{ color: "var(--gold)" }} />
              <h2 className="text-xl font-bold text-white">Requests from the couple</h2>
            </div>
            {requestActionError && (
              <p className="text-xs font-semibold px-3 py-2 rounded-lg" style={{ background: "rgba(239,68,68,0.12)", color: "#f87171" }}>
                {requestActionError}
              </p>
            )}
            <ul className="space-y-2.5">
              {engagement.requests.map((r) => {
                const busy = busyKey === `request-${r.id}`;
                return (
                  <li key={r.id} className="p-4 rounded-2xl border" style={{ borderColor: "rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.02)" }}>
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <p className="text-sm text-white flex-1 min-w-[200px]">{r.message}</p>
                      {r.status === "pending" ? (
                        <div className="flex gap-2 shrink-0">
                          <button
                            onClick={() => handleActionRequest(r.id)}
                            disabled={busy}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50"
                            style={{ background: "rgba(34,197,94,0.15)", color: "#4ade80" }}
                          >
                            <Check className="w-3.5 h-3.5" /> Add to checklist
                          </button>
                          <button
                            onClick={() => handleDismissRequest(r.id)}
                            disabled={busy}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50"
                            style={{ background: "rgba(255,255,255,0.06)", color: "#94a3b8" }}
                          >
                            <X className="w-3.5 h-3.5" /> Not possible
                          </button>
                        </div>
                      ) : (
                        <span
                          className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold"
                          style={{
                            background: r.status === "actioned" ? "rgba(34,197,94,0.1)" : "rgba(148,163,184,0.1)",
                            color: r.status === "actioned" ? "#4ade80" : "#94a3b8",
                          }}
                        >
                          {r.status === "actioned" ? "Added to checklist" : "Dismissed"}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {engagement.status === "completed" && engagement.review && (
          <div className="vv-card p-6 space-y-2">
            <h2 className="text-xl font-bold text-white">Couple&apos;s review</h2>
            <div className="flex gap-0.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className="w-5 h-5" fill={n <= engagement.review!.rating ? "var(--gold)" : "none"} style={{ color: "var(--gold)" }} />
              ))}
            </div>
            {engagement.review.comment && (
              <p className="text-sm vv-text-muted leading-relaxed">{engagement.review.comment}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
