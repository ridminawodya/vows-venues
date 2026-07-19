"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, Users, Sparkles, LogOut, Loader2 } from "lucide-react";

import { getFamilyDashboard, FamilyDashboardData } from "../marriage_seeker/lib/weddingApi";

// Read-only landing page for role='family' accounts, invited by a couple
// via the Family Members tab. Deliberately NOT wrapped in DashboardShell —
// that shell is the couple's own editable dashboard; a family member gets
// a view-only summary here and nothing else, no matter what URL they try.
export default function FamilyMemberPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<FamilyDashboardData | null>(null);

  useEffect(() => {
    async function load() {
      try {
        setData(await getFamilyDashboard());
      } catch (err) {
        console.error("Failed to load family dashboard", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    router.push("/registration/login");
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col items-center px-4 py-10"
      style={{ background: "var(--bg-primary-grad, #1a0f2e)" }}
    >
      <div className="w-full max-w-xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full border flex items-center justify-center"
              style={{ borderColor: "var(--gold-soft, rgba(212,175,55,0.4))" }}
            >
              <Heart className="w-4 h-4" style={{ color: "var(--gold, #d4af37)" }} />
            </div>
            <span className="text-sm font-black tracking-widest uppercase" style={{ color: "var(--text-primary, #fff)" }}>
              Vows &amp; Venues
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-xl hover:bg-white/10 transition-colors"
            style={{ color: "var(--text-muted, #ccc)" }}
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>

        {loading ? (
          <div className="flex items-center gap-2" style={{ color: "var(--text-muted, #ccc)" }}>
            <Loader2 className="w-4 h-4 animate-spin" /> Loading…
          </div>
        ) : !data?.linked ? (
          <div
            className="rounded-3xl p-10 border border-white/10 text-center"
            style={{ background: "var(--bg-card, rgba(255,255,255,0.05))" }}
          >
            <p className="text-sm" style={{ color: "var(--text-muted, #ccc)" }}>
              You haven't been linked to a couple's wedding yet. Ask them to add you as a family
              member (using this account's email) from their dashboard's Family Members tab.
            </p>
          </div>
        ) : (
          <>
            <div
              className="rounded-3xl p-6 border border-white/10"
              style={{ background: "var(--bg-card, rgba(255,255,255,0.05))" }}
            >
              <div className="flex items-center gap-3 mb-1">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: "var(--gold-soft, rgba(212,175,55,0.15))" }}
                >
                  <Users className="w-5 h-5" style={{ color: "var(--gold, #d4af37)" }} />
                </div>
                <h1 className="text-2xl font-black" style={{ color: "var(--text-primary, #fff)" }}>
                  {data.owner_name}'s Wedding
                </h1>
              </div>
              <p className="text-sm" style={{ color: "var(--text-muted, #ccc)" }}>
                You're viewing this as their {data.relation?.toLowerCase() || "family member"} — view only.
              </p>
            </div>

            <div
              className="rounded-3xl p-6 border border-white/10 space-y-4"
              style={{ background: "var(--bg-card, rgba(255,255,255,0.05))" }}
            >
              <div className="flex items-center justify-between py-2 border-b border-white/5">
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--text-faint, #999)" }}>
                  Couple Status
                </span>
                <span className="text-sm font-semibold" style={{ color: "var(--text-primary, #fff)" }}>
                  {data.couple_status === "confirmed"
                    ? "Confirmed Couple"
                    : data.couple_status === "pending"
                    ? "Pending Confirmation"
                    : "Not Matched Yet"}
                </span>
              </div>
              {data.partner_name && (
                <div className="flex items-center justify-between py-2 border-b border-white/5">
                  <span className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--text-faint, #999)" }}>
                    Partner
                  </span>
                  <span className="text-sm font-semibold" style={{ color: "var(--text-primary, #fff)" }}>
                    {data.partner_name}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between py-2">
                <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: "var(--text-faint, #999)" }}>
                  <Sparkles className="w-3.5 h-3.5" /> Wedding Services
                </span>
                <span className="text-sm font-semibold" style={{ color: data.wedding_services_unlocked ? "#4ade80" : "var(--text-primary, #fff)" }}>
                  {data.wedding_services_unlocked ? "Unlocked" : "Not unlocked yet"}
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
