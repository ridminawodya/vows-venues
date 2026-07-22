"use client";

import Link from "next/link";

export default function Navbar() {
  return (
    <nav
      className="sticky top-0 z-50 border-b"
      style={{
        background: "rgba(255,255,255,0.92)",
        backdropFilter: "blur(10px)",
        borderColor: "var(--border-gold)",
      }}
    >
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* Logo */}
        <Link href="/marketplace" className="leading-tight">
          <h1 className="text-2xl font-bold" style={{ color: "var(--text-primary)" }}>
            Vows <span style={{ color: "var(--gold)" }}>&amp;</span> Venues
          </h1>
          <p
            className="text-[11px] tracking-[3px] uppercase mt-0.5"
            style={{ color: "var(--gold)" }}
          >
            .Online
          </p>
        </Link>

        {/* Nav links */}
        <div className="hidden md:flex items-center gap-10">
          <Link
            href="#services"
            className="text-xs font-semibold tracking-[2px] uppercase transition hover:text-[var(--gold)]"
            style={{ color: "var(--purple)" }}
          >
            How It Works
          </Link>
          <Link
            href="/marketplace/vendor-dashboard"
            className="text-xs font-semibold tracking-[2px] uppercase transition hover:text-[var(--gold)]"
            style={{ color: "var(--purple)" }}
          >
            For Vendors
          </Link>
          <Link
            href="/marketplace/vendors"
            className="text-xs font-semibold tracking-[2px] uppercase transition hover:text-[var(--gold)]"
            style={{ color: "var(--purple)" }}
          >
            Success Stories
          </Link>
        </div>

        {/* Sign in */}
        <Link
          href="/marketplace/vendor-dashboard"
          className="text-xs font-semibold tracking-[2px] uppercase px-6 py-2.5 rounded-full border transition hover:bg-[var(--gold-soft)]"
          style={{ color: "var(--gold)", borderColor: "var(--gold)" }}
        >
          Sign In
        </Link>
      </div>
    </nav>
  );
}
