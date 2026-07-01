'use client';

import AuthGuard from '@/components/layout/AuthGuard';
import AppLayout from '@/components/layout/AppLayout';
import { useState, useEffect } from 'react';
import { msgApi } from '@/lib/api';
import type { Conversation, UserProfile } from '@/lib/types';
import { MessageSquareCode, Bell, ChevronRight, User } from 'lucide-react';
import Link from 'next/link';

export default function MessagesListPage() {
  return (
    <AuthGuard>
      <AppLayout>
        <InboxContent />
      </AppLayout>
    </AuthGuard>
  );
}

function InboxContent() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConversations = async () => {
      try {
        setLoading(true);
        const data = await msgApi.list();
        setConversations(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchConversations();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-[#800020] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-[#800020]/75">Loading your inbox conversations...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in-up">
      {/* Inbox Header */}
      <div>
        <h2 className="font-serif text-xl font-bold text-[#800020] flex items-center gap-2">
          <MessageSquareCode className="w-5 h-5" /> Secured Matrimonial Inbox
        </h2>
        <p className="text-xs text-[#1F1F1F]/50 mt-0.5">Your conversations are protected and encrypted. Real identity is hidden.</p>
      </div>

      {/* Conversations List */}
      <div className="bg-white border border-[#C5A059]/20 rounded-3xl overflow-hidden shadow-sm">
        {conversations.length === 0 ? (
          <div className="p-16 text-center space-y-4">
            <MessageSquareCode className="w-12 h-12 mx-auto text-[#800020]/25" />
            <h3 className="font-serif font-bold text-lg text-[#800020]">Your inbox is empty</h3>
            <p className="text-xs text-[#1F1F1F]/50 max-w-xs mx-auto leading-relaxed">
              Find compatible seekers in search or suggestion pages and click &ldquo;Message&rdquo; to start a conversation!
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#C5A059]/10">
            {conversations.map((convo) => {
              const other = convo.other_user || {};
              const otherProf = (other.profile || {}) as UserProfile;
              const name = otherProf.first_name ? `${otherProf.first_name} ${otherProf.last_name || ''}`.trim() : 'Anonymous Seeker';
              const avatar = other.photos?.find((p: any) => p.is_primary)?.image || '';
              const lastMsg = convo.last_message;
              const hasUnread = convo.unread_count > 0;

              return (
                <Link
                  href={`/messages/${convo.id}`}
                  key={convo.id}
                  className="flex items-center gap-4 p-5 hover:bg-[#FAF8F6] transition-colors cursor-pointer select-none"
                >
                  {/* Photo */}
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#FAF8F6] border border-[#C5A059]/30 shrink-0 relative">
                    {avatar ? (
                      <img src={avatar} alt={name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-serif text-lg font-bold text-[#800020]">
                        {name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    {hasUnread && (
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-600 rounded-full border-2 border-white animate-pulse" />
                    )}
                  </div>

                  {/* Message body */}
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex justify-between items-baseline gap-2">
                      <span className={`text-sm ${hasUnread ? 'font-bold text-[#800020]' : 'font-semibold text-[#1F1F1F]'}`}>
                        {name}
                      </span>
                      {convo.last_message_at && (
                        <span className="text-[10px] text-[#1F1F1F]/40 font-semibold shrink-0">
                          {new Date(convo.last_message_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <p className={`text-xs truncate ${hasUnread ? 'font-semibold text-[#1F1F1F]' : 'text-[#1F1F1F]/60'}`}>
                      {lastMsg || 'No messages yet.'}
                    </p>
                  </div>

                  <ChevronRight className="w-4 h-4 text-[#1F1F1F]/30 shrink-0" />
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
