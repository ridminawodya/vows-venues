"use client";

import Link from "next/link";

export default function CTABanner() {
  return (
    <div
      className="relative py-28 px-6 text-center overflow-hidden border-t border-b"
      style={{
        background: "linear-gradient(135deg, #3E0E5F 0%, #6B21A8 60%, #8B3FB5 100%)",
        borderColor: "rgba(212,175,55,0.25)",
      }}
    >
      {/* Structural layout glow radial overlay */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-screen"
        style={{
          background: "radial-gradient(ellipse 60% 70% at 50% 50%, rgba(212,175,55,0.12) 0%, transparent 80%)",
        }}
      />

      <div className="relative z-10 max-w-4xl mx-auto">
        <h2
          className="font-cormorant font-light text-[#F8F6F1] mb-4"
          style={{ fontSize: "clamp(2.2rem, 4.5vw, 3.8rem)", lineHeight: 1.15 }}
        >
          Your story begins <em className="italic text-[#D4AF37]">here</em>
        </h2>

        <p className="text-sm leading-relaxed max-w-md mx-auto mb-10 text-[#F8F6F1]/70 font-light">
          Join thousands of Sri Lankan families who trust Vows &amp; Venues to guide life&apos;s most beautiful legacy.
        </p>

        <div className="flex flex-wrap gap-4 justify-center items-center">
          <Link
            href="registration/register"
            className="px-10 py-4 bg-[#D4AF37] text-[#1A0F2E] text-xs font-semibold tracking-widest uppercase rounded-sm hover:bg-[#E8D5A8] hover:scale-[1.03] transition-all duration-300 shadow-[0_6px_30px_rgba(212,175,55,0.35)]"
          >
            Create Free Account
          </Link>
          <Link
            href="registration/login"
            className="px-10 py-4 border text-[#F8F6F1] text-xs font-medium tracking-widest uppercase rounded-sm transition-all duration-300 border-[#F8F6F1]/30 hover:border-white hover:bg-white/5"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
