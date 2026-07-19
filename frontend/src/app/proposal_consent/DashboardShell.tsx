"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  Heart,
  Sparkles,
  User,
  Users,
  ShieldOff,
  MessageCircle,
  Settings,
  LogOut,
  ChevronRight,
  ShieldAlert,
  Lock,
} from "lucide-react";

import FloatingParticles from "./FloatingParticles";
import NotificationBell from "./NotificationBell";
import ServiceModeGate from "./ServiceModeGate";
import { useAppState } from "./AppStateContext";

/**
 * Couple Dashboard sidebar — purple theme.
 * Matches the requested nav: Find Your Match, Wedding Services, Profile,
 * Family Members, Blocked Profiles, Chat (locked), Settings, Logout.
 *
 * Seekers who chose "Wedding Planning Only" at sign-in never use
 * matchmaking, so Find Your Match / Chat / Blocked Profiles are hidden for
 * them and Wedding Services is unlocked outright (see `onlyFor` below).
 */
interface NavItem {
  key: string;
  href: string;
  label: string;
  icon: React.ElementType;
  onlyFor?: "matchmaking" | "wedding_only";
  locked?: boolean;
}

const navItems: NavItem[] = [
  { key: "dashboard", href: "/proposal_consent/marriage_seeker", label: "Find Your Match", icon: Heart, onlyFor: "matchmaking" },
  { key: "find-partner", href: "/matchmaking/profile-form", label: "Find Your Partner", icon: Heart, onlyFor: "wedding_only" },
  { key: "wedding-services", href: "/proposal_consent/marriage_seeker/wedding-services", label: "Wedding Services", icon: Sparkles },
  { key: "profile", href: "/proposal_consent/marriage_seeker/profile", label: "Profile", icon: User },
  { key: "family-members", href: "/proposal_consent/marriage_seeker/family-members", label: "Family Members", icon: Users },
  { key: "blocked-profiles", href: "/proposal_consent/marriage_seeker/blocked-profiles", label: "Blocked Profiles", icon: ShieldOff, onlyFor: "matchmaking" },
  { key: "chat", href: "/proposal_consent/marriage_seeker/chat", label: "Chat", icon: MessageCircle, locked: true, onlyFor: "matchmaking" },
  { key: "settings", href: "/proposal_consent/marriage_seeker/settings", label: "Settings", icon: Settings },
];

/** Routes that only make sense for matchmaking seekers — wedding-only
 * seekers get redirected away from these if they land here directly. */
const matchmakingOnlyHrefs = [
  "/proposal_consent/marriage_seeker/chat",
  "/proposal_consent/marriage_seeker/blocked-profiles",
];

function ShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  const {
    notifications,
    unreadCount,
    markAllAsRead,
    dialog,
    closeDialog,
    isSidebarOpen,
    setIsSidebarOpen,
    serviceMode,
    isServiceModeReady,
    resetServiceMode,
  } = useAppState(); 

  const visibleNavItems = navItems.filter((item) => {
    if (item.onlyFor === "matchmaking" && serviceMode === "wedding_only") return false;
    if (item.onlyFor === "wedding_only" && serviceMode !== "wedding_only") return false;
    return true;
  });

  useEffect(() => {
    if (!isServiceModeReady || serviceMode !== "wedding_only") return;
    const onMatchmakingOnlyRoute =
      pathname === "/proposal_consent/marriage_seeker" ||
      matchmakingOnlyHrefs.some((href) => pathname?.startsWith(href));
    if (onMatchmakingOnlyRoute) {
      router.replace("/proposal_consent/marriage_seeker/wedding-services");
    }
  }, [isServiceModeReady, serviceMode, pathname, router]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Several hrefs are prefixes of each other (e.g. the root dashboard href
  // is a prefix of every sub-page under it), so pick the LONGEST matching
  // href rather than the first one in array order — otherwise a sub-page
  // like Wedding Services would always resolve back to "Find Your Match".
  const activeItem = [...navItems]
    .filter((item) => pathname?.startsWith(item.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const activeLabel = activeItem ? activeItem.label : "";

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
    }
    resetServiceMode();
    router.push("/registration/login");
  };

  return (
    <>
      <div
        className="relative h-screen w-screen flex text-[var(--text-primary)] overflow-hidden font-sans select-none"
        style={{ background: "var(--bg-primary-grad)" }}
      >
        <FloatingParticles />

        <aside
          className={`h-full flex flex-col justify-between flex-shrink-0 border-r border-white/5 relative z-30 shadow-[4px_0_24px_rgba(107,33,168,0.35)] transition-all duration-300 ease-in-out animate-fade-in-left ${
            isSidebarOpen ? "w-[280px] opacity-100" : "w-0 opacity-0 overflow-hidden pointer-events-none border-none"
          }`}
          style={{ background: "var(--bg-sidebar-grad)" }}
        >
          <div className="flex flex-col h-full justify-between overflow-hidden">
            <div>
              <div className="p-7 pt-10 pb-6 border-b border-white/10">
                <p className="text-[13px] uppercase font-black tracking-[0.2em] leading-none" style={{ color: "var(--gold)" }}>
                  Couple Dashboard
                </p>
                <p className="text-[10px] font-medium mt-1 tracking-widest uppercase" style={{ color: "var(--text-faint)" }}>
                  Vows &amp; Venues
                </p>
              </div>

              <nav className="p-4 space-y-1.5 mt-3">
                {visibleNavItems.map(({ key, href, label, icon: Icon, locked }) => {
                  const isActive = pathname?.startsWith(href);
                  return (
                    <Link
                      key={key}
                      href={href}
                      onClick={() => setIsSidebarOpen(false)}
                      className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl text-[13.5px] font-bold tracking-wide cursor-pointer transition-all duration-200 hover:shadow-lg"
                      style={
                        isActive
                          ? { background: "var(--gold)", color: "var(--bg-primary-2)" }
                          : { color: "var(--text-muted)" }
                      }
                    >
                      <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "stroke-[2.5]" : "stroke-2"}`} />
                      <span>{label}</span>
                      {locked && !isActive && <Lock className="w-3 h-3 ml-auto opacity-60" />}
                      {isActive && <ChevronRight className="w-3 h-3 ml-auto opacity-50" />}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="p-5 border-t border-white/10 space-y-2">
              <div className="flex items-center gap-2.5 px-3 py-2.5 bg-white/5 rounded-xl hover:bg-white/10 transition-all duration-300">
                <div className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
                  <ShieldAlert className="w-4 h-4" style={{ color: "var(--gold)" }} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider" style={{ color: "var(--text-faint)" }}>Secured by</p>
                  <p className="text-[11px] font-bold" style={{ color: "var(--gold-light)" }}>V&amp;V Privacy Shield</p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-[13.5px] font-bold tracking-wide cursor-pointer transition-all duration-200 hover:bg-white/10"
                style={{ color: "var(--text-muted)" }}
              >
                <LogOut className="w-4 h-4 flex-shrink-0 stroke-2" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </aside>

        <div className="flex-1 flex flex-col h-full overflow-hidden relative z-10 w-full">
          <header
            className="w-full h-[72px] px-6 flex items-center justify-between border-b border-white/5 relative z-40 flex-shrink-0 shadow-sm"
            style={{ background: "var(--bg-header-grad)" }}
          >
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="w-10 h-10 flex items-center justify-center bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 hover:text-white rounded-xl cursor-pointer transition-all"
              >
                <Menu className="w-4 h-4 stroke-2" />
              </button>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full border flex items-center justify-center" style={{ borderColor: "var(--gold-soft)", background: "rgba(255,255,255,0.05)" }}>
                  <Heart className="w-4 h-4" style={{ color: "var(--gold)", fill: "var(--gold)" }} />
                </div>
                <span className="text-[14px] font-black tracking-widest uppercase" style={{ color: "var(--text-primary)" }}>
                  Vows &amp; Venues Panel
                </span>
              </div>
            </div>

            <NotificationBell
              notifications={notifications}
              isOpen={isNotificationsOpen}
              setIsOpen={setIsNotificationsOpen}
              markAllAsRead={markAllAsRead}
              unreadCount={unreadCount}
              dropdownRef={notificationRef}
            />
          </header>

          <div
            className="px-8 py-3 border-b border-white/5 flex items-center gap-2"
            style={{ background: "transparent" }}
          >
            <span className="text-[11px] font-black uppercase tracking-wider" style={{ color: "var(--text-faint)" }}>You are in</span>
            <span className="text-[11px] font-black uppercase tracking-wider" style={{ color: "var(--gold)" }}>
              {activeLabel}
            </span>
          </div>

          <main
            className="flex-1 w-full h-full p-6 lg:p-8 overflow-y-auto flex flex-col items-stretch gap-6"
            style={{ background: "transparent" }}
          >
            {children}
          </main>
        </div>
      </div>

      {dialog.isOpen && (
        <div className="fixed inset-0 bg-[#220a1b]/55 backdrop-blur-[6px] flex items-center justify-center p-4 z-[100] animate-in fade-in duration-200">
          <div className="rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-white/20" style={{ background: "var(--bg-alert-grad)" }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
                <ShieldAlert className="w-5 h-5" style={{ color: "var(--gold)" }} />
              </div>
              <h4 className="text-sm font-black uppercase tracking-wider" style={{ color: "var(--text-primary)" }}>{dialog.title}</h4>
            </div>
            <p className="text-sm font-medium leading-relaxed mb-6" style={{ color: "var(--text-muted)" }}>{dialog.message}</p>
            <div className="flex gap-2">
              <button
                onClick={closeDialog}
                className="flex-1 px-4 py-2.5 text-sm font-bold border border-white/10 rounded-xl hover:bg-white/5 transition-colors"
                style={{ color: "var(--text-muted)" }}
              >
                Cancel
              </button>
              <button
                onClick={dialog.onConfirm}
                className="flex-1 px-4 py-2.5 text-sm font-bold rounded-xl shadow hover:opacity-90 transition-colors"
                style={{ background: "var(--purple)", color: "white" }}
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      <ServiceModeGate />
    </>
  );
}

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  return <ShellInner>{children}</ShellInner>;
}
