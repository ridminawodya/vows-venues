"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { User, FileText, Settings, Sparkles, ArrowRight, ArrowLeft } from "lucide-react";

export default function ProgressiveRegistrationWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  
  // Keep form values as strings for easy input handling
  const [form, setForm] = useState({
    email: "", password: "", full_name: "", preferred_name: "", gender: "Male", role: "Groom",
    date_of_birth: "1998-05-12", age: "28", nic: "", phone: "", address: "", province: "Western", district: "Colombo", city: "Colombo",
    height: "172", weight: "68", body_type: "Average", skin_tone: "Tan",
    highest_qualification: "Bachelors", occupation: "Software Engineer", monthly_income: "185000",
    religion: "Buddhist", caste: "Govi", personality: "Balanced", food_preference: "Non-Veg",
    family_type: "Nuclear", family_background: "Middle", family_income: "400000",
    // Partner Preference Matrix Fields
    pref_min_age: "22", pref_max_age: "32", pref_min_height: "150", pref_max_height: "180",
    pref_religion: "Buddhist", pref_caste: "Any", pref_family_background: "Middle", pref_min_income: "100000"
  });

  const [profilePic, setProfilePic] = useState<File | null>(null);
  const [horoscopeFile, setHoroscopeFile] = useState<File | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const executeFinalSubmission = async () => {
    const dataHub = new FormData();

    // Iterate and sanitize form payloads
    Object.entries(form).forEach(([key, val]) => {
      // List of numeric fields that backends commonly require to be actual numbers/integers
      const numericFields = [
        "age", "height", "weight", "monthly_income", "family_income",
        "pref_min_age", "pref_max_age", "pref_min_height", "pref_max_height", "pref_min_income"
      ];

      if (numericFields.includes(key)) {
        // Strip out commas/spaces and convert to standard numeric values
        const parsedValue = val.replace(/,/g, "").trim();
        dataHub.append(key, parsedValue);
      } else {
        dataHub.append(key, val);
      }
    });

    // Append standard file blobs
    if (profilePic) dataHub.append("profile_picture", profilePic);
    if (horoscopeFile) dataHub.append("horoscope_pdf", horoscopeFile);

    try {
      const res = await fetch("http://127.0.0.1:8000/api/matchmaking/register/", {
        method: "POST",
        body: dataHub,
        // CRITICAL: Do NOT set Content-Type header manually here. 
        // The browser must generate it with the boundary hash for multipart/form-data.
      });

      if (res.ok) {
        alert("Registration compiled! Redirecting to your active live feed dashboard...");
        localStorage.setItem("vv_trial_email", form.email);
        router.push("/matchmaking/dashboard");
      } else {
        // Capture dynamic validation errors sent back by your Django/FastAPI endpoint
        let backendError;
        try {
          backendError = await res.json();
        } catch {
          backendError = await res.text();
        }
        
        console.error("Payload Sync Fault Details:", backendError);
        alert(
          `Verification Data Payload Sync Fault (Status ${res.status}):\n` + 
          (typeof backendError === 'object' ? JSON.stringify(backendError, null, 2) : backendError)
        );
      }
    } catch (e: any) {
      console.error("Network system fault:", e);
      alert(
        `Network Error: Failed to reach the local API server.\n\n` +
        `1. Confirm your backend server is running on port 8000.\n` +
        `2. Ensure CORS headers are enabled on your backend.\n\n` +
        `Error Message: ${e.message}`
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#0f0620] text-gray-200 py-12 px-4 flex items-center justify-center">
      <div className="max-w-3xl w-full bg-[#150a2b] border border-[#C5A059]/20 p-8 rounded-sm space-y-6 shadow-2xl relative">
        
        {/* PROGRESSIVE FLOW HEADERS */}
        <div className="flex justify-between items-center border-b border-[#C5A059]/10 pb-4">
          <div>
            <h1 className="text-xl font-serif text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#C5A059]" /> Create Matchmaking Profile
            </h1>
            <p className="text-[10px] font-mono uppercase text-[#C5A059] tracking-widest mt-1">
              Step {step} of 3 • {step === 1 ? "Personal & Family Info" : step === 2 ? "Astrology & Horoscope Documents" : "Partner Preferences Matrix"}
            </p>
          </div>
          <div className="flex gap-2">
            {[1, 2, 3].map(i => (
              <div key={i} className={`w-2.5 h-2.5 rounded-full transition-all ${step >= i ? 'bg-[#C5A059]' : 'bg-white/10'}`} />
            ))}
          </div>
        </div>

        {/* ONBOARDING FLOW INPUT STEPS */}
        <div className="text-xs space-y-4 min-h-[320px]">
          {step === 1 && (
            <div className="space-y-4 animate-fadeIn">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-gray-400 mb-1">Full Name</label>
                  <input type="text" name="full_name" value={form.full_name} onChange={handleInputChange} className="w-full bg-[#0f0620] border border-white/10 p-2 text-white focus:outline-none focus:border-[#C5A059]"/>
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Preferred Name</label>
                  <input type="text" name="preferred_name" value={form.preferred_name} onChange={handleInputChange} className="w-full bg-[#0f0620] border border-white/10 p-2 text-white focus:outline-none"/>
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Email (Username)</label>
                  <input type="email" name="email" value={form.email} onChange={handleInputChange} className="w-full bg-[#0f0620] border border-white/10 p-2 text-white focus:outline-none"/>
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">National Identity Card (NIC)</label>
                  <input type="text" name="nic" value={form.nic} onChange={handleInputChange} className="w-full bg-[#0f0620] border border-white/10 p-2 text-white focus:outline-none"/>
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Gender Identity</label>
                  <select name="gender" value={form.gender} onChange={handleInputChange} className="w-full bg-[#0f0620] border border-white/10 p-2 text-white focus:outline-none">
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Employment Occupation</label>
                  <input type="text" name="occupation" value={form.occupation} onChange={handleInputChange} className="w-full bg-[#0f0620] border border-white/10 p-2 text-white focus:outline-none"/>
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Monthly Income (LKR)</label>
                  <input type="number" name="monthly_income" value={form.monthly_income} onChange={handleInputChange} className="w-full bg-[#0f0620] border border-white/10 p-2 text-white focus:outline-none"/>
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Family Status Tier</label>
                  <select name="family_background" value={form.family_background} onChange={handleInputChange} className="w-full bg-[#0f0620] border border-white/10 p-2 text-white focus:outline-none">
                    <option value="Middle">Middle Class</option>
                    <option value="Upper Middle">Upper Middle Class</option>
                    <option value="Upper">Upper Class</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-fadeIn">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-400 mb-1">Religion</label>
                  <select name="religion" value={form.religion} onChange={handleInputChange} className="w-full bg-[#0f0620] border border-white/10 p-2 text-white focus:outline-none">
                    <option value="Buddhist">Buddhist</option>
                    <option value="Hindu">Hindu</option>
                    <option value="Christian">Christian</option>
                    <option value="Muslim">Muslim</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Caste Strain</label>
                  <input type="text" name="caste" value={form.caste} onChange={handleInputChange} className="w-full bg-[#0f0620] border border-white/10 p-2 text-white focus:outline-none"/>
                </div>
                <div className="bg-[#0f0620] p-4 border border-white/5 rounded-sm col-span-2 space-y-3">
                  <div>
                    <label className="block text-gray-400 mb-1">Profile Photo Asset</label>
                    <input type="file" onChange={e => e.target.files && setProfilePic(e.target.files[0])} className="text-gray-400 text-xs"/>
                  </div>
                  <div className="pt-2 border-t border-white/5">
                    <label className="block text-gray-400 mb-1">Official Horoscope Document (PDF format)</label>
                    <input type="file" accept=".pdf" onChange={e => e.target.files && setHoroscopeFile(e.target.files[0])} className="text-gray-400 text-xs"/>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-fadeIn">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-gray-400 mb-1">Min Age Needed</label>
                  <input type="number" name="pref_min_age" value={form.pref_min_age} onChange={handleInputChange} className="w-full bg-[#0f0620] border border-white/10 p-2 text-white focus:outline-none"/>
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Max Age Needed</label>
                  <input type="number" name="pref_max_age" value={form.pref_max_age} onChange={handleInputChange} className="w-full bg-[#0f0620] border border-white/10 p-2 text-white focus:outline-none"/>
                </div>
                <div className="col-span-2">
                  <label className="block text-gray-400 mb-1">Target Religion Requirement</label>
                  <select name="pref_religion" value={form.pref_religion} onChange={handleInputChange} className="w-full bg-[#0f0620] border border-white/10 p-2 text-white focus:outline-none">
                    <option value="Buddhist">Buddhist Only</option>
                    <option value="Any">Accept Any Religion</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-gray-400 mb-1">Minimum Income Target Bracket (LKR)</label>
                  <input type="number" name="pref_min_income" value={form.pref_min_income} onChange={handleInputChange} className="w-full bg-[#0f0620] border border-white/10 p-2 text-white focus:outline-none"/>
                </div>
                <div className="col-span-2">
                  <label className="block text-gray-400 mb-1">Target Family Background Tier</label>
                  <select name="pref_family_background" value={form.pref_family_background} onChange={handleInputChange} className="w-full bg-[#0f0620] border border-white/10 p-2 text-white focus:outline-none">
                    <option value="Middle">Middle Class</option>
                    <option value="Upper Middle">Upper Middle Class</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* NAVIGATION SYSTEM BAR */}
        <div className="flex justify-between border-t border-white/5 pt-4">
          <button disabled={step === 1} onClick={() => setStep(step - 1)} className="px-4 py-2 border border-white/10 flex items-center gap-1.5 font-mono text-[10px] uppercase font-bold disabled:opacity-20 hover:bg-white/5 rounded-sm transition-all">
            <ArrowLeft className="w-3 h-3" /> Back
          </button>
          
          {step < 3 ? (
            <button onClick={() => setStep(step + 1)} className="px-5 py-2 bg-[#C5A059]/20 border border-[#C5A059]/40 text-[#C5A059] flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider rounded-sm hover:bg-[#C5A059] hover:text-black transition-all">
              Continue <ArrowRight className="w-3 h-3" />
            </button>
          ) : (
            <button onClick={executeFinalSubmission} className="px-6 py-2 bg-gradient-to-r from-[#C5A059] to-[#dfc07a] text-black font-mono text-[10px] font-bold uppercase tracking-widest rounded-sm hover:brightness-110 transition-all shadow-md">
              Compile Registration Matrix & Launch
            </button>
          )}
        </div>

      </div>
    </div>
  );
}