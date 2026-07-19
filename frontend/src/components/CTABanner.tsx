"use client";

import Link from "next/link";

export default function CTABanner() {
  return (
    <div
      className="relative py-24 px-6 text-center overflow-hidden border-t border-b"
      style={{
        background: "linear-gradient(135deg, #f0418f 0%, #d82f77 52%, #b2245f 100%)",
        borderColor: "rgba(255, 255, 255, 0.28)",
      }}
    >
      {/* Structural layout glow radial overlay */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-screen"
        style={{
          background: "radial-gradient(ellipse 60% 70% at 50% 50%, rgba(255,255,255,0.2) 0%, transparent 80%)",
        }}
      />

      <div className="relative z-10 max-w-4xl mx-auto">
        <h2
          className="font-cormorant font-light text-white mb-4"
          style={{ fontSize: "clamp(2.2rem, 4.5vw, 3.8rem)", lineHeight: 1.15 }}
        >
          Your story begins <em className="italic text-white">here</em>
        </h2>

        <p className="text-sm leading-relaxed max-w-md mx-auto mb-10 text-white/94 font-light">
          Join thousands of Sri Lankan families who trust Vows &amp; Venues to guide life&apos;s most beautiful legacy.
        </p>

        <div className="flex flex-wrap gap-4 justify-center items-center">
          <Link
            href="/registration/register"
            className="vv-home-btn-primary px-10 py-4 text-xs ring-1 ring-white/35"
          >
            Create Free Account
          </Link>
          <Link
            href="/registration/login"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-white/80 bg-transparent px-10 py-4 text-xs font-bold tracking-[0.08em] uppercase text-white transition-all duration-300 hover:border-white hover:bg-white/15"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
