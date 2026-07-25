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
  CalendarDays,
  ClipboardList,
} from "lucide-react";

import FloatingParticles from "./FloatingParticles";
import NotificationBell from "./NotificationBell";
import ServiceModeGate from "./ServiceModeGate";
import ConfirmDialog from "./ConfirmDialog";
import { useAppState } from "./AppStateContext";
import { ThemeProvider, useTheme } from "./ThemeContext";
import KycGate from "@/components/KycGate";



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
  { key: "wedding-services", href: "/proposal_consent/marriage_seeker/wedding-services", label: "Wedding Services", icon: Sparkles },
  { key: "engagements", href: "/proposal_consent/marriage_seeker/engagements", label: "Your Vendors", icon: ClipboardList },
  {
  key: "availability-date",
  href: "/proposal_consent/marriage_seeker/availability_date",
  label: "Availability Date",
  icon: CalendarDays,
  },
  { key: "profile", href: "/proposal_consent/marriage_seeker/profile", label: "Profile", icon: User },
  { key: "family-members", href: "/proposal_consent/marriage_seeker/family-members", label: "Family Members", icon: Users },
  { key: "blocked-profiles", href: "/proposal_consent/marriage_seeker/blocked-profiles", label: "Blocked Profiles", icon: ShieldOff, onlyFor: "matchmaking" },
  { key: "chat", href: "/proposal_consent/marriage_seeker/chat", label: "Chat", icon: MessageCircle },
  { key: "settings", href: "/proposal_consent/marriage_seeker/settings", label: "Settings", icon: Settings },
];

/** Routes that only make sense for matchmaking seekers — wedding-only
 * seekers get redirected away from these if they land here directly.
 * Chat is NOT one of these — wedding-only couples chat too, once
 * confirmed (see wedding.views.ConfirmCoupleView). */
const matchmakingOnlyHrefs = [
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
    notificationsLoading,
    refreshNotifications,
    markNotificationRead,
    markAllAsRead,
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

  const { theme } = useTheme();

  // Registration is reached by people who aren't signed in yet, so it
  // shouldn't go through the KYC gate (there's no token to check yet) or
  // show the authenticated dashboard's sidebar/header chrome at all.
  if (pathname === "/proposal_consent/marriage_seeker/register") {
    return <>{children}</>;
  }

  // The couple room uses its own full-page layout, so it skips the
  // sidebar/header chrome — but it's still a real authenticated page, so
  // it still goes through the KYC gate below like everything else.
  const isNoChromeRoute = pathname === "/proposal_consent/marriage_seeker/couple-room";
  if (isNoChromeRoute) {
    return <KycGate>{children}</KycGate>;
  }

  return (
    <KycGate>
      <div
        className={`relative h-screen w-screen flex text-[var(--text-primary)] overflow-hidden font-sans select-none ${
          theme === "dark" ? "vv-dashboard-dark-theme" : ""
        }`}
        style={{ background: "var(--bg-primary-grad)" }}
      >
        <FloatingParticles />

        <aside
          className={`h-full flex flex-col justify-between flex-shrink-0 border-r border-white/5 relative z-30 shadow-[4px_0_24px_rgba(107,33,168,0.35)] transition-all duration-300 ease-in-out animate-fade-in-left ${
            isSidebarOpen ? "w-[280px] opacity-100" : "w-0 opacity-0 overflow-hidden pointer-events-none border-none"
          }`}
          style={{ background: "var(--bg-sidebar-grad)" }}
        >
          <div className="flex flex-col justify-between h-full overflow-hidden">
            <div>
              <div className="pt-10 pb-6 border-b p-7 border-white/10">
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

            <div className="p-5 space-y-2 border-t border-white/10">
              <div className="flex items-center gap-2.5 px-3 py-2.5 bg-white/5 rounded-xl hover:bg-white/10 transition-all duration-300">
                <div className="flex items-center justify-center rounded-full w-7 h-7" style={{ background: "var(--gold-soft)" }}>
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
                <LogOut className="flex-shrink-0 w-4 h-4 stroke-2" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </aside>

        <div className="relative z-10 flex flex-col flex-1 w-full h-full overflow-hidden">
          <header
            className="w-full h-[72px] px-6 flex items-center justify-between border-b border-white/5 relative z-40 flex-shrink-0 shadow-sm"
            style={{ background: "var(--bg-header-grad)" }}
          >
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="flex items-center justify-center w-10 h-10 transition-all border cursor-pointer rounded-xl hover:brightness-95"
                style={{ background: "var(--gold-soft)", borderColor: "var(--gold)", color: "var(--gold)" }}
              >
                <Menu className="w-4 h-4 stroke-[2.5]" />
              </button>
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center border rounded-full w-9 h-9" style={{ borderColor: "var(--gold-soft)", background: "rgba(255,255,255,0.05)" }}>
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
              markNotificationRead={markNotificationRead}
              refreshNotifications={refreshNotifications}
              notificationsLoading={notificationsLoading}
              unreadCount={unreadCount}
              dropdownRef={notificationRef}
            />
          </header>

          <div
            className="flex items-center gap-2 px-8 py-3 border-b border-white/5"
            style={{ background: "transparent" }}
          >
            <span className="text-[11px] font-black uppercase tracking-wider" style={{ color: "var(--text-faint)" }}>You are in</span>
            <span className="text-[11px] font-black uppercase tracking-wider" style={{ color: "var(--gold)" }}>
              {activeLabel}
            </span>
          </div>

          <main
            className="flex flex-col items-stretch flex-1 w-full h-full gap-6 p-6 overflow-y-auto lg:p-8"
            style={{ background: "transparent" }}
          >
            {children}
          </main>
        </div>
      </div>

      <ConfirmDialog />

      <ServiceModeGate />
    </KycGate>
  );
}

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <ShellInner>{children}</ShellInner>
    </ThemeProvider>
  );
}
