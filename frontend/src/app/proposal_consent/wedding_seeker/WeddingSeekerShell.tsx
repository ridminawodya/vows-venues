"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  Heart,
  ClipboardList,
  Wallet,
  Store,
  UserCircle2,
  ChevronRight,
  ShieldAlert,
} from "lucide-react";

const navItems = [
  {
    key: "home",
    href: "/proposal_consent/wedding_seeker/home",
    label: "Home",
    icon: Heart,
  },
  {
    key: "proposal",
    href: "/proposal_consent/wedding_seeker/proposal",
    label: "My Proposal",
    icon: ClipboardList,
  },
  {
    key: "payment",
    href: "/proposal_consent/wedding_seeker/payment",
    label: "Payments",
    icon: Wallet,
  },
  {
    key: "vendor",
    href: "/proposal_consent/wedding_seeker/vendor",
    label: "Packages",
    icon: Store,
  },
  {
    key: "profile",
    href: "/proposal_consent/wedding_seeker/profile",
    label: "Profile",
    icon: UserCircle2,
  },
] as const;

export default function WeddingSeekerShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const activeItem = navItems.find((item) =>
    pathname?.startsWith(item.href)
  );
  const activeLabel = activeItem ? activeItem.label : "";

  return (
    <div className="relative h-screen w-screen flex bg-[#feeec5] text-zinc-800 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside
        className={`h-full flex flex-col justify-between bg-[#a93c49] text-white flex-shrink-0 border-r border-white/5 relative z-30 shadow-[4px_0_24px_rgba(169,60,73,0.3)] transition-all duration-300 ease-in-out ${
          isSidebarOpen
            ? "w-[280px] opacity-100"
            : "w-0 opacity-0 overflow-hidden pointer-events-none border-none"
        }`}
      >
        <div className="flex flex-col justify-between h-full overflow-hidden">
          <div>
            <div className="pt-10 pb-6 border-b p-7 border-white/10">
              <p className="text-[13px] uppercase font-black tracking-[0.2em] text-[#D4AF37] leading-none">
                Matrimonial Portal
              </p>

              <p className="text-[10px] text-white/30 font-medium mt-1 tracking-widest uppercase">
                Vows &amp; Venues
              </p>
            </div>

            <nav className="p-4 space-y-1.5 mt-3">
              {navItems.map(({ key, href, label, icon: Icon }) => {
                const isActive = pathname?.startsWith(href);

                return (
                  <Link
                    key={key}
                    href={href}
                    className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl text-[13.5px] font-bold tracking-wide cursor-pointer transition-all duration-200 hover:shadow-lg ${
                      isActive
                        ? "bg-white text-[#a93c49] shadow-lg"
                        : "text-white/70 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 flex-shrink-0 ${
                        isActive ? "stroke-[2.5]" : "stroke-2"
                      }`}
                    />

                    <span>{label}</span>

                    {isActive && (
                      <ChevronRight className="w-3 h-3 ml-auto text-[#a93c49]/40" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="p-5 border-t border-white/10">
            <div className="flex items-center gap-2.5 px-3 py-2.5 bg-white/5 rounded-xl hover:bg-white/10 transition-all duration-300">
              <div className="w-7 h-7 rounded-full bg-[#eaa488]/20 flex items-center justify-center">
                <ShieldAlert className="w-4 h-4 text-[#eaa488]" />
              </div>

              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-white/50">
                  Secured by
                </p>

                <p className="text-[11px] font-bold text-[#eaa488]/80">
                  V&amp;V Privacy Shield
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="relative z-10 flex flex-col flex-1 w-full h-full overflow-hidden">
        <header className="w-full h-[72px] px-6 flex items-center justify-between bg-[#1A0F2E] border-b border-[#D4AF37]/15 relative z-40 flex-shrink-0 shadow-sm">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="flex items-center justify-center w-10 h-10 transition-all border cursor-pointer bg-white/5 border-white/10 text-white/80 hover:bg-white/10 hover:text-white rounded-xl"
            >
              <Menu className="w-4 h-4 stroke-2" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full border border-[#D4AF37]/40 bg-white/5 flex items-center justify-center">
                <Heart className="w-4 h-4 text-[#D4AF37] fill-[#D4AF37]" />
              </div>

              <span className="text-[14px] font-black text-white tracking-widest uppercase">
                Vows &amp; Venues Panel
              </span>
            </div>
          </div>
        </header>

        <div className="px-8 py-3 bg-[#feeec5] border-b border-zinc-100 flex items-center gap-2">
          <span className="text-[11px] font-black uppercase tracking-wider text-zinc-500">
            You are in
          </span>

          <span className="text-[11px] font-black uppercase tracking-wider text-[#a93c49]">
            {activeLabel}
          </span>
        </div>

        <main className="flex-1 w-full h-full p-6 lg:p-8 overflow-y-auto bg-[#feeec5]">
          {children}
        </main>
      </div>
    </div>
  );
}