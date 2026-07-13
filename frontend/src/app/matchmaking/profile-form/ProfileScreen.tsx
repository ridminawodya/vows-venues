"use client";

import React from "react";

interface ProfileScreenProps {
  profile: any;
  onEdit: () => void;
}

export default function ProfileScreen({ profile, onEdit }: ProfileScreenProps) {
  return (
    <div className="bg-[#1c0e35]/60 border border-[#C5A059]/20 p-6 rounded-sm grid grid-cols-1 md:grid-cols-3 gap-6 shadow-2xl relative">
      <div className="md:col-span-2 space-y-4">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-serif text-white tracking-wide">{profile.seeker_code}</h2>
          <span className="px-2 py-0.5 text-[9px] font-mono tracking-wider text-[#C5A059] bg-[#C5A059]/10 border border-[#C5A059]/30 uppercase rounded-sm">
            Anonymous Seeker
          </span>
        </div>
        <p className="text-xs text-gray-300 leading-relaxed max-w-xl">
          {profile.bio || "No custom bio defined. Complete your setup matrix to optimize backend matching queries."}
        </p>
        
        {/* STRUCTURAL INFO LISTS */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
          <div className="bg-[#0f0620]/50 p-2 border border-white/5 rounded-sm">
            <p className="text-[9px] uppercase tracking-wider text-gray-400">Demographics</p>
            <p className="text-xs font-semibold text-white mt-0.5">{profile.age} Yrs • {profile.height} cm</p>
          </div>
          <div className="bg-[#0f0620]/50 p-2 border border-white/5 rounded-sm">
            <p className="text-[9px] uppercase tracking-wider text-gray-400">Profession / Caste</p>
            <p className="text-xs font-semibold text-white mt-0.5">{profile.profession || "Unspecified"} / {profile.caste || "Any"}</p>
          </div>
          <div className="bg-[#0f0620]/50 p-2 border border-white/5 rounded-sm">
            <p className="text-[9px] uppercase tracking-wider text-gray-400">Astrology Details</p>
            <p className="text-xs font-semibold text-[#dfc07a] mt-0.5">{profile.horoscope_details?.rasi || "None"} • {profile.horoscope_details?.nakshatra || "None"}</p>
          </div>
        </div>
      </div>

      {/* EDIT INTERACTION COLUMN ZONE */}
      <div className="flex flex-col justify-between border-t md:border-t-0 md:border-l border-[#C5A059]/10 pt-4 md:pt-0 md:pl-6 space-y-4">
        <div className="space-y-1">
          <p className="text-[10px] uppercase tracking-wider text-gray-400">Porondam Horoscope Module</p>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${profile.horoscope_details?.porondam_match_enabled ? 'bg-emerald-400' : 'bg-rose-400'}`} />
            <p className="text-xs font-mono font-bold text-white uppercase">
              {profile.horoscope_details?.porondam_match_enabled ? "Activated" : "Disabled"}
            </p>
          </div>
        </div>

        {/* RE-IMPLEMENTED EDIT ACTION BUTTON */}
        <button 
          onClick={onEdit} 
          className="w-full py-2.5 border border-[#C5A059]/40 bg-[#C5A059]/5 text-[#C5A059] text-xs font-bold uppercase tracking-widest rounded-sm hover:bg-[#C5A059] hover:text-black transition-all shadow-md active:scale-95"
        >
          Edit Profile Framework
        </button>
      </div>
    </div>
  );
}