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
    <section className="relative min-h-screen flex items-center justify-center py-20 px-6 md:px-16 overflow-hidden bg-[#0f0620]">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70%] h-[60%] rounded-full bg-[#6d28d9]/15 blur-[120px] pointer-events-none" />
      <div className="max-w-5xl w-full mx-auto relative z-10">
        <div className="bg-[#1e0f38]/50 backdrop-blur-md border border-[#C5A059]/20 rounded-sm p-8 md:p-12 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          <form onSubmit={handleQuickEvaluation} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C5A059]/10 border border-[#C5A059]/20">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span className="text-[10px] tracking-[0.2em] font-medium uppercase text-[#dfc07a]">
                  Instant Heritage Matchmaker
                </span>
              </div>
              <h2 className="font-serif font-light text-[#fdf8f0] text-3xl sm:text-4xl leading-tight">
                See How Many Elite Matches <br /> Are Waiting For You
              </h2>
            </div>

            <div className="lg:col-span-5 flex flex-col items-center justify-center lg:items-end">
              <button
                type="submit"
                disabled={isLoading}
                className="group relative w-full sm:w-auto min-w-[240px] px-8 py-5 bg-gradient-to-r from-[#8b5cf6] via-[#a78bfa] to-[#D4AF37] text-[#0F051A] text-xs font-bold tracking-widest uppercase rounded-sm transition-all duration-300 hover:brightness-110 active:scale-[0.99] shadow-[0_4px_30px_rgba(139,92,246,0.25)] text-center disabled:opacity-50"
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