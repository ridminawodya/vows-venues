// src/components/QuickMatchTeaser.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function QuickMatchTeaser() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const handleQuickEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Direct clean routing straight to the progressive multi-step onboarding form
    setTimeout(() => {
      router.push("/matchmaking/profile-form");
    }, 500);
  };

  return (
    <section className="relative flex items-center justify-center py-28 md:py-36 px-6 md:px-16 overflow-hidden bg-[#FCFBF7]">
      <div className="vv-qm-bg" aria-hidden="true">
        <div
          className="vv-qm-slide"
          style={{
            backgroundImage: "url('/images/1.jpeg')",
            backgroundPosition: "16% 54%",
            backgroundSize: "contain",
            backgroundRepeat: "no-repeat",
          }}
        />
        <div className="vv-qm-slide vv-qm-slide-delayed" style={{ backgroundImage: "url('/images/2.jpeg')", backgroundPosition: "center 46%" }} />
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(26,12,20,0.2)_0%,rgba(78,22,38,0.15)_35%,rgba(216,190,132,0.08)_100%)] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[64%] h-[52%] rounded-full bg-[#C6A15B]/20 blur-[110px] pointer-events-none" />
      <div className="w-full max-w-6xl mx-auto relative z-10 flex justify-end">
        <div className="w-full max-w-[820px] bg-[#FFFFFF]/85 backdrop-blur-sm border border-[#C6A15B]/30 rounded-sm p-7 md:p-8 shadow-[0_18px_42px_rgba(78,22,38,0.16)]">
          <form onSubmit={handleQuickEvaluation} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C6A15B]/12 border border-[#C6A15B]/25">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span className="text-[10px] tracking-[0.2em] font-medium uppercase text-[#9B7D3F]">
                  Instant Heritage Matchmaker
                </span>
              </div>
              <h2 className="font-serif font-light text-[#2E2B2B] text-3xl sm:text-4xl leading-tight">
                See How Many Elite Matches <br /> Are Waiting For You
              </h2>
            </div>

            <div className="lg:col-span-5 flex flex-col items-center justify-center lg:items-end">
              <button
                type="submit"
                disabled={isLoading}
                className="group relative vv-home-btn-primary w-full sm:w-auto min-w-[240px] px-8 py-5 text-xs text-center disabled:opacity-50 shadow-[0_12px_30px_rgba(101,29,50,0.3)] ring-1 ring-white/35"
              >
                {isLoading ? "Redirecting..." : "Proceed to Matchmaking"}
                <span className="inline-block transition-transform duration-300 group-hover:translate-x-1 ml-2">→</span>
              </button>
            </div>

          </form>
        </div>
      </div>
    </section>
  );
}