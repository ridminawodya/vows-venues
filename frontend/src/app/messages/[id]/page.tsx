'use client';

import AuthGuard from '@/components/layout/AuthGuard';
import AppLayout from '@/components/layout/AppLayout';
import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import { msgApi, profileApi } from '@/lib/api';
import type { Message, PublicUser, UserProfile } from '@/lib/types';
import { useAuthStore } from '@/lib/auth';
import { Send, ArrowLeft, Shield } from 'lucide-react';
import Link from 'next/link';

export default function ChatWindowPage() {
  return (
    <AuthGuard>
      <AppLayout>
        <ChatWindowContent />
      </AppLayout>
    </AuthGuard>
  );
}

function ChatWindowContent() {
  const { id: convoId } = useParams() as { id: string };
  const router = useRouter();
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [otherUser, setOtherUser] = useState<PublicUser | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchMessages = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const data = await msgApi.messages(convoId);
      setMessages(data);
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const fetchConvoMeta = async () => {
    try {
      const convos = await msgApi.list();
      const active = convos.find((c) => c.id === convoId);
      if (active && active.other_user) {
        setOtherUser(active.other_user);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (convoId) {
      fetchMessages();
      fetchConvoMeta();

      // Poll for new messages every 4 seconds
      const interval = setInterval(() => {
        fetchMessages(true);
      }, 4000);

      return () => clearInterval(interval);
    }
  }, [convoId]);

  useEffect(() => {
    // Scroll to bottom when messages load/update
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    try {
      const text = newMessage;
      setNewMessage('');
      const sent = await msgApi.send(convoId, text);
      setMessages((prev) => [...prev, sent]);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading && messages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-[#800020] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-[#800020]/75">Opening secure chat connection...</p>
      </div>
    );
  }

  const otherProf = (otherUser?.profile || {}) as UserProfile;
  const otherName = otherProf.first_name ? `${otherProf.first_name} ${otherProf.last_name || ''}`.trim() : 'Anonymous Seeker';
  const otherAvatar = otherUser?.photos?.find((p: any) => p.is_primary)?.image || '';

  return (
    <div className="flex flex-col h-[75vh] bg-white border border-[#C5A059]/20 rounded-3xl overflow-hidden shadow-sm fade-in-up">
      {/* Chat Header */}
      <div className="bg-[#FAF8F6] border-b border-[#C5A059]/15 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/messages" className="p-1 hover:bg-[#800020]/5 rounded-lg text-[#800020] transition-colors md:hidden">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#FAF8F6] border border-[#C5A059]/30 shrink-0">
            {otherAvatar ? (
              <img src={otherAvatar} alt={otherName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-serif text-base font-bold text-[#800020]">
                {otherName.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
          <div>
            <h3 className="font-serif font-bold text-sm text-[#1F1F1F]">{otherName}</h3>
            <p className="text-[10px] font-sans font-bold text-emerald-600 uppercase tracking-wide">Secure Thread Active</p>
          </div>
        </div>
        <Link href={`/profile/${otherUser?.id}`} className="text-xs font-bold text-[#800020] hover:underline">
          View Profile
        </Link>
      </div>

      {/* Messages Bubbles */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#FAF8F6]/10">
        <div className="flex items-center justify-center gap-1.5 p-3 rounded-2xl bg-amber-500/5 border border-amber-500/10 text-amber-800 text-[10px] font-semibold max-w-sm mx-auto mb-6">
          <Shield className="w-3.5 h-3.5 shrink-0" />
          <span>Real identity is protected. Keep conversations respectful.</span>
        </div>

        {messages.map((msg) => {
          const isOwn = msg.sender_id === user?.id;

          return (
            <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[70%] rounded-2xl px-4 py-2.5 shadow-sm text-xs ${
                  isOwn
                    ? 'bg-[#800020] text-white rounded-tr-none'
                    : 'bg-[#FAF8F6] border border-[#C5A059]/20 text-[#1F1F1F] rounded-tl-none'
                }`}
              >
                <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                <p className={`text-[8px] font-semibold mt-1 text-right ${isOwn ? 'text-white/50' : 'text-[#1F1F1F]/45'}`}>
                  {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Message input */}
      <form onSubmit={handleSendMessage} className="p-4 bg-[#FAF8F6] border-t border-[#C5A059]/15 flex gap-2">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type your secure message..."
          className="flex-1 premium-input text-xs py-2 px-4 rounded-xl border-[#C5A059]/25 bg-white"
        />
        <button type="submit" className="p-2.5 bg-[#800020] hover:bg-[#800020]/90 text-white rounded-xl shadow transition-colors shrink-0">
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
