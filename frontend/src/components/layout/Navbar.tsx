"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCouple } from "@/context/CoupleContext";

const links = [
  { href: "/home",     label: "Home" },
  { href: "/proposal", label: "Proposal" },
  { href: "/vendors",  label: "Vendors" },
  { href: "/payment",  label: "Payment" },
  { href: "/profile",  label: "Profile" },
];

export default function Navbar() {
  const path    = usePathname();
  const { profile, proposal } = useCouple();

  const initials = profile
    ? (profile.groom_name[0] ?? "") + (profile.bride_name[0] ?? "")
    : "…";

  const isPencilBooked = proposal?.status === "pencil_booked" && !proposal?.is_expired;

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-[#E8E2D9]" style={{ borderBottomWidth: "0.5px" }}>
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between gap-6">
        <Link href="/home" className="flex items-center gap-2 shrink-0 no-underline">
          <div className="w-7 h-7 rounded-full bg-[#8B1A2F] flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </div>
          <span className="font-display text-[17px] font-medium text-[#1C1612] tracking-tight">WeddingLink</span>
        </Link>

        <div className="flex items-center gap-0.5">
          {links.map(({ href, label }) => {
            const active = path === href || path.startsWith(href + "/");
            const showDot = href === "/payment" && isPencilBooked;
            return (
              <Link
                key={href}
                href={href}
                className={`relative px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-all no-underline
                  ${active ? "bg-[#FAECEE] text-[#8B1A2F]" : "text-[#7A6E66] hover:text-[#1C1612] hover:bg-[#F7F4EF]"}`}
              >
                {label}
                {showDot && (
                  <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#E2B94A]" />
                )}
              </Link>
            );
          })}
        </div>

        <Link href="/profile" className="no-underline">
          <div className="w-8 h-8 rounded-full bg-[#8B1A2F] flex items-center justify-center text-white text-[12px] font-medium cursor-pointer hover:bg-[#6B1224] transition-colors">
            {initials}
          </div>
        </Link>
      </div>
    </nav>
  );
}
