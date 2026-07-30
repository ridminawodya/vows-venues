"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft, ShieldCheck, Flag, X, Loader2, Clock, Wallet, PenLine, XCircle, AlertTriangle,
  Star,
} from "lucide-react";

import {
  getEngagement, payAdvance, payBalance, pencilBook, cancelRequest,
  toggleChecklistItem, deleteChecklistItem, submitChecklistDetails, submitReview, Engagement,
} from "@/lib/engagementApi";
import { ENGAGEMENT_STATUS_META, holdCountdown } from "@/lib/engagementStatus";
import PaymentGatewayModal from "@/app/proposal_consent/PaymentGatewayModal";
import EngagementChecklist from "@/components/EngagementChecklist";
import { reportUser, REPORT_REASONS } from "@/app/proposal_consent/marriage_seeker/lib/matchApi";
import { getMyLatestGuestCount } from "@/app/proposal_consent/marriage_seeker/lib/weddingApi";

export default function EngagementDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [engagement, setEngagement] = useState<Engagement | null>(null);
  const [loading, setLoading] = useState(true);
  const [defaultGuestCount, setDefaultGuestCount] = useState<number | null>(null);
  const [payModal, setPayModal] = useState<"payment_advance" | "payment_balance" | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [acting, setActing] = useState(false);

  const [showReportPanel, setShowReportPanel] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0].value);
  const [reportDescription, setReportDescription] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportSent, setReportSent] = useState(false);

  const [reviewRating, setReviewRating] = useState(0);
  const [reviewHoverRating, setReviewHoverRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    getEngagement(id)
      .then(setEngagement)
      .catch((err) => console.error("Failed to load engagement", err))
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  useEffect(() => {
    getMyLatestGuestCount().then(setDefaultGuestCount).catch(() => {});
  }, []);

  // Live 72h pencil-booking countdown — re-render every minute while held.
  const [, forceTick] = useState(0);
  useEffect(() => {
    if (engagement?.status !== "held") return;
    const interval = setInterval(() => forceTick((n) => n + 1), 60_000);
    return () => clearInterval(interval);
  }, [engagement?.status]);

  const handlePaySuccess = async () => {
    if (!payModal) return;
    setActionError(null);
    try {
      const updated = payModal === "payment_advance" ? await payAdvance(id) : await payBalance(id);
      setEngagement(updated);
    } catch (err: any) {
      setActionError(err?.response?.data?.detail || "Payment failed. Please try again.");
    } finally {
      setPayModal(null);
    }
  };

  const handlePencilBook = async () => {
    setActing(true);
    setActionError(null);
    try {
      setEngagement(await pencilBook(id));
    } catch (err: any) {
      setActionError(err?.response?.data?.detail || "Could not place a hold on this offer.");
    } finally {
      setActing(false);
    }
  };

  const handleCancel = async () => {
    setActing(true);
    setActionError(null);
    try {
      await cancelRequest(id);
      router.push("/proposal_consent/marriage_seeker/engagements");
    } catch (err: any) {
      setActionError(err?.response?.data?.detail || "Could not cancel this request.");
      setActing(false);
    }
  };

  const handleToggleItem = async (itemId: number) => {
    setBusyKey(`checklist-${itemId}`);
    setActionError(null);
    try {
      setEngagement(await toggleChecklistItem(id, itemId));
    } catch (err: any) {
      setActionError(err?.response?.data?.detail || "Could not update that checklist item.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleSubmitDetails = async (itemId: number, guestCount: number, notes: string) => {
    setBusyKey(`checklist-${itemId}`);
    setActionError(null);
    try {
      setEngagement(await submitChecklistDetails(id, itemId, guestCount, notes));
    } catch (err: any) {
      setActionError(err?.response?.data?.detail || "Could not submit your requirements.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteItem = async (itemId: number) => {
    setBusyKey(`checklist-${itemId}`);
    setActionError(null);
    try {
      setEngagement(await deleteChecklistItem(id, itemId));
    } catch (err: any) {
      setActionError(err?.response?.data?.detail || "Could not delete that checklist item.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleSubmitReview = async () => {
    if (reviewRating < 1) {
      setReviewError("Pick a star rating first.");
      return;
    }
    setReviewError(null);
    setSubmittingReview(true);
    try {
      setEngagement(await submitReview(id, reviewRating, reviewComment.trim()));
    } catch (err: any) {
      setReviewError(err?.response?.data?.detail || "Could not submit your review. Please try again.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!engagement?.agent.user_id) return;
    setSubmittingReport(true);
    try {
      await reportUser(engagement.agent.user_id, reportReason, reportDescription.trim());
      setReportSent(true);
      setReportDescription("");
    } catch (err) {
      console.error("Failed to submit report", err);
    } finally {
      setSubmittingReport(false);
    }
  };

  if (loading) {
    return <p style={{ color: "var(--text-muted)" }}>Loading…</p>;
  }

  if (!engagement) {
    return <p style={{ color: "var(--text-muted)" }}>Engagement not found.</p>;
  }

  const statusMeta = ENGAGEMENT_STATUS_META[engagement.status];

  return (
    <div className="space-y-6">
      <button
        onClick={() => router.push("/proposal_consent/marriage_seeker/engagements")}
        className="flex items-center gap-1.5 text-sm font-semibold"
        style={{ color: "var(--text-muted)" }}
      >
        <ArrowLeft className="w-4 h-4" /> Back to your vendors
      </button>

      {/* Hero header — package-first: the couple deals with the platform and
          the package, not directly with the vendor (no chat, no contact
          details shown) */}
      <div className="p-6 border rounded-3xl border-white/10" style={{ background: "var(--bg-card)" }}>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div
              className="flex items-center justify-center w-14 h-14 rounded-2xl text-2xl shrink-0"
              style={{ background: "var(--purple)" }}
            >
              {engagement.category.icon}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-black" style={{ color: "var(--text-primary)" }}>
                  {engagement.package?.name || engagement.category.label}
                </h2>
                {engagement.agent.verified && (
                  <span title="Verified partner"><ShieldCheck className="w-4 h-4" style={{ color: "var(--gold)" }} /></span>
                )}
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold" style={{ background: statusMeta.bg, color: statusMeta.fg }}>
                  {statusMeta.label}
                </span>
              </div>
              <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
                <span className="mr-1.5">{engagement.category.icon}</span>{engagement.category.label}
              </p>
            </div>
          </div>

          {engagement.agent.user_id && (
            <button
              onClick={() => setShowReportPanel((v) => !v)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold shrink-0"
              style={{ color: "#f87171", background: "rgba(248,113,113,0.1)" }}
            >
              <Flag className="w-3.5 h-3.5" /> Report / Block
            </button>
          )}
        </div>

        {engagement.package && (
          <div className="mt-4 p-4 border rounded-2xl space-y-3" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
            <div>
              <p className="mb-1 text-[10px] font-bold tracking-widest uppercase" style={{ color: "var(--text-faint)" }}>Package Details</p>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>{engagement.package.description}</p>
            </div>
            {engagement.package.inclusions && (
              <div>
                <p className="mb-1 text-[10px] font-bold tracking-widest uppercase" style={{ color: "var(--text-faint)" }}>Inclusions</p>
                <p className="text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>{engagement.package.inclusions}</p>
              </div>
            )}
            <div className="flex flex-wrap gap-4">
              <div>
                <p className="text-[10px] font-bold tracking-widest uppercase" style={{ color: "var(--text-faint)" }}>Price</p>
                <p className="text-sm font-bold mt-0.5" style={{ color: "var(--gold)" }}>
                  LKR {engagement.status === "requested" ? engagement.package.price : engagement.total_amount}
                </p>
              </div>
              {engagement.package.delivery_time && (
                <div>
                  <p className="text-[10px] font-bold tracking-widest uppercase" style={{ color: "var(--text-faint)" }}>Delivery Time</p>
                  <p className="text-sm font-bold mt-0.5" style={{ color: "var(--text-primary)" }}>{engagement.package.delivery_time}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {showReportPanel && (
          <div className="mt-4 rounded-2xl p-4 space-y-2.5" style={{ background: "var(--bg-input)" }}>
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold" style={{ color: "var(--text-primary)" }}>
                Report or block this vendor
              </p>
              <button onClick={() => setShowReportPanel(false)}>
                <X className="w-3.5 h-3.5" style={{ color: "var(--text-muted)" }} />
              </button>
            </div>

            {reportSent ? (
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Thanks — your report has been sent to our safety team for review. They may suspend this vendor while they look into it.
              </p>
            ) : (
              <>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs outline-none"
                  style={{ background: "var(--bg-card)", color: "var(--text-primary)", border: "1px solid rgba(255,255,255,0.1)" }}
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
                <textarea
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                  placeholder="Add any details that will help our team (optional)"
                  rows={3}
                  className="w-full px-3 py-2 rounded-xl text-xs outline-none resize-none"
                  style={{ background: "var(--bg-card)", color: "var(--text-primary)", border: "1px solid rgba(255,255,255,0.1)" }}
                />
                <button
                  onClick={handleSubmitReport}
                  disabled={submittingReport}
                  className="w-full py-2.5 rounded-xl text-xs font-bold text-white disabled:opacity-50 flex items-center justify-center gap-1.5"
                  style={{ background: "#dc2626" }}
                >
                  {submittingReport && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Submit Report
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {actionError && (
        <div className="flex items-start gap-2 px-4 py-3 text-sm font-semibold rounded-2xl" style={{ background: "rgba(239,68,68,0.1)", color: "#f87171" }}>
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {actionError}
        </div>
      )}

      {engagement.status === "requested" && (
        <div className="p-6 border rounded-3xl border-white/10 space-y-4" style={{ background: "var(--bg-card)" }}>
          <p className="flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--gold)" }}>
            <Clock className="w-4 h-4" /> Waiting for the vendor to review your request.
          </p>
          {engagement.customization_notes && (
            <div className="p-4 border rounded-2xl" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
              <p className="mb-1 text-[10px] font-bold tracking-widest uppercase" style={{ color: "var(--text-faint)" }}>What you asked for</p>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>{engagement.customization_notes}</p>
            </div>
          )}
          <button
            onClick={handleCancel}
            disabled={acting}
            className="flex items-center gap-1.5 text-sm font-semibold disabled:opacity-50"
            style={{ color: "#f87171" }}
          >
            <XCircle className="w-4 h-4" /> Withdraw request
          </button>
        </div>
      )}

      {engagement.status === "offered" && (
        <div className="p-6 border rounded-3xl border-white/10 space-y-4" style={{ background: "var(--bg-card)" }}>
          <p className="text-sm font-black" style={{ color: "var(--text-primary)" }}>Your vendor sent you an offer</p>
          {engagement.offer_notes && (
            <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>{engagement.offer_notes}</p>
          )}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 border rounded-xl text-center" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
              <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--text-faint)" }}>Total</p>
              <p className="text-sm font-black mt-1" style={{ color: "var(--text-primary)" }}>LKR {engagement.total_amount}</p>
            </div>
            <div className="p-3 border rounded-xl text-center" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
              <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--text-faint)" }}>Advance</p>
              <p className="text-sm font-black mt-1" style={{ color: "var(--gold)" }}>LKR {engagement.advance_amount}</p>
            </div>
            <div className="p-3 border rounded-xl text-center" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
              <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--text-faint)" }}>Timeline</p>
              <p className="text-sm font-black mt-1" style={{ color: "var(--text-primary)" }}>{engagement.timeline_days}d</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handlePencilBook}
              disabled={acting}
              className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold rounded-xl border disabled:opacity-50"
              style={{ color: "var(--text-primary)", borderColor: "rgba(255,255,255,0.15)" }}
            >
              <PenLine className="w-4 h-4" /> Pencil Book (hold 72h)
            </button>
            <button
              onClick={() => setPayModal("payment_advance")}
              className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold text-white rounded-xl"
              style={{ background: "var(--purple)" }}
            >
              <Wallet className="w-4 h-4" /> Pay Advance Now
            </button>
            <button
              onClick={handleCancel}
              disabled={acting}
              className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
              style={{ color: "#f87171" }}
            >
              Decline offer
            </button>
          </div>
        </div>
      )}

      {engagement.status === "held" && (() => {
        const countdown = holdCountdown(engagement.hold_expires_at);
        return (
          <div className="p-6 border rounded-3xl space-y-4" style={{ background: "rgba(245,158,11,0.06)", borderColor: "rgba(245,158,11,0.25)" }}>
            <p className="flex items-center gap-2 text-sm font-black" style={{ color: "#f59e0b" }}>
              <Clock className="w-4 h-4" />
              {countdown && !countdown.expired
                ? `Pencil booked — held for ${countdown.hours}h ${countdown.minutes}m more`
                : "Your hold is expiring…"}
            </p>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              This package is reserved for you. Pay the advance to lock it in, or cancel to release it back.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setPayModal("payment_advance")}
                className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold text-white rounded-xl"
                style={{ background: "var(--purple)" }}
              >
                <Wallet className="w-4 h-4" /> Pay Advance Now
              </button>
              <button
                onClick={handleCancel}
                disabled={acting}
                className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
                style={{ color: "#f87171" }}
              >
                <XCircle className="w-4 h-4" /> Cancel Hold
              </button>
            </div>
          </div>
        );
      })()}

      {engagement.status === "expired" && (
        <div className="p-6 border rounded-3xl border-white/10 space-y-3" style={{ background: "var(--bg-card)" }}>
          <p className="text-sm font-semibold" style={{ color: "var(--text-muted)" }}>
            Your 72-hour hold expired, so this request was released back for others to book.
          </p>
          <Link
            href="/proposal_consent/marriage_seeker/wedding-services"
            className="inline-flex items-center gap-1.5 text-sm font-bold"
            style={{ color: "var(--purple)" }}
          >
            Browse {engagement.category.label} packages again →
          </Link>
        </div>
      )}

      {(engagement.status === "in_progress" || engagement.status === "completed") && (
        <EngagementChecklist
          engagement={engagement}
          viewerRole="couple"
          onToggleItem={handleToggleItem}
          onDeleteItem={handleDeleteItem}
          onSubmitDetails={handleSubmitDetails}
          onPay={(kind) => setPayModal(kind)}
          defaultGuestCount={defaultGuestCount}
          busyKey={busyKey}
        />
      )}

      {engagement.status === "completed" && (engagement.review || engagement.viewer_role === "couple") && (
        <div className="p-6 border rounded-3xl border-white/10 space-y-4" style={{ background: "var(--bg-card)" }}>
          <h3 className="text-lg font-black" style={{ color: "var(--text-primary)" }}>
            {engagement.review ? "Your review" : "Rate your experience"}
          </h3>

          {engagement.review ? (
            <div>
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className="w-5 h-5" fill={n <= engagement.review!.rating ? "var(--gold)" : "none"} style={{ color: "var(--gold)" }} />
                ))}
              </div>
              {engagement.review.comment && (
                <p className="text-sm mt-2 leading-relaxed" style={{ color: "var(--text-muted)" }}>{engagement.review.comment}</p>
              )}
            </div>
          ) : (
            <>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setReviewRating(n)}
                    onMouseEnter={() => setReviewHoverRating(n)}
                    onMouseLeave={() => setReviewHoverRating(0)}
                    className="p-0.5"
                  >
                    <Star
                      className="w-7 h-7"
                      fill={n <= (reviewHoverRating || reviewRating) ? "var(--gold)" : "none"}
                      style={{ color: "var(--gold)" }}
                    />
                  </button>
                ))}
              </div>
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="How was your experience with this package? (optional)"
                rows={3}
                className="w-full px-3 py-2.5 rounded-xl text-sm outline-none resize-none"
                style={{ background: "var(--bg-input, rgba(255,255,255,0.05))", color: "var(--text-primary)", border: "1px solid rgba(255,255,255,0.12)" }}
              />
              {reviewError && (
                <p className="text-xs font-semibold" style={{ color: "#f87171" }}>{reviewError}</p>
              )}
              <button
                onClick={handleSubmitReview}
                disabled={submittingReview}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-50"
                style={{ background: "var(--purple)" }}
              >
                {submittingReview ? "Submitting…" : "Submit Review"}
              </button>
            </>
          )}
        </div>
      )}

      <PaymentGatewayModal
        open={payModal !== null}
        title={payModal === "payment_advance" ? "Pay Advance" : "Pay Balance"}
        subtitle={engagement.package?.name ? `${engagement.category.label} — ${engagement.package.name}` : engagement.category.label}
        amountLabel={`LKR ${payModal === "payment_advance" ? engagement.advance_amount : engagement.balance_amount}`}
        onCancel={() => setPayModal(null)}
        onSuccess={handlePaySuccess}
      />
    </div>
  );
}
