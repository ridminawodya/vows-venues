"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  Heart,
  HeartHandshake,
  ChevronRight,
  ShieldAlert,
} from "lucide-react";

import FloatingParticles from "./FloatingParticles";
import NotificationBell from "./NotificationBell";
import { useAppState } from "./AppStateContext";

const navItems = [
  { key: "dashboard", href: "/proposal_consent/marriage_seeker", label: "Find Your Match", icon: Heart },
] as const;

function ShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  const { notifications, unreadCount, markAllAsRead, dialog, closeDialog, isSidebarOpen, setIsSidebarOpen } = useAppState();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const activeItem = navItems.find((item) => pathname?.startsWith(item.href));
  const activeLabel = activeItem ? activeItem.label : "";

  return (
    <>
      <div className="relative h-screen w-screen flex bg-[#F8F6F1] text-zinc-800 overflow-hidden font-sans select-none">
        <FloatingParticles />

        <aside
          className={`h-full flex flex-col justify-between bg-[#6B21A8] text-white flex-shrink-0 border-r border-white/5 relative z-30 shadow-[4px_0_24px_rgba(107,33,168,0.3)] transition-all duration-300 ease-in-out animate-fade-in-left ${
            isSidebarOpen ? "w-[280px] opacity-100" : "w-0 opacity-0 overflow-hidden pointer-events-none border-none"
          }`}
        >
          <div className="flex flex-col h-full justify-between overflow-hidden">
            <div>
              <div className="p-7 pt-10 pb-6 border-b border-white/10">
                <p className="text-[13px] uppercase font-black tracking-[0.2em] text-[#D4AF37] leading-none animate-color-shift">
                  Matrimonial Portal
                </p>
                <p className="text-[10px] text-white/30 font-medium mt-1 tracking-widest uppercase">
                  Vows & Venues
                </p>
              </div>

              <nav className="p-4 space-y-1.5 mt-3">
                {navItems.map(({ key, href, label, icon: Icon }) => {
                  const isActive = pathname?.startsWith(href);
                  return (
                    <Link
                      key={key}
                      href={href}
                      onClick={() => setIsSidebarOpen(false)}
                      className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl text-[13.5px] font-bold tracking-wide cursor-pointer transition-all duration-200 hover:shadow-lg ${
                        isActive
                          ? "bg-white text-[#6B21A8] shadow-lg animate-pulse-gold"
                          : "text-white/70 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "stroke-[2.5]" : "stroke-2"}`} />
                      <span>{label}</span>
                      {isActive && <ChevronRight className="w-3 h-3 ml-auto text-[#6B21A8]/40" />}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="p-5 border-t border-white/10">
              <div className="flex items-center gap-2.5 px-3 py-2.5 bg-white/5 rounded-xl hover:bg-white/10 transition-all duration-300">
                <div className="w-7 h-7 rounded-full bg-[#D4AF37]/20 flex items-center justify-center animate-pulse-gold">
                  <ShieldAlert className="w-4 h-4 text-[#D4AF37]" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider text-white/50">Secured by</p>
                  <p className="text-[11px] font-bold text-[#D4AF37]/80 animate-color-shift">V&V Privacy Shield</p>
                </div>
              </div>
            </div>
          </div>
        </aside>

        <div className="flex-1 flex flex-col h-full overflow-hidden relative z-10 w-full">
          <header className="w-full h-[72px] px-6 flex items-center justify-between bg-[#1A0F2E] border-b border-[#D4AF37]/15 relative z-40 flex-shrink-0 shadow-sm">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="w-10 h-10 flex items-center justify-center bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 hover:text-white rounded-xl cursor-pointer transition-all"
              >
                <Menu className="w-4 h-4 stroke-2" />
              </button>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full border border-[#D4AF37]/40 bg-white/5 flex items-center justify-center">
                  <Heart className="w-4 h-4 text-[#D4AF37] fill-[#D4AF37]" />
                </div>
                <span className="text-[14px] font-black text-white tracking-widest uppercase">
                  Vows & Venues Panel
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

          <div className="px-8 py-3 bg-[#F8F6F1] border-b border-zinc-100 flex items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-zinc-500">You are in</span>
            <span className="text-[11px] font-black uppercase tracking-wider text-[#6B21A8]">
              {activeLabel}
            </span>
          </div>

          <main className="flex-1 w-full h-full p-6 lg:p-8 overflow-y-auto flex flex-col items-stretch gap-6 bg-[#F8F6F1]">
            {children}
          </main>
        </div>
      </div>

      {dialog.isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-zinc-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#6B21A8]/5 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5 text-[#6B21A8]" />
              </div>
              <h4 className="text-sm font-black uppercase tracking-wider text-zinc-900">{dialog.title}</h4>
            </div>
            <p className="text-sm text-zinc-500 font-medium leading-relaxed mb-6">{dialog.message}</p>
            <div className="flex gap-2">
              <button
                onClick={closeDialog}
                className="flex-1 px-4 py-2.5 text-sm font-bold text-zinc-400 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={dialog.onConfirm}
                className="flex-1 px-4 py-2.5 bg-[#6B21A8] text-white text-sm font-bold rounded-xl shadow hover:bg-[#7C3FB5] transition-colors"
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  return <ShellInner>{children}</ShellInner>;
}
