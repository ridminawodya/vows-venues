"use client";

import React from "react";

interface MatchesFeedProps {
  matches: any[];
}

export default function MatchesFeed({ matches }: MatchesFeedProps) {
  return (
    <div className="space-y-4">
      <h3 className="font-serif text-lg text-white font-light tracking-wide border-b border-white/5 pb-2">
        Evaluated Compatible Seeker Matches
      </h3>

      <div className="grid grid-cols-1 gap-4">
        {matches.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-white/10 rounded-sm text-xs text-gray-400 font-mono">
            No compatible profiles passed your hard constraint requirements filters.
          </div>
        ) : (
          matches.map((item: any) => (
            <div key={item.seeker_code} className="bg-[#12071f] border border-white/5 p-5 rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#C5A059]/30 transition-all">
              <div className="space-y-2 max-w-xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-bold tracking-wider text-[#fdf8f0] font-mono">{item.seeker_code}</h4>
                  <span className="text-[10px] px-2 py-0.5 bg-white/5 text-gray-300 rounded-full">
                    {item.age} Yrs • {item.height}cm • {item.profession}
                  </span>
                </div>
                <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">{item.bio}</p>
                <p className="text-[11px] font-mono text-[#C5A059]">
                  📍 {item.location} • 📿 {item.religion} • 🪐 Rasi: {item.horoscope.rasi} ({item.horoscope.nakshatra})
                </p>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center shrink-0 border-t sm:border-t-0 border-white/5 pt-3 sm:pt-0 gap-2">
                <div className="text-right">
                  <p className="text-[9px] uppercase tracking-wider text-gray-400">Compatibility Score</p>
                  <p className="text-xl font-serif font-bold text-emerald-400">{item.compatibility_score}%</p>
                </div>
                <div className="bg-[#0f0620] px-2 py-1 rounded-sm border border-white/5 text-[10px] text-gray-400 font-mono">
                  Porondam: <span className="text-[#dfc07a] font-bold">{item.porondam_points}/36</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}