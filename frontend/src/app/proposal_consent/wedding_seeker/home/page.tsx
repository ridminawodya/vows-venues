"use client";
import Link from "next/link";
import { useCouple } from "../context/CoupleContext";
import { formatLKR, daysUntil, hoursUntil, pencilPct, formatDate } from "@/lib/api";
import { Badge, Card, Button, TimerBar, Divider } from "@/components/ui";

const CAT_ICON: Record<string, string> = {
  Venue: "🏛", Photography: "📷", Catering: "🍽", Music: "🎵", Decor: "🌸",
};

export default function HomePage() {
  const { profile, proposal, loading, error } = useCouple();

  if (loading) return <PageSkeleton />;
  if (error)   return <ErrorBanner message={error} />;
  if (!profile) return null;

  const weddingDays  = daysUntil(profile.wedding_date);
  const expHours     = hoursUntil(proposal?.pencil_expires_at ?? null);
  const expDays      = Math.ceil(expHours / 24);
  const pct          = pencilPct(proposal?.pencil_expires_at ?? null);
  const groomFirst   = profile.groom_name.split(" ")[0];
  const brideFirst   = profile.bride_name.split(" ")[0];

  const statusColor: Record<string, "success"|"warning"|"danger"|"info"|"neutral"|"gold"> = {
    pencil_booked: "warning",
    confirmed:     "success",
    rejected:      "danger",
    under_review:  "info",
    pending:       "neutral",
    cancelled:     "danger",
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-3xl text-[#1C1612] mb-1">
            Welcome back, {groomFirst} &amp; {brideFirst}
          </h1>
          <p className="text-[#7A6E66] text-[14px]">Your wedding journey — all in one place</p>
        </div>
        {proposal && (
          <Badge color={statusColor[proposal.status] ?? "neutral"}>
            {proposal.status === "pencil_booked"
              ? `⏰ ${expDays}d left on pencil booking`
              : proposal.status.replace("_", " ")}
          </Badge>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        <Card>
          <p className="text-[11px] text-[#A89F98] uppercase tracking-wider mb-2">Wedding date</p>
          <p className="font-display text-2xl text-[#1C1612] mb-0.5">
            {profile.wedding_date ? formatDate(profile.wedding_date, { day: "numeric", month: "short", year: "numeric" }) : "Not set"}
          </p>
          <p className="text-[13px] text-[#A89F98]">{weddingDays} days away</p>
        </Card>

        <Card>
          <p className="text-[11px] text-[#A89F98] uppercase tracking-wider mb-2">Booking status</p>
          <p className="font-display text-2xl text-[#1C1612] mb-1">
            {proposal ? proposal.status.replace("_", " ") : "No proposal"}
          </p>
          {proposal?.pencil_expires_at && (
            <>
              <TimerBar pct={pct} color={expDays <= 1 ? "danger" : "warning"} />
              <p className="text-[12px] text-[#92400E] mt-1.5">
                Confirm by {formatDate(proposal.pencil_expires_at, { day: "numeric", month: "short" })}
              </p>
            </>
          )}
        </Card>

        <Card>
          <p className="text-[11px] text-[#A89F98] uppercase tracking-wider mb-2">Advance due</p>
          <p className="font-display text-2xl text-[#1C1612] mb-0.5">
            {proposal ? formatLKR(proposal.advance_amount) : "—"}
          </p>
          <p className="text-[13px] text-[#A89F98]">30% of total package</p>
        </Card>
      </div>

      {/* Package summary */}
      {proposal && proposal.items.length > 0 && (
        <Card className="mb-4">
          <p className="text-[13px] font-medium text-[#1C1612] mb-3">Your wedding package at a glance</p>
          <div className="flex flex-wrap gap-2 mb-4">
            {proposal.items.map(item => (
              <span key={item.id} className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#F7F4EF] border border-[#E8E2D9] rounded-full text-[12px] text-[#4A3F36]">
                <span>{CAT_ICON[item.category_name] ?? "✦"}</span>
                {item.vendor_name}
              </span>
            ))}
          </div>
          <Divider className="my-3" />
          <div className="flex gap-3">
            <Link href="/proposal_consent/wedding_seeker/proposal"><Button variant="primary">View full proposal</Button></Link>
            <Link href="/proposal_consent/wedding_seeker/payment"><Button variant="secondary">Pay advance now</Button></Link>
            <Link href="/proposal_consent/wedding_seeker/vendor"><Button variant="ghost">Browse vendors</Button></Link>
          </div>
        </Card>
      )}

      {/* Urgent banner — pencil booking */}
      {proposal?.status === "pencil_booked" && !proposal.is_expired && (
        <div className="bg-[#FEF3C7] border border-[#E2B94A] rounded-2xl p-4 flex items-center justify-between gap-4">
          <div>
            <p className="font-medium text-[13px] text-[#92400E] flex items-center gap-1.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              Action required
            </p>
            <p className="text-[13px] text-[#7A6E66] mt-0.5">
              Confirm your pencil booking within {expHours}h or it cancels automatically on {formatDate(proposal.pencil_expires_at, { day: "numeric", month: "long" })}.
            </p>
          </div>
          <Link href="/payment" className="shrink-0">
            <Button variant="primary" size="sm">Pay advance</Button>
          </Link>
        </div>
      )}

      {/* Expired banner */}
      {proposal?.is_expired && (
        <div className="bg-[#FEE2E2] border border-[#E24B4A] rounded-2xl p-4">
          <p className="font-medium text-[13px] text-[#991B1B]">Your pencil booking has expired</p>
          <p className="text-[13px] text-[#7A6E66] mt-0.5">
            Please contact our team or <Link href="/proposal_consent/wedding_seeker/vendor" className="text-[#8B1A2F] underline">build a new proposal</Link>.
          </p>
        </div>
      )}

      {/* No proposal yet */}
      {!proposal && (
        <Card>
          <p className="text-[14px] font-medium mb-2">No proposal yet</p>
          <p className="text-[13px] text-[#7A6E66] mb-3">Our team will send you a curated proposal soon, or you can browse vendors and build your own.</p>
          <Link href="/proposal_consent/wedding_seeker/vendor"><Button variant="primary">Browse vendors</Button></Link>
        </Card>
      )}
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-8 bg-[#EDE9E1] rounded-xl w-72" />
      <div className="grid grid-cols-3 gap-4">
        {[0,1,2].map(i => <div key={i} className="h-28 bg-[#EDE9E1] rounded-2xl" />)}
      </div>
      <div className="h-40 bg-[#EDE9E1] rounded-2xl" />
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="bg-[#FEE2E2] border border-[#E24B4A] rounded-2xl p-4">
      <p className="text-[13px] font-medium text-[#991B1B]">Could not load dashboard</p>
      <p className="text-[12px] text-[#7A6E66] mt-1">{message}</p>
      <p className="text-[12px] text-[#A89F98] mt-2">Make sure the Django backend is running on <code className="bg-[#F7F4EF] px-1 rounded">localhost:8000</code></p>
    </div>
  );
}