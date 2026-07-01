'use client';

import AuthGuard from '@/components/layout/AuthGuard';
import AppLayout from '@/components/layout/AppLayout';
import { useState, useEffect } from 'react';
import { notifApi } from '@/lib/api';
import type { Notification } from '@/lib/types';
import { Bell, CheckCircle2, Check, Clock } from 'lucide-react';

export default function NotificationsPage() {
  return (
    <AuthGuard>
      <AppLayout>
        <NotificationsContent />
      </AppLayout>
    </AuthGuard>
  );
}

function NotificationsContent() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const data = await notifApi.list();
      setNotifications(data.notifications);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await notifApi.markAllRead();
      // Update local state to mark all as read
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await notifApi.markRead(id);
      setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-[#800020] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-[#800020]/75">Loading notification alerts...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#800020] flex items-center gap-2">
            <Bell className="w-5 h-5" /> Activity Notifications
          </h2>
          <p className="text-xs text-[#1F1F1F]/50 mt-0.5">Real-time alerts for interest likes, profile views, and secure messages</p>
        </div>
        {notifications.some(n => !n.is_read) && (
          <button onClick={handleMarkAllRead} className="btn-gold px-4 py-2 text-xs rounded-xl flex items-center gap-1.5 shadow-sm">
            <CheckCircle2 className="w-4 h-4" /> Mark All Read
          </button>
        )}
      </div>

      {/* Notifications list */}
      <div className="bg-white border border-[#C5A059]/20 rounded-3xl overflow-hidden shadow-sm">
        {notifications.length === 0 ? (
          <div className="p-16 text-center space-y-4">
            <Bell className="w-12 h-12 mx-auto text-[#800020]/25" />
            <h3 className="font-serif font-bold text-lg text-[#800020]">No alerts yet</h3>
            <p className="text-xs text-[#1F1F1F]/50 max-w-xs mx-auto leading-relaxed">
              When someone views your profile, matches with you, or sends you interest, your alerts will show up here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#C5A059]/10">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-5 flex items-start justify-between gap-4 transition-colors ${!n.is_read ? 'bg-[#800020]/5' : ''}`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className={`p-2 rounded-xl shrink-0 mt-0.5 ${!n.is_read ? 'bg-[#800020] text-white' : 'bg-[#FAF8F6] text-[#1F1F1F]/40'}`}>
                    <Bell className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className={`text-sm ${!n.is_read ? 'font-bold text-[#800020]' : 'font-semibold text-[#1F1F1F]'}`}>
                      {n.title}
                    </p>
                    <p className="text-xs text-[#1F1F1F]/70 leading-relaxed">{n.body}</p>
                    <p className="text-[10px] text-[#1F1F1F]/45 flex items-center gap-1 mt-1 font-semibold">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(n.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>

                {!n.is_read && (
                  <button
                    onClick={() => handleMarkRead(n.id)}
                    className="p-1.5 text-xs rounded-lg hover:bg-emerald-50 hover:text-emerald-700 transition-all text-[#1F1F1F]/40 shrink-0"
                    title="Mark as read"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
