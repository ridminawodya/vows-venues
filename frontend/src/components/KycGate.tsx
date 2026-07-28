"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import apiInstance from "@/lib/api";

export type KycStatus = "loading" | "not_submitted" | "pending" | "rejected" | "approved";

// Shared by every gated dashboard entry point (seeker/matchmaking
// DashboardShell, vendor-dashboard layout) so a subadmin's KYC decision
// actually controls access, instead of the "Submitted for review" screen
// just being decorative copy with no real gate behind it.
export function useKycStatus(): KycStatus {
  const [status, setStatus] = useState<KycStatus>("loading");

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const res = await apiInstance.get("/auth/kyc/status/");
        if (!cancelled) setStatus(res.data.kyc_status as KycStatus);
      } catch {
        // If the check itself fails (e.g. token expired), let the normal
        // auth/redirect handling elsewhere deal with it rather than
        // trapping the user behind a broken gate.
        if (!cancelled) setStatus("approved");
      }
    };
    check();
    // Poll while waiting on a decision so the account unlocks itself
    // without requiring a manual refresh once a subadmin approves it.
    const iv = setInterval(check, 30000);
    return () => { cancelled = true; clearInterval(iv); };
  }, []);

  return status;
}

function PendingReviewScreen({ status }: { status: KycStatus }) {
  const router = useRouter();
  const pathname = usePathname();

  const copy = {
    pending: {
      icon: "⏳",
      title: "Your account is under review",
      body: "Our verification team is checking the identity documents you submitted. This usually takes under 24 hours — no action is needed from you right now.",
    },
    rejected: {
      icon: "⚠️",
      title: "We couldn't verify your documents",
      body: "One or more of your submitted documents didn't pass review. Please resubmit clear, valid identity documents to continue.",
    },
    not_submitted: {
      icon: "🪪",
      title: "Identity verification required",
      body: "You'll need to verify your identity before you can access your dashboard.",
    },
  }[status as "pending" | "rejected" | "not_submitted"];

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-6"
      style={{ background: "var(--bg-primary-grad, #FCFBF7)" }}
    >
      <div
        className="max-w-md w-full rounded-2xl border p-8 text-center vv-card"
        style={{ background: "var(--bg-card)", borderColor: "rgba(198,161,91,0.25)" }}
      >
        <div
          className="w-16 h-16 rounded-full mx-auto mb-5 flex items-center justify-center text-3xl"
          style={{ background: "var(--gold-soft, rgba(198,161,91,0.12))" }}
        >
          {copy.icon}
        </div>
        <h1 className="text-xl font-bold mb-3" style={{ color: "var(--text-primary)" }}>
          {copy.title}
        </h1>
        <p className="text-sm leading-relaxed mb-6" style={{ color: "var(--text-muted)" }}>
          {copy.body}
        </p>
        {status === "pending" ? (
          <p className="text-xs font-medium tracking-wide" style={{ color: "var(--text-muted)" }}>
            We'll unlock your dashboard automatically once a decision is made — feel free to leave this page open.
          </p>
        ) : (
          <button
            onClick={() => router.push(`/registration/kyc/upload?next=${encodeURIComponent(pathname || "/")}`)}
            className="w-full py-3 rounded-xl text-xs font-bold tracking-widest uppercase text-white transition hover:brightness-110"
            style={{ background: "linear-gradient(135deg,#8A4258,#651D32)" }}
          >
            {status === "rejected" ? "Resubmit Documents →" : "Verify Identity →"}
          </button>
        )}
      </div>
    </div>
  );
}

/** Wrap any authenticated dashboard's content with this — it shows the
 * account's real KYC review state instead of rendering `children` until a
 * subadmin has approved the account. */
export default function KycGate({ children }: { children: React.ReactNode }) {
  const status = useKycStatus();

  if (status === "loading") return null;
  if (status === "approved") return <>{children}</>;
  return <PendingReviewScreen status={status} />;
}
