"use client";

import React from "react";
import { Bell, Heart, CheckCircle, AlertTriangle, MessageCircle, X } from "lucide-react";

export interface NotificationItem {
  id: string;
  type: "proposal" | "consent" | "alert" | "message";
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

interface NotificationDropdownProps {
  notifications: NotificationItem[];
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  markAllAsRead: () => void;
  markNotificationRead?: (id: string) => void;
  unreadCount: number;
  dropdownRef: React.RefObject<HTMLDivElement | null>;
}

const typeConfig = {
  proposal: {
    icon: Heart,
    bg: "bg-rose-50",
    iconColor: "text-[#a93c49]",
    fill: true,
  },
  consent: {
    icon: CheckCircle,
    bg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    fill: false,
  },
  alert: {
    icon: AlertTriangle,
    bg: "bg-amber-50",
    iconColor: "text-amber-500",
    fill: false,
  },
  message: {
    icon: MessageCircle,
    bg: "bg-sky-50",
    iconColor: "text-sky-600",
    fill: false,
  },
};

export default function NotificationBell({
  notifications,
  isOpen,
  setIsOpen,
  markAllAsRead,
  markNotificationRead,
  unreadCount,
  dropdownRef,
}: NotificationDropdownProps) {
  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`group relative w-10 h-10 flex items-center justify-center rounded-xl border cursor-pointer transition-all duration-200 ${
          isOpen
            ? "bg-white text-[#a93c49] border-[#eaa488] shadow-md scale-95"
            : "bg-white/10 border-white/10 text-white/80 hover:bg-white/20 hover:scale-105"
        }`}
        aria-label="Notifications"
      >
        <Bell
          className={`w-4 h-4 transition-transform ${
            unreadCount > 0 && !isOpen ? "animate-[swing_1s_ease-in-out_infinite]" : ""
          }`}
          style={unreadCount > 0 && !isOpen ? {
            animation: "swing 2s ease-in-out infinite",
          } : undefined}
        />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-[#eaa488] text-[#a93c49] rounded-full flex items-center justify-center text-[9px] font-black shadow-md border-2 border-[#a93c49] px-0.5">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-3 w-[340px] bg-white border border-zinc-200/80 rounded-2xl shadow-2xl z-50 overflow-hidden origin-top-right animate-in fade-in slide-in-from-top-2 duration-150">
          {/* Header */}
          <div className="px-4 py-3.5 border-b border-zinc-100 bg-gradient-to-r from-[#a93c49] to-[#3b1012] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-[#eaa488]" />
              <span className="text-xs font-black uppercase tracking-wider text-white">
                Notifications
              </span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 bg-[#eaa488] text-[#a93c49] rounded-full text-[10px] font-black">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-[11px] text-white/60 hover:text-white font-bold transition-colors"
                >
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="w-6 h-6 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <X className="w-3 h-3 text-white/70" />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="max-h-[320px] overflow-y-auto divide-y divide-zinc-50">
            {notifications.length === 0 ? (
              <div className="py-12 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-zinc-100 flex items-center justify-center">
                  <Bell className="w-6 h-6 text-zinc-300" />
                </div>
                <p className="text-xs text-zinc-400 font-medium">All caught up! No notifications.</p>
              </div>
            ) : (
              notifications.map((notif) => {
                const cfg = typeConfig[notif.type];
                const Icon = cfg.icon;
                return (
                  <div
                    key={notif.id}
                    onClick={() => !notif.read && markNotificationRead?.(notif.id)}
                    className={`px-4 py-3.5 flex gap-3 hover:bg-zinc-50/80 transition-colors ${
                      notif.read ? "cursor-default" : "cursor-pointer"
                    } ${!notif.read ? "bg-amber-50/40" : ""}`}
                  >
                    {/* Unread dot */}
                    {!notif.read && (
                      <div className="w-1.5 h-1.5 rounded-full bg-[#eaa488] flex-shrink-0 mt-1.5" />
                    )}
                    {notif.read && <div className="w-1.5 flex-shrink-0" />}

                    {/* Icon */}
                    <div className={`w-8 h-8 rounded-xl ${cfg.bg} flex items-center justify-center flex-shrink-0`}>
                      <Icon
                        className={`w-4 h-4 ${cfg.iconColor} ${cfg.fill ? "fill-current" : ""}`}
                      />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-bold text-zinc-900 leading-tight ${!notif.read ? "text-zinc-900" : "text-zinc-600"}`}>
                        {notif.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 leading-relaxed mt-0.5 line-clamp-2">
                        {notif.message}
                      </p>
                      <span className="text-[10px] text-zinc-400 font-medium block mt-1">
                        {notif.timestamp}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="px-4 py-3 border-t border-zinc-100 bg-zinc-50/50">
              <p className="text-center text-[11px] text-zinc-400 font-medium">
                Showing {notifications.length} notification{notifications.length !== 1 ? "s" : ""}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
