"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, LogOut } from "lucide-react";

import FloatingParticles from "./FloatingParticles";
import NotificationBell from "./NotificationBell";
import ConfirmDialog from "./ConfirmDialog";
import { useAppState } from "./AppStateContext";

/**
 * Couple Room's own shell — deliberately NOT DashboardShell.
 *
 * DashboardShell carries the full couple-dashboard nav (Find Your Match,
 * Wedding Services, Profile, Family Members, Blocked Profiles, Chat,
 * Settings) plus notifications and service-mode gating. None of that
 * belongs here: Couple Room is a narrow waypoint between "you matched"
 * and "you're confirmed as a couple" — it should only ever show match
 * details + chat, nothing from the merged dashboard's nav.
 *
 * It DOES need the notification bell and the shared confirm dialog,
 * though — both read from the same AppStateContext that
 * useMatchInterface.tsx's actions (I'm Interested / Not Interested /
 * Withdraw, plus payment success/failure) fire into. Previously neither
 * was mounted here, so those actions silently updated state nothing ever
 * rendered — clicking the buttons appeared to do nothing.
 */
export default function CoupleRoomShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const {
    notifications, unreadCount, markAllAsRead, markNotificationRead,
    notificationsLoading, refreshNotifications,
  } = useAppState();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
    }
    router.push("/registration/login");
  };

  return (
    <div
      className="relative h-screen w-screen flex flex-col text-[var(--text-primary)] overflow-hidden font-sans"
      style={{ background: "var(--bg-primary)" }}
    >
      <FloatingParticles />

      <header
        className="w-full h-[72px] px-6 flex items-center justify-between border-b border-white/5 relative z-40 flex-shrink-0 shadow-sm"
        style={{ background: "var(--bg-primary-2)" }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-full border flex items-center justify-center"
            style={{ borderColor: "var(--gold-soft)", background: "rgba(255,255,255,0.05)" }}
          >
            <Heart className="w-4 h-4" style={{ color: "var(--gold)", fill: "var(--gold)" }} />
          </div>
          <span className="text-[14px] font-black tracking-widest uppercase" style={{ color: "var(--text-primary)" }}>
            Vows &amp; Venues
          </span>
        </div>

        <div className="flex items-center gap-2">
          <NotificationBell
            notifications={notifications}
            isOpen={isNotificationsOpen}
            setIsOpen={setIsNotificationsOpen}
            markAllAsRead={markAllAsRead}
            markNotificationRead={markNotificationRead}
            refreshNotifications={refreshNotifications}
            notificationsLoading={notificationsLoading}
            unreadCount={unreadCount}
            dropdownRef={notificationRef}
          />
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-[12px] font-bold tracking-wide cursor-pointer hover:bg-white/10 transition-all"
            style={{ color: "var(--text-muted)" }}
          >
            <LogOut className="w-4 h-4 stroke-2" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main
        className="flex-1 w-full overflow-y-auto flex flex-col items-center px-4 py-10 relative z-10"
        style={{ background: "var(--bg-primary)" }}
      >
        <div className="w-full max-w-6xl flex flex-col gap-6">{children}</div>
      </main>

      <ConfirmDialog />
    </div>
  );
}
