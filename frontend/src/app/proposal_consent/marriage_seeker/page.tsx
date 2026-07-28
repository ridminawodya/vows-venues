"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import apiInstance from "@/lib/api";
import { getMyCoupleProfile } from "./lib/matchApi";

const WEDDING_SERVICES_ROUTE = "/proposal_consent/marriage_seeker/wedding-services";
const COUPLE_ROOM_ROUTE = "/proposal_consent/marriage_seeker/couple-room";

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
    let cancelled = false;

    async function resolve() {
      try {
        const me = await apiInstance.get("/auth/me/");
        if (me.data.service_mode !== "matchmaking") {
          if (!cancelled) router.replace(WEDDING_SERVICES_ROUTE);
          return;
        }

        const couple = await getMyCoupleProfile();
        const confirmed = couple.exists && couple.status === "confirmed";
        if (!cancelled) router.replace(confirmed ? WEDDING_SERVICES_ROUTE : COUPLE_ROOM_ROUTE);
      } catch {
        // Can't resolve service mode / couple status — fall back to the
        // shared dashboard rather than leaving the user stuck on this page.
        if (!cancelled) router.replace(WEDDING_SERVICES_ROUTE);
      }
    }

    resolve();
    return () => {
      cancelled = true;
    };
  }, [router]);

  return <p style={{ color: "var(--text-muted)" }}>Loading…</p>;
}
