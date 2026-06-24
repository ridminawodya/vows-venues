"use client";

import React from "react";

export interface CompatibilityCategory {
  name: string;
  score: number;
  icon: string;
}

export interface CompatibilityReportProps {
  profileName: string;
  overallScore: number;
  categories: CompatibilityCategory[];
}

export default function CompatibilityReport({
  profileName,
  overallScore,
  categories = []
}: CompatibilityReportProps) {
  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden max-w-2xl w-full mx-auto">
      {/* Top Banner Accent */}
      <div className="bg-[#4a1c24] text-white p-8 relative flex justify-between items-center">
        <div>
          <span className="text-xs bg-amber-500/20 text-amber-400 border border-amber-500/30 px-3 py-1 rounded-full font-bold uppercase tracking-wider">
            Strictly Confidential
          </span>
          <h2 className="text-3xl font-extrabold mt-3 tracking-tight text-white">Compatibility Profile</h2>
          <p className="text-gray-300 text-sm mt-1 font-medium">
            Analytical match breakdown with <span className="text-white underline">{profileName}</span>
          </p>
        </div>
        
        {/* Circular Display */}
        <div className="relative flex items-center justify-center w-24 h-24 rounded-full border-4 border-amber-400 bg-[#5c2731] shadow-xl">
          <div className="text-center">
            <span className="text-2xl font-black text-white">{overallScore}%</span>
            <p className="text-[9px] uppercase tracking-widest font-bold text-amber-300 block">Match</p>
          </div>
        </div>
      </div>

      {/* Dynamic Criteria Analytics Section */}
      <div className="p-8 flex flex-col gap-5 bg-[#fffdfb]">
        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Weighted Vectors</h3>
        {categories.map((category, index) => (
          <div key={index} className="flex flex-col gap-1.5">
            <div className="flex justify-between text-sm font-bold">
              <span className="text-gray-700 flex items-center gap-2">
                <span>{category.icon}</span>
                {category.name}
              </span>
              <span className="text-[#4a1c24]">{category.score}%</span>
            </div>
            <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-amber-400 to-[#4a1c24] rounded-full transition-all duration-500" 
                style={{ width: `${category.score}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}