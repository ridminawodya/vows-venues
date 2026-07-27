// FULL REPLACEMENT — proposal_consent/marriage_seeker/chat/page.tsx
//
// Replaces the old chat-request cycle (listChatRequests/sendChatRequest/
// accept/decline from lib/weddingApi.ts) with real conversations. A
// conversation is created automatically once two people are actually a
// couple — either a matchmaking MatchInterest reaching contact_unlocked,
// or a wedding.CoupleProfile being confirmed (direct partner invite) —
// there is no separate "chat request" handshake anymore.
"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Lock, MessageCircle, Send } from "lucide-react";

import {
  listConversations,
  fetchMessages,
  sendMessage,
  ConversationSummary,
  ChatMessage,
} from "../lib/matchApi";
import apiInstance from "@/lib/api";

export default function ChatPage() {
  const searchParams = useSearchParams();
  const preselectedId = searchParams.get("conversation");
  // Not read from useAuthStore: /auth/login/ never actually returns a
  // `user` object (issue_tokens() returns flat {access, refresh, role,
  // name, email, profile_complete}), so setAuth's `user` argument is
  // always undefined and the store's user.id is never populated. /auth/me/
  // is the same source of truth other pages in this app already use
  // (AppStateContext, marriage_seeker/page.tsx) for this reason.
  const [myUserId, setMyUserId] = useState<number | null>(null);

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(preselectedId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiInstance
      .get("/auth/me/")
      .then((res) => setMyUserId(res.data.id))
      .catch(() => setMyUserId(null));
  }, []);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const convos = await listConversations();
        setConversations(convos);
        if (!activeId && convos.length > 0) {
          setActiveId(convos[0].id);
        }
      } catch (err) {
        console.error("Failed to load conversations", err);
      } finally {
        setLoading(false);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeId) return;
    let cancelled = false;
    async function loadMessages() {
      try {
        const msgs = await fetchMessages(activeId as string);
        if (!cancelled) setMessages(msgs);
      } catch (err) {
        console.error("Failed to load messages", err);
      }
    }
    loadMessages();
    const interval = setInterval(loadMessages, 5000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!activeId || !draft.trim()) return;
    setSending(true);
    try {
      const msg = await sendMessage(activeId, draft.trim());
      setMessages((prev) => [...prev, msg]);
      setDraft("");
    } catch (err) {
      console.error("Failed to send message", err);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <p style={{ color: "var(--text-muted)" }}>Loading…</p>;
  }

  if (conversations.length === 0) {
    return (
      <div className="rounded-3xl p-10 border border-white/10 flex flex-col items-center gap-4 text-center" style={{ background: "var(--bg-card)" }}>
        <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: "var(--bg-input)" }}>
          <Lock className="w-7 h-7" style={{ color: "var(--text-faint)" }} />
        </div>
        <p className="font-bold" style={{ color: "var(--text-primary)" }}>No conversations yet</p>
        <p className="text-sm max-w-sm" style={{ color: "var(--text-muted)" }}>
          Chat unlocks automatically once you're a confirmed couple — whether that's through matchmaking or a direct partner invite.
        </p>
      </div>
    );
  }

  const active = conversations.find((c) => c.id === activeId);

  return (
    <div className="rounded-3xl p-6 border border-white/10 flex flex-col md:flex-row gap-6" style={{ background: "var(--bg-card)" }}>
        {/* Conversation list */}
        <div className="w-full md:w-64 flex-shrink-0 space-y-2">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
              <MessageCircle className="w-5 h-5" style={{ color: "var(--gold)" }} />
            </div>
            <h2 className="text-lg font-black" style={{ color: "var(--text-primary)" }}>Chats</h2>
          </div>
          {conversations.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveId(c.id)}
              className="w-full text-left p-3 rounded-xl transition-colors"
              style={{
                background: c.id === activeId ? "var(--purple)" : "var(--bg-input)",
                color: c.id === activeId ? "white" : "var(--text-primary)",
              }}
            >
              <p className="text-sm font-bold truncate">
                {c.other_user ? `${c.other_user.first_name} ${c.other_user.last_name}` : "Unknown"}
              </p>
              {c.unread_count > 0 && (
                <span className="inline-block mt-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-red-500 text-white">
                  {c.unread_count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Active conversation */}
        <div className="flex-1 flex flex-col rounded-2xl border border-white/10 overflow-hidden" style={{ background: "var(--bg-input)" }}>
          <div className="p-4 border-b border-white/10">
            <p className="font-bold" style={{ color: "var(--text-primary)" }}>
              {active?.other_user ? `${active.other_user.first_name} ${active.other_user.last_name}` : "Conversation"}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2 min-h-[320px] max-h-[480px]">
            {messages.map((m) => {
              const mine = myUserId != null && String(m.sender_id) === String(myUserId);
              return (
                <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    className="max-w-[75%] p-3 rounded-xl text-sm"
                    style={{
                      background: mine ? "var(--purple)" : "var(--bg-card)",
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
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder="Type a message…"
              className="flex-1 px-4 py-2.5 rounded-xl text-sm outline-none"
              style={{ background: "var(--bg-card)", color: "var(--text-primary)", border: "1px solid rgba(255,255,255,0.1)" }}
            />
            <button
              onClick={handleSend}
              disabled={sending || !draft.trim()}
              className="px-4 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-50"
              style={{ background: "var(--purple)" }}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
  );
}