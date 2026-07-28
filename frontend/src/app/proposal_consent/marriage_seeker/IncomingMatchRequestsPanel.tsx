"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { Inbox, CheckCircle2, XCircle, Send, Camera } from "lucide-react";
import { useAppState } from "../AppStateContext";
import PaymentGatewayModal from "../PaymentGatewayModal";
import { listMyInterests, respondToInterest, unlockPhoto, MatchInterestDTO } from "./lib/matchApi";

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  accepted: "bg-violet-50 text-[#a93c49] border-violet-200",
  declined: "bg-rose-50 text-rose-700 border-rose-200",
  withdrawn: "bg-zinc-50 text-zinc-500 border-zinc-200",
};

export default function IncomingMatchRequestsPanel() {
  const { triggerNotification } = useAppState();
  const [interests, setInterests] = useState<MatchInterestDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState<number | null>(null);

  const refresh = async () => {
    try {
      setInterests(await listMyInterests());
    } catch (err) {
      console.error("Failed to load match interests", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const incoming = interests.filter((i) => i.direction === "received");
  const outgoing = interests.filter((i) => i.direction === "sent");

  const handleRespond = async (interest: MatchInterestDTO, action: "accept" | "decline") => {
    try {
      await respondToInterest(interest.id, action);
      triggerNotification(
        action === "accept" ? "Request Accepted" : "Request Declined",
        action === "accept"
          ? "You accepted their interest."
          : "You declined their request — they won't be able to chat with you.",
        action === "accept" ? "consent" : "alert"
      );
      refresh();
    } catch (err) {
      console.error("Failed to respond to request", err);
      triggerNotification("Error", "Could not respond to this request. Please try again.");
    }
  };

  const handleUnlock = async () => {
    if (payingId == null) return;
    try {
      await unlockPhoto(payingId);
      triggerNotification("Chat Unlocked", "Photo and contact details are unlocked — you can now chat.", "consent");
      refresh();
    } catch (err) {
      console.error("Failed to unlock photo", err);
      const message =
        (axios.isAxiosError(err) && (err.response?.data as { error?: string } | undefined)?.error) ||
        "Could not unlock the photo. Please try again.";
      triggerNotification("Payment Failed", message);
    } finally {
      setPayingId(null);
    }
  };

  if (loading) {
    return (
      <div className="rounded-3xl shadow-sm p-6 text-sm font-medium border border-white/10" style={{ background: "var(--bg-card)", color: "var(--text-faint)" }}>
        Loading your requests…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Incoming requests — need my response */}
      <div className="rounded-3xl shadow-sm overflow-hidden border border-white/10" style={{ background: "var(--bg-card)" }}>
        <div className="px-6 py-4 border-b border-white/10 flex items-center gap-3">
          <Inbox className="w-4 h-4" style={{ color: "var(--gold)" }} />
          <h3 className="text-sm font-black uppercase tracking-wider" style={{ color: "var(--text-primary)" }}>
            Incoming Requests {incoming.length > 0 && `(${incoming.length})`}
          </h3>
        </div>
        <div className="p-6 space-y-3">
          {incoming.length === 0 && (
            <p className="text-sm font-medium" style={{ color: "var(--text-faint)" }}>No one has requested to view your profile yet.</p>
          )}
          {incoming.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-4 border border-white/10 rounded-2xl px-5 py-4" style={{ background: "var(--bg-input)" }}>
              <div>
                <p className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>{r.initiator_name}</p>
                <span className={`inline-flex items-center gap-1 mt-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${statusStyles[r.status]}`}>
                  {r.status}
                </span>
              </div>
              {r.status === "pending" && (
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    onClick={() => handleRespond(r, "accept")}
                    className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition-colors flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                  </button>
                  <button
                    onClick={() => handleRespond(r, "decline")}
                    className="px-4 py-2 border border-white/10 text-xs font-bold rounded-xl hover:bg-white/5 transition-colors flex items-center gap-1.5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <XCircle className="w-3.5 h-3.5" /> Decline
                  </button>
                </div>
              )}
              {r.contact_unlocked && (
                <span className="text-xs font-bold text-emerald-500 flex-shrink-0">Chat unlocked</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Outgoing — sent by me, informational only (full interaction lives on the match card itself) */}
      <div className="rounded-3xl shadow-sm overflow-hidden border border-white/10" style={{ background: "var(--bg-card)" }}>
        <div className="px-6 py-4 border-b border-white/10 flex items-center gap-3">
          <Send className="w-4 h-4" style={{ color: "var(--gold)" }} />
          <h3 className="text-sm font-black uppercase tracking-wider" style={{ color: "var(--text-primary)" }}>
            Your Sent Requests {outgoing.length > 0 && `(${outgoing.length})`}
          </h3>
        </div>
        <div className="p-6 space-y-3">
          {outgoing.length === 0 && (
            <p className="text-sm font-medium" style={{ color: "var(--text-faint)" }}>You haven't sent any requests yet.</p>
          )}
          {outgoing.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-4 border border-white/10 rounded-2xl px-5 py-4" style={{ background: "var(--bg-input)" }}>
              <p className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>{r.target_name}</p>
              <div className="flex items-center gap-2 flex-shrink-0">
                {!r.contact_unlocked && !["declined", "withdrawn"].includes(r.status) && (
                  <button
                    onClick={() => setPayingId(r.id)}
                    className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 text-white text-xs font-bold rounded-xl hover:shadow-md transition-all flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5" /> Unlock Photo & Chat — Rs. 500
                  </button>
                )}
                <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${statusStyles[r.status]}`}>
                  {r.contact_unlocked ? "Matched" : r.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <PaymentGatewayModal
        open={payingId != null}
        title="Unlock Profile Photo"
        subtitle="One-time payment"
        amountLabel="Rs. 500"
        onCancel={() => setPayingId(null)}
        onSuccess={handleUnlock}
      />
    </div>
  );
}