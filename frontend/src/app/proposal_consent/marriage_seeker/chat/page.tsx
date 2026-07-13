"use client";

import React, { useEffect, useState } from "react";
import { Lock, MessageCircle, Send, CheckCircle2, Clock } from "lucide-react";

import DashboardShell from "../../DashboardShell";
import {
  listChatRequests,
  sendChatRequest,
  acceptChatRequest,
  declineChatRequest,
  ChatRequestItem,
} from "../lib/weddingApi";

export default function ChatPage() {
  const [requests, setRequests] = useState<ChatRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("Hi! Would you like to start chatting?");

  const load = async () => {
    setLoading(true);
    try {
      setRequests(await listChatRequests());
    } catch (err) {
      console.error("Failed to load chat requests", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const latest = requests[0];
  const isUnlocked = latest?.status === "accepted";

  const handleSendRequest = async () => {
    setSending(true);
    try {
      await sendChatRequest(message);
      await load();
    } catch (err) {
      console.error("Failed to send chat request", err);
    } finally {
      setSending(false);
    }
  };

  const handleRespond = async (id: number, action: "accept" | "decline") => {
    try {
      if (action === "accept") await acceptChatRequest(id);
      else await declineChatRequest(id);
      await load();
    } catch (err) {
      console.error("Failed to respond to chat request", err);
    }
  };

  return (
    <DashboardShell>
      <div className="rounded-3xl p-6 border border-white/10" style={{ background: "var(--bg-card)" }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
            <MessageCircle className="w-5 h-5" style={{ color: "var(--gold)" }} />
          </div>
          <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>Chat</h2>
        </div>
      </div>

      {loading ? (
        <p style={{ color: "var(--text-muted)" }}>Loading...</p>
      ) : isUnlocked ? (
        <div className="rounded-3xl p-10 border border-white/10 flex flex-col items-center gap-3 text-center" style={{ background: "var(--bg-card)" }}>
          <CheckCircle2 className="w-10 h-10 text-emerald-400" />
          <p className="font-bold" style={{ color: "var(--text-primary)" }}>Chat unlocked!</p>
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Your messaging thread is ready. Connect your chat UI here.
          </p>
        </div>
      ) : latest && latest.status === "pending" ? (
        <div className="rounded-3xl p-10 border border-white/10 flex flex-col items-center gap-3 text-center" style={{ background: "var(--bg-card)" }}>
          <Clock className="w-10 h-10" style={{ color: "var(--gold)" }} />
          <p className="font-bold" style={{ color: "var(--text-primary)" }}>Chat request pending</p>
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Waiting for your match to accept your chat request.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl p-10 border border-white/10 flex flex-col items-center gap-4 text-center" style={{ background: "var(--bg-card)" }}>
          <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: "var(--bg-input)" }}>
            <Lock className="w-7 h-7" style={{ color: "var(--text-faint)" }} />
          </div>
          <p className="font-bold" style={{ color: "var(--text-primary)" }}>Chat is Locked</p>
          <p className="text-sm max-w-sm" style={{ color: "var(--text-muted)" }}>
            Send a chat request to your match. Once they accept, you'll be able to message each other here.
          </p>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={2}
            className="w-full max-w-sm p-3 rounded-xl text-sm outline-none resize-none"
            style={{ background: "var(--bg-input)", color: "var(--text-primary)", border: "1px solid rgba(255,255,255,0.1)" }}
          />
          <button
            onClick={handleSendRequest}
            disabled={sending}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white disabled:opacity-60"
            style={{ background: "var(--purple)" }}
          >
            <Send className="w-4 h-4" /> {sending ? "Sending..." : "Send Chat Request"}
          </button>
        </div>
      )}

      {/* Incoming requests awaiting my response */}
      {requests.filter((r) => r.status === "pending").length > 0 && (
        <div className="rounded-2xl p-5 border border-white/10" style={{ background: "var(--bg-card)" }}>
          <p className="text-xs font-black uppercase tracking-wider mb-3" style={{ color: "var(--text-faint)" }}>
            Incoming chat requests
          </p>
          <div className="space-y-2">
            {requests
              .filter((r) => r.status === "pending")
              .map((r) => (
                <div key={r.id} className="flex items-center justify-between p-3 rounded-xl" style={{ background: "var(--bg-input)" }}>
                  <p className="text-sm" style={{ color: "var(--text-primary)" }}>{r.message || "Wants to chat with you"}</p>
                  <div className="flex gap-2">
                    <button onClick={() => handleRespond(r.id, "accept")} className="px-3 py-1.5 rounded-lg text-xs font-bold text-white" style={{ background: "var(--purple)" }}>
                      Accept
                    </button>
                    <button onClick={() => handleRespond(r.id, "decline")} className="px-3 py-1.5 rounded-lg text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                      Decline
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
