"use client";

import { useEffect, type RefObject } from "react";
import {
  Bell,
  Heart,
  MessageCircle,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Handshake,
} from "lucide-react";

import type { NotificationItem, NotificationKind } from "./AppStateContext";

interface NotificationDropdownProps {
  notifications: NotificationItem[];
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  markAllAsRead: () => void;
  markNotificationRead: (id: string) => void;
  refreshNotifications: () => void;
  notificationsLoading: boolean;
  unreadCount: number;
  dropdownRef: RefObject<HTMLDivElement | null>;
}

const typeConfig: Record<NotificationKind, { icon: typeof Bell; fill?: boolean }> = {
  proposal: { icon: Heart, fill: true },
  match: { icon: Heart, fill: true },
  like: { icon: Heart, fill: false },
  consent: { icon: CheckCircle2 },
  approval: { icon: CheckCircle2 },
  message: { icon: MessageCircle },
  system: { icon: Sparkles },
  alert: { icon: AlertTriangle },
  engagement: { icon: Handshake },
};

export default function NotificationBell({
  notifications,
  isOpen,
  setIsOpen,
  markAllAsRead,
  markNotificationRead,
  refreshNotifications,
  notificationsLoading,
  unreadCount,
  dropdownRef,
}: NotificationDropdownProps) {
  // Every open — including the very first click — pulls fresh data from the
  // real backend, so the bell never shows stale state.
  useEffect(() => {
    if (isOpen) refreshNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell button — always a bold gradient so it never washes out
          against a light header, with a soft pulsing ring while there's
          something unread. */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`group relative w-11 h-11 flex items-center justify-center rounded-2xl cursor-pointer transition-all duration-200 ${
          isOpen ? "scale-95" : "hover:scale-110 hover:-translate-y-0.5"
        }`}
        style={{
          background: isOpen
            ? "var(--bg-card)"
            : "linear-gradient(135deg, var(--gold) 0%, var(--purple) 100%)",
          boxShadow: isOpen
            ? "0 0 0 2px var(--gold) inset"
            : "0 4px 14px rgba(230, 63, 136, 0.45)",
          animation: unreadCount > 0 && !isOpen ? "bell-pulse-ring 2.2s ease-out infinite" : undefined,
        }}
        aria-label="Notifications"
      >
        <Bell
          className={`w-[18px] h-[18px] transition-transform ${
            unreadCount > 0 && !isOpen ? "animate-[swing_2s_ease-in-out_infinite]" : ""
          }`}
          style={{ color: isOpen ? "var(--gold)" : "white" }}
          strokeWidth={2.4}
        />
        {unreadCount > 0 && (
          <span
            className="absolute -top-1.5 -right-1.5 min-w-[19px] h-[19px] rounded-full flex items-center justify-center text-[10px] font-black shadow-md border-2 px-0.5"
            style={{ background: "white", color: "var(--purple)", borderColor: "var(--gold)" }}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div
          className="absolute right-0 top-full mt-3 w-[360px] border rounded-2xl shadow-2xl z-50 overflow-hidden origin-top-right animate-in fade-in slide-in-from-top-2 duration-150"
          style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.1)" }}
        >
          {/* Header */}
          <div
            className="px-4 py-3.5 flex items-center justify-between"
            style={{ background: "linear-gradient(135deg, var(--purple) 0%, var(--gold) 100%)" }}
          >
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-white" />
              <span className="text-xs font-black uppercase tracking-wider text-white">
                Notifications
              </span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 bg-white/25 text-white rounded-full text-[10px] font-black">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-[11px] text-white/75 hover:text-white font-bold transition-colors"
              >
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-[360px] overflow-y-auto divide-y" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
            {notificationsLoading && notifications.length === 0 ? (
              <div className="py-12 flex items-center justify-center">
                <Loader2 className="w-5 h-5 animate-spin" style={{ color: "var(--gold)" }} />
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-12 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: "var(--bg-input)" }}>
                  <Bell className="w-6 h-6" style={{ color: "var(--text-faint)" }} />
                </div>
                <p className="text-xs font-medium" style={{ color: "var(--text-faint)" }}>All caught up! No notifications.</p>
              </div>
            ) : (
              notifications.map((notif) => {
                const cfg = typeConfig[notif.type] ?? typeConfig.system;
                const Icon = cfg.icon;
                return (
                  <button
                    key={notif.id}
                    onClick={() => markNotificationRead(notif.id)}
                    className="w-full text-left px-4 py-3.5 flex gap-3 transition-colors cursor-default hover:bg-white/5"
                    style={!notif.read ? { background: "var(--gold-soft)" } : undefined}
                  >
                    {/* Unread dot */}
                    {!notif.read ? (
                      <div className="w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1.5" style={{ background: "var(--gold)" }} />
                    ) : (
                      <div className="w-1.5 flex-shrink-0" />
                    )}

                    {/* Icon */}
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: "var(--gold-soft)" }}
                    >
                      <Icon className="w-4 h-4" style={{ color: "var(--gold)" }} fill={cfg.fill ? "var(--gold)" : "none"} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-xs font-bold leading-tight"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {notif.title}
                      </p>
                      <p className="text-[11px] leading-relaxed mt-0.5 line-clamp-2" style={{ color: "var(--text-muted)" }}>
                        {notif.message}
                      </p>
                      <span className="text-[10px] font-medium block mt-1" style={{ color: "var(--text-faint)" }}>
                        {notif.timestamp}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="px-4 py-3 border-t" style={{ borderColor: "rgba(255,255,255,0.06)", background: "var(--bg-input)" }}>
              <p className="text-center text-[11px] font-medium" style={{ color: "var(--text-faint)" }}>
                Showing {notifications.length} notification{notifications.length !== 1 ? "s" : ""}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
