"use client";

import React, { useEffect, useRef, useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import apiInstance from "@/lib/api";

interface ChatMessage {
  id: string;
  sender_id: number;
  content: string;
  read_at: string | null;
  created_at: string;
}

/**
 * Support chat with the platform's subadmin — a plain 2-party
 * messaging.Conversation like any other, just auto-started against
 * whichever user /auth/support-agent/ resolves to instead of a peer
 * picked by the user.
 */
export default function SupportChat() {
  const [myUserId, setMyUserId] = useState<number | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [agentName, setAgentName] = useState<string>("Support");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiInstance.get("/auth/me/").then(res => setMyUserId(res.data.id)).catch(() => setMyUserId(null));
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      setLoading(true);
      setError(null);
      try {
        const agentRes = await apiInstance.get("/auth/support-agent/");
        if (cancelled) return;
        const agent = agentRes.data;
        setAgentName(`${agent.first_name} ${agent.last_name}`.trim() || "Support");

        const convoRes = await apiInstance.post("/messaging/conversations/", { user_id: agent.id });
        if (cancelled) return;
        setConversationId(convoRes.data.conversation_id);
      } catch (err) {
        console.error("Failed to start support conversation", err);
        if (!cancelled) setError("Support chat is unavailable right now.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => { cancelled = true };
  }, []);

  useEffect(() => {
    if (!conversationId) return;
    let cancelled = false;
    async function loadMessages() {
      try {
        const res = await apiInstance.get(`/messaging/conversations/${conversationId}/messages/`);
        if (!cancelled) setMessages(res.data);
      } catch (err) {
        console.error("Failed to load support messages", err);
      }
    }
    loadMessages();
    const interval = setInterval(loadMessages, 5000);
    return () => { cancelled = true; clearInterval(interval) };
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!conversationId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await apiInstance.post(`/messaging/conversations/${conversationId}/messages/`, { content: draft.trim() });
      setMessages(prev => [...prev, res.data]);
      setDraft("");
    } catch (err) {
      console.error("Failed to send support message", err);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <p style={{ color: "var(--text-muted)" }}>Connecting to support…</p>;
  }

  if (error || !conversationId) {
    return (
      <div className="rounded-3xl p-10 border border-white/10 flex flex-col items-center gap-3 text-center" style={{ background: "var(--bg-card)" }}>
        <MessageCircle className="w-7 h-7" style={{ color: "var(--text-faint)" }} />
        <p style={{ color: "var(--text-muted)" }}>{error ?? "Support chat is unavailable right now."}</p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-white/10 flex flex-col overflow-hidden" style={{ background: "var(--bg-card)" }}>
      <div className="p-4 border-b border-white/10 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
          <MessageCircle className="w-4 h-4" style={{ color: "var(--gold)" }} />
        </div>
        <div>
          <p className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>{agentName}</p>
          <p className="text-xs" style={{ color: "var(--text-faint)" }}>Vows &amp; Venues Support</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2 min-h-[320px] max-h-[480px]" style={{ background: "var(--bg-input)" }}>
        {messages.length === 0 && (
          <p className="text-sm text-center mt-8" style={{ color: "var(--text-faint)" }}>
            Send a message and our team will get back to you here.
          </p>
        )}
        {messages.map(m => {
          const mine = myUserId != null && String(m.sender_id) === String(myUserId);
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className="max-w-[75%] p-3 rounded-xl text-sm"
                style={{
                  background: mine ? "var(--purple, #651D32)" : "var(--bg-card)",
                  color: mine ? "white" : "var(--text-primary)",
                  borderTopRightRadius: mine ? 4 : undefined,
                  borderTopLeftRadius: mine ? undefined : 4,
                }}
              >
                {m.content}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="p-4 border-t border-white/10 flex gap-2">
        <input
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleSend()}
          placeholder="Describe your issue…"
          className="flex-1 px-4 py-2.5 rounded-xl text-sm outline-none"
          style={{ background: "var(--bg-card)", color: "var(--text-primary)", border: "1px solid rgba(255,255,255,0.1)" }}
        />
        <button
          onClick={handleSend}
          disabled={sending || !draft.trim()}
          className="px-4 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-50"
          style={{ background: "var(--purple, #651D32)" }}
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
