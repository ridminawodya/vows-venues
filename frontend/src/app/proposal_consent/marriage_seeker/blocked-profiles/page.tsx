"use client";

import React, { useEffect, useState } from "react";
import { ShieldOff, Unlock } from "lucide-react";

import DashboardShell from "../../DashboardShell";
import { listBlockedProfiles, unblockProfile, BlockedProfileItem } from "../lib/weddingApi";

export default function BlockedProfilesPage() {
  const [blocked, setBlocked] = useState<BlockedProfileItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setBlocked(await listBlockedProfiles());
    } catch (err) {
      console.error("Failed to load blocked profiles", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUnblock = async (id: number) => {
    try {
      await unblockProfile(id);
      setBlocked((prev) => prev.filter((b) => b.id !== id));
    } catch (err) {
      console.error("Failed to unblock profile", err);
    }
  };

  return (
    <DashboardShell>
      <div className="rounded-3xl p-6 border border-white/10" style={{ background: "var(--bg-card)" }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
            <ShieldOff className="w-5 h-5" style={{ color: "var(--gold)" }} />
          </div>
          <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>Blocked Profiles</h2>
        </div>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          Profiles you've blocked won't be able to view or contact you.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {loading ? (
          <p style={{ color: "var(--text-muted)" }}>Loading...</p>
        ) : blocked.length === 0 ? (
          <p style={{ color: "var(--text-muted)" }}>You haven't blocked any profiles.</p>
        ) : (
          blocked.map((b) => (
            <div key={b.id} className="rounded-2xl p-4 border border-white/10 flex items-center justify-between" style={{ background: "var(--bg-card)" }}>
              <div>
                <p className="font-bold" style={{ color: "var(--text-primary)" }}>Profile ID: {b.blocked_user}</p>
                <p className="text-xs" style={{ color: "var(--text-faint)" }}>
                  {b.blocked_user_name} · Blocked {new Date(b.created_at).toLocaleDateString()}
                </p>
              </div>
              <button
                onClick={() => handleUnblock(b.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold"
                style={{ background: "var(--purple)", color: "white" }}
              >
                <Unlock className="w-3.5 h-3.5" /> Unblock
              </button>
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
