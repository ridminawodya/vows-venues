"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// This page is just a router, not a destination: wedding-only signups
// (service_mode='wedding_only', set explicitly during registration — see
// AppStateContext.chooseServiceMode) go straight to Wedding Services — they
// never pair into a CoupleProfile, so the couple-status check below doesn't
// apply to them at all. Matchmaking users without a CONFIRMED
// CoupleProfile get sent to Couple Room to chat/confirm first (which also
// hosts the swipe/browse UI). Once confirmed, they land in the same
// shared Wedding Services area that wedding-only signups land in.
export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/proposal_consent/marriage_seeker/wedding-services");
  }, [router]);

  return <p style={{ color: "var(--text-muted)" }}>Loading…</p>;
}
