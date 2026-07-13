"use client";

import React, { useState } from "react";

interface EditModalProps {
  profile: any;
  isOpen: boolean;
  onClose: () => void;
  onSave: (formData: any) => void;
}

export default function EditProfileModal({ profile, isOpen, onClose, onSave }: EditModalProps) {
  if (!isOpen) return null;

  const [form, setForm] = useState({
    full_name: profile?.full_name || "",
    preferred_name: profile?.preferred_name || "",
    age: profile?.age || "28",
    height: profile?.height || "170",
    weight: profile?.weight || "65",
    body_type: "Average",
    skin_tone: "Tan",
    occupation: profile?.profession || "",
    religion: profile?.religion || "Buddhist",
    caste: profile?.caste || "",
    father_occupation: "",
    mother_occupation: "",
    family_background: "Middle"
  });

  const [profilePic, setProfilePic] = useState<File | null>(null);
  const [horoscopePdf, setHoroscopePdf] = useState<File | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Convert to multi-part form data to support file structures alongside JSON strings
    const multiPartData = new FormData();
    Object.entries(form).forEach(([key, val]) => {
      multiPartData.append(key, val);
    });
    
    if (profilePic) multiPartData.append("profile_picture", profilePic);
    if (horoscopePdf) multiPartData.append("horoscope_pdf", horoscopePdf);

    onSave(multiPartData);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-[#150a2b] border border-[#C5A059]/30 p-6 rounded-sm max-w-3xl w-full max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl">
        
        <div>
          <h2 className="font-serif text-lg text-white">Complete Profile Configuration Setup</h2>
          <p className="text-[10px] text-gray-400 font-mono uppercase tracking-wider">Comprehensive User Matrix Input</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 text-xs text-gray-300">
          
          {/* SECTION 1: PERSONAL & PHYSICAL */}
          <div className="space-y-3 border-b border-white/5 pb-4">
            <p className="text-[#C5A059] font-mono font-bold uppercase tracking-wide text-[10px]">1. Personal & Physical Architecture</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-gray-400 mb-1">Full Name</label>
                <input type="text" value={form.full_name} onChange={e=>setForm({...form, full_name:e.target.value})} className="w-full bg-[#0f0620] border border-[#C5A059]/20 p-2 text-white rounded-sm focus:outline-none focus:border-[#C5A059]"/>
              </div>
              <div>
                <label className="block text-gray-400 mb-1">Preferred Name</label>
                <input type="text" value={form.preferred_name} onChange={e=>setForm({...form, preferred_name:e.target.value})} className="w-full bg-[#0f0620] border border-[#C5A059]/20 p-2 text-white rounded-sm focus:outline-none"/>
              </div>
              <div>
                <label className="block text-gray-400 mb-1">Age (Years)</label>
                <input type="number" value={form.age} onChange={e=>setForm({...form, age:e.target.value})} className="w-full bg-[#0f0620] border border-[#C5A059]/20 p-2 text-white rounded-sm focus:outline-none"/>
              </div>
              <div>
                <label className="block text-gray-400 mb-1">Height (cm)</label>
                <input type="number" value={form.height} onChange={e=>setForm({...form, height:e.target.value})} className="w-full bg-[#0f0620] border border-[#C5A059]/20 p-2 text-white rounded-sm focus:outline-none"/>
              </div>
              <div>
                <label className="block text-gray-400 mb-1">Weight (kg)</label>
                <input type="number" value={form.weight} onChange={e=>setForm({...form, weight:e.target.value})} className="w-full bg-[#0f0620] border border-[#C5A059]/20 p-2 text-white rounded-sm focus:outline-none"/>
              </div>
            </div>
          </div>

          {/* SECTION 2: CAREER & SOCIAL STRAIN */}
          <div className="space-y-3 border-b border-white/5 pb-4">
            <p className="text-[#C5A059] font-mono font-bold uppercase tracking-wide text-[10px]">2. Career, Religion & Caste Matrices</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-gray-400 mb-1">Occupation</label>
                <input type="text" value={form.occupation} onChange={e=>setForm({...form, occupation:e.target.value})} className="w-full bg-[#0f0620] border border-[#C5A059]/20 p-2 text-white rounded-sm focus:outline-none"/>
              </div>
              <div>
                <label className="block text-gray-400 mb-1">Religion</label>
                <select value={form.religion} onChange={e=>setForm({...form, religion:e.target.value})} className="w-full bg-[#0f0620] border border-[#C5A059]/20 p-2 text-white rounded-sm focus:outline-none">
                  <option value="Buddhist">Buddhist</option>
                  <option value="Hindu">Hindu</option>
                  <option value="Christian">Christian</option>
                  <option value="Muslim">Muslim</option>
                </select>
              </div>
              <div>
                <label className="block text-gray-400 mb-1">Caste Strain</label>
                <input type="text" value={form.caste} onChange={e=>setForm({...form, caste:e.target.value})} className="w-full bg-[#0f0620] border border-[#C5A059]/20 p-2 text-white rounded-sm focus:outline-none"/>
              </div>
            </div>
          </div>

          {/* SECTION 3: FILE ASSETS PROCESSING */}
          <div className="space-y-3 pb-2">
            <p className="text-[#C5A059] font-mono font-bold uppercase tracking-wide text-[10px]">3. Asset Media & Document Uploader</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-[#0f0620] p-3 border border-white/5 rounded-sm">
                <label className="block text-gray-400 mb-1">Avatar Profile Picture Image</label>
                <input type="file" accept="image/*" onChange={e => e.target.files && setProfilePic(e.target.files[0])} className="text-gray-400 text-xs file:mr-2 file:py-1 file:px-2 file:bg-[#C5A059]/10 file:text-[#C5A059] file:border-0 file:rounded-sm cursor-pointer"/>
              </div>
              <div className="bg-[#0f0620] p-3 border border-white/5 rounded-sm">
                <label className="block text-gray-400 mb-1">Astrology Horoscope PDF Data File</label>
                <input type="file" accept=".pdf" onChange={e => e.target.files && setHoroscopePdf(e.target.files[0])} className="text-gray-400 text-xs file:mr-2 file:py-1 file:px-2 file:bg-[#C5A059]/10 file:text-[#C5A059] file:border-0 file:rounded-sm cursor-pointer"/>
              </div>
            </div>
          </div>

          {/* TRIGGER BUTTONS */}
          <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-white/10 hover:bg-white/5 font-bold uppercase text-[10px] tracking-wider rounded-sm transition-all">
              Abort Changes
            </button>
            <button type="submit" className="px-5 py-2 bg-gradient-to-r from-[#C5A059] to-[#dfc07a] text-black font-bold uppercase text-[10px] tracking-wider rounded-sm hover:brightness-110 transition-all">
              Save Verification Profile
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}