"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import DashboardShell from "../DashboardShell";
import { getMyCoupleProfile } from "./lib/matchApi";
import apiInstance from "@/lib/api";

// This page is just a router, not a destination: wedding-only signups
// (service_mode='wedding_only', chosen via ServiceModeGate and set to
// skip matchmaking entirely) go straight to Wedding Services — they never
// pair into a CoupleProfile, so the couple-status check below doesn't
// apply to them at all. Matchmaking users without a CONFIRMED
// CoupleProfile get sent to Couple Room to chat/confirm first (which also
// hosts the swipe/browse UI). Once confirmed, they land in the same
// shared Wedding Services area that wedding-only signups land in — see
// ServiceModeGate.tsx.
export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    async function checkCoupleStatus() {
      try {
        // Read service_mode from the server (not localStorage — that's
        // per-browser and can't be trusted as the source of truth here).
        const me = await apiInstance.get("/auth/me/");
        if (me.data.service_mode === "wedding_only") {
          router.push("/proposal_consent/marriage_seeker/wedding-services");
          return;
        }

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
