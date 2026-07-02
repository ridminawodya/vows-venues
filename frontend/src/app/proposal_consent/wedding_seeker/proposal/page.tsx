"use client";
import { useState } from "react";
import Link from "next/link";
import { useCouple } from "../context/CoupleContext";
import { proposalsApi, formatLKR, hoursUntil, pencilPct, formatDate } from "@/lib/api";
import { useMutation } from "../hooks/useQuery";
import {
  Badge, Card, Button, Divider, StepBar, PriceRow, Alert, TimerBar,
} from "@/components/ui";

const STEPS = ["Requirements", "Proposal ready", "Pencil booking", "Advance payment", "Confirmed"];

const CAT_ICON: Record<string, string> = {
  Venue: "🏛", Photography: "📷", Catering: "🍽", Music: "🎵", Decor: "🌸",
};

function stepIndex(status: string) {
  return { pending: 1, under_review: 1, accepted: 2, pencil_booked: 2, confirmed: 3, rejected: 1, cancelled: 1 }[status] ?? 1;
}

export default function ProposalPage() {
  const { proposal, setProposal, loading, error, coupleId } = useCouple();
  const [localRejected, setLocalRejected] = useState(false);

  const acceptMutation  = useMutation(() => proposalsApi.accept(proposal!.id));
  const rejectMutation  = useMutation(() => proposalsApi.reject(proposal!.id));

  async function handleAccept() {
    const updated = await acceptMutation.mutate(undefined);
    if (updated) setProposal(updated);
  }

  async function handleReject() {
    const updated = await rejectMutation.mutate(undefined);
    if (updated) { setProposal(updated); setLocalRejected(true); }
  }

  if (loading) return <Skeleton />;
  if (error)   return <Alert type="danger" title="Error" message={error} />;
  if (!proposal) return (
    <div className="text-center py-16">
      <p className="font-display text-2xl text-[#1C1612] mb-2">No proposal yet</p>
      <p className="text-[#7A6E66] mb-6">Our team will send you a curated proposal soon.</p>
      <Link href="/proposal_consent/wedding_seeker/vendor"><Button variant="primary">Browse vendors instead</Button></Link>
    </div>
  );

  const expHours = hoursUntil(proposal.pencil_expires_at);
  const expDays  = Math.ceil(expHours / 24);
  const pct      = pencilPct(proposal.pencil_expires_at);
  const isRejected = proposal.status === "rejected" || localRejected;

  const statusBadge: Record<string, "warning"|"success"|"danger"|"info"|"neutral"> = {
    pencil_booked: "warning", confirmed: "success", rejected: "danger",
    under_review: "info", pending: "neutral", cancelled: "danger",
  };

  return (
    <div>
      <div className="flex items-start justify-between mb-2">
        <div>
          <h2 className="font-display text-2xl text-[#1C1612]">System proposal</h2>
          <p className="text-[13px] text-[#7A6E66] mt-0.5">Curated by our team based on your requirements and budget</p>
        </div>
        <Badge color={statusBadge[proposal.status] ?? "neutral"}>
          {isRejected ? "Rejected" : proposal.status === "pencil_booked" ? `Pencil booked — ${expDays}d left` : proposal.status.replace("_", " ")}
        </Badge>
      </div>

      <div className="mt-6 mb-2">
        <StepBar steps={STEPS} current={stepIndex(proposal.status)} />
      </div>

      {/* Pencil booking timer */}
      {proposal.status === "pencil_booked" && !proposal.is_expired && (
        <div className="bg-[#FEF3C7] border border-[#E2B94A]/60 rounded-xl px-4 py-3 mb-5">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[12px] font-medium text-[#92400E]">Pencil booking window</p>
            <p className="text-[12px] text-[#92400E]">{expHours}h remaining</p>
          </div>
          <TimerBar pct={pct} color={expDays <= 1 ? "danger" : "warning"} />
          <p className="text-[11px] text-[#A89F98] mt-1.5">
            Booking cancels on {formatDate(proposal.pencil_expires_at, { day: "numeric", month: "long", year: "numeric" })} if unpaid
          </p>
        </div>
      )}

      {proposal.is_expired && (
        <Alert type="danger" title="Pencil booking expired" message="This booking window has closed. Please contact support or build a new proposal." />
      )}

      <Card className="mb-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="font-medium text-[14px]">Proposal #{proposal.id}</p>
            <p className="text-[12px] text-[#A89F98] mt-0.5">{proposal.items.length} services included</p>
          </div>
        </div>

        {/* Line items */}
        <div>
          {proposal.items.map((item, i) => (
            <div key={item.id} className={`flex items-start justify-between py-3.5 ${i < proposal.items.length - 1 ? "border-b border-[#F0EBE3]" : ""}`}>
              <div className="flex items-start gap-3">
                <span className="text-[18px] mt-0.5">{CAT_ICON[item.category_name] ?? "✦"}</span>
                <div>
                  <p className="text-[13px] font-medium text-[#1C1612]">{item.vendor_name}</p>
                  <p className="text-[12px] text-[#7A6E66]">{item.package_detail?.name}</p>
                  <p className="text-[12px] text-[#A89F98]">{item.package_detail?.detail}</p>
                </div>
              </div>
              <p className="text-[13px] font-medium text-[#1C1612] shrink-0 ml-4">{formatLKR(item.price_snapshot)}</p>
            </div>
          ))}
        </div>

        <Divider />

        {/* Totals */}
        <div className="bg-[#F7F4EF] rounded-xl p-4 space-y-0.5">
          <PriceRow label="Subtotal"                       value={formatLKR(proposal.subtotal)} />
          <PriceRow label="Service fee (3%)"               value={formatLKR(proposal.service_fee)} />
          <PriceRow label="Total"                          value={formatLKR(proposal.total)} bold />
          <div className="flex justify-between items-center pt-2 mt-1">
            <span className="text-[13px] text-[#92400E] font-medium">Advance due (30%)</span>
            <span className="text-[14px] font-medium text-[#92400E]">{formatLKR(proposal.advance_amount)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[12px] text-[#A89F98]">Balance after event</span>
            <span className="text-[12px] text-[#A89F98]">{formatLKR(proposal.balance_amount)}</span>
          </div>
        </div>

        <Divider />

        {/* Action buttons */}
        {!isRejected && proposal.status !== "confirmed" && !proposal.is_expired ? (
          <div className="flex gap-3 flex-wrap">
            {(proposal.status === "pending" || proposal.status === "pencil_booked") && (
              <Link href="/payment">
                <Button variant="primary" icon={<CardIcon />}>
                  Accept &amp; pay advance
                </Button>
              </Link>
            )}
            {!["pencil_booked","confirmed"].includes(proposal.status) && (
              <>
                <Button
                  variant="primary"
                  loading={acceptMutation.loading}
                  onClick={handleAccept}
                  icon={<CheckIcon />}
                >
                  Accept proposal
                </Button>
                <Button
                  variant="danger-outline"
                  loading={rejectMutation.loading}
                  onClick={handleReject}
                  icon={<XIcon />}
                >
                  Reject — build my own
                </Button>
              </>
            )}
            {acceptMutation.error  && <p className="text-[12px] text-[#991B1B]">{acceptMutation.error}</p>}
            {rejectMutation.error  && <p className="text-[12px] text-[#991B1B]">{rejectMutation.error}</p>}
          </div>
        ) : isRejected ? (
          <Alert
            type="warning"
            title="You've rejected this proposal"
            message="You can now browse vendors and build a custom proposal."
            action={<Link href="/proposal_consent/wedding_seeker/vendor" className="shrink-0"><Button variant="primary" size="sm">Browse vendors</Button></Link>}
          />
        ) : proposal.status === "confirmed" ? (
          <Alert type="success" title="Booking confirmed!" message="Your wedding is secured. Check payment history for receipts." />
        ) : null}
      </Card>

      {/* Admin notes */}
      {proposal.admin_notes && (
        <Card>
          <p className="text-[13px] font-medium mb-2">Notes from our planner</p>
          <p className="text-[13px] text-[#7A6E66] leading-relaxed">{proposal.admin_notes}</p>
        </Card>
      )}
    </div>
  );
}

const CardIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>;
const CheckIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
const XIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;

function Skeleton() {
  return <div className="animate-pulse space-y-4"><div className="h-8 bg-[#EDE9E1] rounded-xl w-64" /><div className="h-10 bg-[#EDE9E1] rounded-xl" /><div className="h-96 bg-[#EDE9E1] rounded-2xl" /></div>;
}