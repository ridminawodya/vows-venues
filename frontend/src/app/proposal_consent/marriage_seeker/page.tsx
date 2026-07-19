"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import DashboardShell from "../DashboardShell";
import { getMyCoupleProfile } from "./lib/matchApi";

// This page is just a router, not a destination: anyone without a
// CONFIRMED CoupleProfile gets sent to Couple Room to chat/confirm first
// (which also hosts the swipe/browse UI). Once confirmed, they're sent
// into the same shared Wedding Services area that direct (non-matchmaking)
// signups land in — see ServiceModeGate.tsx.
export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    async function checkCoupleStatus() {
      try {
        const couple = await getMyCoupleProfile();
        if (couple.exists && couple.status === "confirmed") {
          router.push("/proposal_consent/marriage_seeker/wedding-services");
          return;
        }
        router.push("/proposal_consent/marriage_seeker/couple-room");
      } catch (error) {
        console.error("Couple status check failed", error);
        // Fail safe: if the check itself errors, still send them to
        // Couple Room rather than silently letting them through.
        router.push("/proposal_consent/marriage_seeker/couple-room");
      }
    }
    checkCoupleStatus();
  }, [router]);

  return (
    <DashboardShell>
      <p style={{ color: "var(--text-muted)" }}>Loading…</p>
    </DashboardShell>
  );
}
