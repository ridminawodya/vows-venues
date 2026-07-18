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
    <section className="relative min-h-screen flex items-center justify-center py-20 px-6 md:px-16 overflow-hidden bg-[#FCEDEA]">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70%] h-[60%] rounded-full bg-[#F4A7A3]/30 blur-[120px] pointer-events-none" />
      <div className="max-w-5xl w-full mx-auto relative z-10">
        <div className="bg-[#FFF8F5]/70 backdrop-blur-md border border-[#D96C6C]/20 rounded-sm p-8 md:p-12 shadow-[0_20px_50px_rgba(216,108,108,0.15)]">
          <form onSubmit={handleQuickEvaluation} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D96C6C]/10 border border-[#D96C6C]/20">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span className="text-[10px] tracking-[0.2em] font-medium uppercase text-[#C85D5D]">
                  Instant Heritage Matchmaker
                </span>
              </div>
              <h2 className="font-serif font-light text-[#2E2E2E] text-3xl sm:text-4xl leading-tight">
                See How Many Elite Matches <br /> Are Waiting For You
              </h2>
            </div>

            <div className="lg:col-span-5 flex flex-col items-center justify-center lg:items-end">
              <button
                type="submit"
                disabled={isLoading}
                className="group relative vv-home-btn-primary w-full sm:w-auto min-w-[240px] px-8 py-5 text-xs text-center disabled:opacity-50"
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