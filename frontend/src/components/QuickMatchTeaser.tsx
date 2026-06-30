"use client";

import Link from "next/link";

export default function QuickMatchTeaser() {
  return (
    <section className="relative py-20 px-6 md:px-16 overflow-hidden bg-[#1a0008]">
      {/* Decorative luxury radial background flares */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70%] h-[60%] rounded-full bg-[#800020]/15 blur-[120px] pointer-events-none" />
      <div className="absolute top-10 right-10 w-[250px] h-[250px] rounded-full bg-[#C5A059]/5 blur-[90px] pointer-events-none" />

      <div className="max-w-5xl mx-auto relative z-10">
        <div className="bg-[#25030e]/50 backdrop-blur-md border border-[#C5A059]/20 rounded-sm p-8 md:p-12 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Left Content Column */}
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

              <h2 className="font-cormorant font-light text-[#fdf8f0] text-3xl sm:text-4xl leading-tight">
                See How Many Elite Matches <br />
                Are Waiting For You
              </h2>

              <p className="text-xs md:text-sm font-light text-[#fdf8f0]/60 leading-relaxed max-w-xl mx-auto lg:mx-0">
                Filter instantly by upcountry lineage, family background, and preferred professional diaspora metrics. Run our smart discovery check to gauge matching profiles before committing.
              </p>

              {/* Small Detail Highlights */}
              <div className="grid grid-cols-3 gap-4 pt-2 text-center lg:text-left">
                <div className="border-r border-[#C5A059]/10 last:border-0 pr-2">
                  <p className="text-lg font-cormorant text-[#C5A059]">1,400+</p>
                  <p className="text-[10px] uppercase tracking-wider text-[#fdf8f0]/40 font-light">Verified Profiles</p>
                </div>
                <div className="border-r border-[#C5A059]/10 last:border-0 pr-2">
                  <p className="text-lg font-cormorant text-[#C5A059]">100%</p>
                  <p className="text-[10px] uppercase tracking-wider text-[#fdf8f0]/40 font-light">Confidential</p>
                </div>
                <div>
                  <p className="text-lg font-cormorant text-[#C5A059]">No-Cost</p>
                  <p className="text-[10px] uppercase tracking-wider text-[#fdf8f0]/40 font-light">Initial Run</p>
                </div>
              </div>
            </div>

            {/* Right Interactive Button Column */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center lg:items-end">
              <Link
                href="/matchmaking/profile" /* Swap this with your target route like #quickmatch or /register */
                className="group relative w-full sm:w-auto min-w-[240px] px-8 py-5 bg-gradient-to-r from-[#9a7b3e] via-[#C5A059] to-[#dfc07a] text-[#1a0008] text-xs font-bold tracking-widest uppercase rounded-sm transition-all duration-300 hover:brightness-110 active:scale-[0.99] shadow-[0_4px_30px_rgba(197,160,89,0.25)] text-center"
              >
                Proceed to Matchmaking
                <span className="inline-block transition-transform duration-300 group-hover:translate-x-1 ml-2">
                  →
                </span>
              </Link>
              <p className="text-[11px] text-[#fdf8f0]/30 font-light mt-3 text-center lg:text-right">
                Takes less than 60 seconds • Secure
              </p>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}