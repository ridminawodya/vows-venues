"use client";
import { useState } from "react";
import { useCouple } from "../context/CoupleContext";
import { useQuery, useMutation } from "../hooks/useQuery";
import { paymentsApi, formatLKR, hoursUntil, pencilPct, formatDate } from "@/lib/api";
import type { PaymentMethod, Payment } from "@/lib/types";
import { Badge, Card, Button, Divider, StepBar, PriceRow, TimerBar, Alert } from "@/components/ui";

const STEPS = ["Proposal accepted", "Advance payment", "Event day", "Final payment"];

function stepIndex(status: string) {
  return { pencil_booked: 1, confirmed: 2 }[status] ?? 0;
}

export default function PaymentPage() {
  const { proposal, setProposal, refreshProposals } = useCouple();
  const [method,    setMethod]    = useState<PaymentMethod>("ezcash");
  const [reference, setReference] = useState("");
  const [paidPayment, setPaidPayment] = useState<Payment | null>(null);

  // Load existing payments for this proposal
  const { data: paymentsData, refetch: refetchPayments } = useQuery(
    ["payments", proposal?.id],
    () => proposal ? paymentsApi.list(proposal.id) : Promise.resolve(null)
  );

  const payments = paymentsData?.results ?? [];
  const advancePaid = payments.find(p => p.payment_type === "advance" && p.status === "success");
  const confirmed   = proposal?.status === "confirmed" || !!advancePaid || !!paidPayment;

  const initiateMutation = useMutation(async () => {
    if (!proposal) throw new Error("No proposal");
    const payment = await paymentsApi.initiate({
      proposal_id:  proposal.id,
      payment_type: "advance",
      method,
      reference,
    });
    // Simulate gateway confirmation
    const confirmed = await paymentsApi.confirm(payment.id, `GW-${Date.now()}`);
    return confirmed;
  });

  async function handlePay() {
    const result = await initiateMutation.mutate(undefined);
    if (result) {
      setPaidPayment(result);
      await refreshProposals();
      refetchPayments();
    }
  }

  const expHours = hoursUntil(proposal?.pencil_expires_at ?? null);
  const expDays  = Math.ceil(expHours / 24);
  const pct      = pencilPct(proposal?.pencil_expires_at ?? null);

  const METHOD_LABELS: Record<PaymentMethod, string> = {
    ezcash: "eZ Cash", bank: "Bank transfer", card: "Card",
  };
  const METHOD_PLACEHOLDERS: Record<PaymentMethod, string> = {
    ezcash: "07X XXX XXXX", bank: "BOC / Sampath account number", card: "•••• •••• •••• ••••",
  };

  if (!proposal) return (
    <div className="text-center py-16">
      <p className="font-display text-2xl text-[#1C1612] mb-2">No proposal to pay for</p>
      <p className="text-[#7A6E66]">Accept a proposal first, then return here to pay.</p>
    </div>
  );

  return (
    <div>
      <div className="flex items-start justify-between mb-2">
        <div>
          <h2 className="font-display text-2xl text-[#1C1612]">Payment</h2>
          <p className="text-[13px] text-[#7A6E66] mt-0.5">Secure your date with a 30% advance — balance settles after the event</p>
        </div>
        <Badge color={confirmed ? "success" : "warning"}>
          {confirmed ? "Booking confirmed" : `${expDays}d to confirm`}
        </Badge>
      </div>

      <div className="mt-6 mb-2">
        <StepBar steps={STEPS} current={confirmed ? 2 : stepIndex(proposal.status)} />
      </div>

      {confirmed && (
        <div className="mb-5">
          <Alert type="success" title="Payment confirmed — booking is permanent" message="Receipt sent to your email. All vendors have been notified." />
        </div>
      )}

      <div className="grid grid-cols-2 gap-5 items-start">
        {/* Advance payment */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <p className="text-[14px] font-medium text-[#1C1612]">Advance payment</p>
            <Badge color={confirmed ? "success" : "warning"}>{confirmed ? "Paid" : "Due now"}</Badge>
          </div>

          {!confirmed && proposal.pencil_expires_at && (
            <div className="bg-[#FEF3C7] rounded-xl p-3 mb-4">
              <div className="flex justify-between mb-1.5">
                <p className="text-[12px] font-medium text-[#92400E]">Pencil booking window</p>
                <p className="text-[12px] text-[#92400E]">{expHours}h left</p>
              </div>
              <TimerBar pct={pct} color={expDays <= 1 ? "danger" : "warning"} />
              <p className="text-[11px] text-[#A89F98] mt-1.5">
                Cancels {formatDate(proposal.pencil_expires_at, { day: "numeric", month: "long", year: "numeric" })}
              </p>
            </div>
          )}

          <div className="bg-[#F7F4EF] rounded-xl p-4 mb-4">
            <PriceRow label="Package total"    value={formatLKR(proposal.total)} />
            <PriceRow label="Advance (30%)"    value={formatLKR(proposal.advance_amount)} bold />
            <PriceRow label="Balance after event" value={formatLKR(proposal.balance_amount)} muted />
          </div>

          {!confirmed ? (
            <>
              <Divider />
              <p className="text-[13px] font-medium mb-3">Pay via</p>
              <div className="flex gap-2 mb-4">
                {(["ezcash", "bank", "card"] as PaymentMethod[]).map(m => (
                  <button
                    key={m}
                    onClick={() => setMethod(m)}
                    className={`flex-1 py-2 px-2 rounded-xl text-[12px] font-medium border transition-all
                      ${method === m ? "border-[#8B1A2F] bg-[#FAECEE] text-[#8B1A2F]" : "border-[#E8E2D9] text-[#7A6E66] hover:border-[#C4607A]"}`}
                  >
                    {METHOD_LABELS[m]}
                  </button>
                ))}
              </div>
              <div className="mb-4">
                <label className="block text-[12px] text-[#7A6E66] mb-1">{METHOD_LABELS[method]} reference</label>
                <input
                  value={reference}
                  onChange={e => setReference(e.target.value)}
                  placeholder={METHOD_PLACEHOLDERS[method]}
                  className="w-full px-3 py-2 bg-[#F7F4EF] border border-[#D4CEBE] rounded-[10px] text-[14px] text-[#1C1612] placeholder-[#A89F98] focus:border-[#8B1A2F] focus:ring-2 focus:ring-[#8B1A2F]/10 outline-none transition-all"
                />
              </div>
              <Button
                variant="primary"
                className="w-full justify-center"
                onClick={handlePay}
                loading={initiateMutation.loading}
                disabled={!reference.trim()}
                icon={!initiateMutation.loading ? <LockIcon /> : undefined}
              >
                {initiateMutation.loading ? "Processing…" : `Pay ${formatLKR(proposal.advance_amount)}`}
              </Button>
              {initiateMutation.error && (
                <p className="text-[11px] text-[#991B1B] text-center mt-2">{initiateMutation.error}</p>
              )}
              <p className="text-[11px] text-[#A89F98] text-center mt-2">Encrypted · booking secured instantly on payment</p>
            </>
          ) : (
            <div className="text-center py-4">
              <div className="w-12 h-12 rounded-full bg-[#D8F0E7] flex items-center justify-center mx-auto mb-2">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2D6A4F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
              <p className="font-medium text-[#2D6A4F] text-[14px]">{formatLKR(proposal.advance_amount)} paid</p>
              <p className="text-[12px] text-[#A89F98] mt-0.5">Receipt sent to your email</p>
            </div>
          )}
        </Card>

        {/* Right column */}
        <div className="space-y-4">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <p className="text-[14px] font-medium text-[#1C1612]">Final payment</p>
              <Badge color="neutral">Due after event</Badge>
            </div>
            <div className="bg-[#F7F4EF] rounded-xl p-4 mb-4">
              <PriceRow label="Package total" value={formatLKR(proposal.total)} />
              <PriceRow label={confirmed ? "Advance paid" : "Advance (30%)"} value={`− ${formatLKR(proposal.advance_amount)}`} />
              <PriceRow label="Balance due"   value={formatLKR(proposal.balance_amount)} bold />
            </div>
            <p className="text-[12px] text-[#7A6E66] mb-4 leading-relaxed">
              Final payment window opens 3 days after the event. You'll receive a payment link via SMS and email.
            </p>
            <Button variant="secondary" className="w-full justify-center opacity-50 cursor-not-allowed" disabled>
              Pay balance — not yet due
            </Button>
          </Card>

          {/* Payment history */}
          <Card>
            <p className="text-[13px] font-medium mb-3">Payment history</p>
            {payments.length === 0 && !paidPayment ? (
              <p className="text-[12px] text-[#A89F98] text-center py-6">No payments recorded yet</p>
            ) : (
              <div className="space-y-1">
                {[...(paidPayment ? [paidPayment] : []), ...payments.filter(p => p.id !== paidPayment?.id)].map(p => (
                  <div key={p.id} className="flex justify-between items-start py-2.5 border-b border-[#F0EBE3] last:border-none">
                    <div>
                      <p className="text-[13px] font-medium text-[#1C1612]">
                        {p.payment_type === "advance" ? "Advance payment" : "Final payment"}
                      </p>
                      <p className="text-[11px] text-[#A89F98]">
                        {METHOD_LABELS[p.method as PaymentMethod]} · {p.paid_at ? formatDate(p.paid_at, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "pending"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-[13px] font-medium ${p.status === "success" ? "text-[#2D6A4F]" : "text-[#7A6E66]"}`}>
                        {formatLKR(p.amount)}
                      </p>
                      <Badge color={p.status === "success" ? "success" : p.status === "failed" ? "danger" : "neutral"}>
                        {p.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

const LockIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>;