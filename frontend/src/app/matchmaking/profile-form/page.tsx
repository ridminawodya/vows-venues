"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";

export default function MultiStepProfileForm() {
  const router = useRouter();
  const [step, setStep] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Field Options Lists
  const qualificationOptions = ["GCE O/L", "GCE A/L", "Diploma", "Bachelors", "Masters", "PhD", "Professional"];
  const religionOptions = ["Buddhist", "Hindu", "Christian", "Muslim", "Other"];
  const casteOptions = ["Govi", "Karava", "Durava", "Salagama", "Rada", "Other", "Any"];
  const nakathaOptions = ["Aswida", "Berana", "Kethi", "Rohini", "Muwasira", "Ada", "Punasal", "Pusha", "Aslesha"];
  const districtOptions = [
    "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle", "Matara", 
    "Hambantota", "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu", "Batticaloa", 
    "Ampara", "Trincomalee", "Kurunegala", "Puttalam", "Anuradhapura", "Polonovaruwa", 
    "Badulla", "Monaragala", "Ratnapura", "Kegalle"
  ];

  // Primary State Data maps
  const [profileData, setProfileData] = useState({
    email: "test_user@example.com", // Fallback local tracker
    preferred_name: "",
    gender: "Male",
    date_of_birth: "1998-05-12",
    age: "28",
    nic: "",
    phone: "",
    address: "",
    province: "Western",
    district: "Colombo",
    city: "Colombo",
    height: "170",
    weight: "65",
    body_type: "Average",
    skin_tone: "Tan",
    occupation: "Software Engineer",
    monthly_income: "150000",
    religion: "Buddhist",
    caste: "Govi",
    personality: "Balanced",
    birth_time: "",
    birth_place: "",
    nakatha: "Aswida",
    smoking: "No",
    drinking: "No",
    family_type: "Nuclear",
    family_background: "Moderate",
    family_income: "350000"
  });

  const [preferenceData, setPreferenceData] = useState({
    min_age: "22",
    max_age: "35",
    min_height: "150",
    max_height: "190",
    min_income: "80000",
    pref_family_background: "Moderate"
  });

  // Dynamic Array trackers
  const [qualifications, setQualifications] = useState<string[]>(["Bachelors"]);
  const [selQual, setSelQual] = useState("Bachelors");

  const [targetReligions, setTargetReligions] = useState<string[]>(["Buddhist"]);
  const [selRel, setSelRel] = useState("Buddhist");

  const [targetDistricts, setTargetDistricts] = useState<string[]>(["Colombo"]);
  const [selDist, setSelDist] = useState("Colombo");

  // Raw Binary File Hooks
  const [profilePic, setProfilePic] = useState<File | null>(null);
  const [horoscopeImage, setHoroscopeImage] = useState<File | null>(null);

  // Dynamic calculation of age based on DOB updates
  useEffect(() => {
    if (!profileData.date_of_birth) return;
    const dob = new Date(profileData.date_of_birth);
    const rightNow = new Date();
    let currentAge = rightNow.getFullYear() - dob.getFullYear();
    const mDiff = rightNow.getMonth() - dob.getMonth();
    if (mDiff < 0 || (mDiff === 0 && rightNow.getDate() < dob.getDate())) {
      currentAge--;
    }
    setProfileData(prev => ({ ...prev, age: String(currentAge >= 0 ? currentAge : 0) }));
  }, [profileData.date_of_birth]);

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setProfileData({ ...profileData, [e.target.name]: e.target.value });
  };

  const addTag = (item: string, currentTags: string[], setTags: React.Dispatch<React.SetStateAction<string[]>>) => {
    if (!currentTags.includes(item)) setTags([...currentTags, item]);
  };

  const removeTag = (itemToRemove: string, currentTags: string[], setTags: React.Dispatch<React.SetStateAction<string[]>>) => {
    setTags(currentTags.filter(t => t !== itemToRemove));
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    const dataHub = new FormData();

    // Map profile text criteria
    Object.entries(profileData).forEach(([key, val]) => dataHub.append(key, val));
    // Map preference text criteria
    Object.entries(preferenceData).forEach(([key, val]) => dataHub.append(`pref_${key}`, val));

    // Handle role calculations implicitly based on selected gender configurations
    dataHub.append("role", profileData.gender === "Male" ? "Groom" : "Bride");

    // Flatten lists out for multi-part array transmission
    qualifications.forEach(q => dataHub.append("highest_qualifications[]", q));
    targetReligions.forEach(r => dataHub.append("pref_religions[]", r));
    targetDistricts.forEach(d => dataHub.append("pref_districts[]", d));

    // Append direct binary uploads if present
    if (profilePic) dataHub.append("profile_picture", profilePic);
    if (horoscopeImage) dataHub.append("horoscope_image", horoscopeImage);

    try {
      const res = await fetch("http://127.0.0.1:8000/api/matchmaking/register/", {
        method: "POST",
        body: dataHub // Content-Type left completely blank to force multipart boundary rendering
      });

      if (res.ok) {
        alert("Matchmaking Matrix Saved Successfully!");
        localStorage.setItem("vv_trial_email", profileData.email); 
        router.push("/matchmaking/dashboard");
      } else {
        const errors = await res.json().catch(() => "Payload sync fault occurred.");
        alert("Failed to submit profile parameters:\n" + JSON.stringify(errors, null, 2));
      }
    } catch (err) {
      console.error(err);
      alert("Network exception connection problem.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen py-16 px-4 md:px-8 text-[#4a1a39]" style={{ background: "var(--mm-bg-main)" }}>
      <div className="max-w-4xl mx-auto p-8 md:p-12 rounded-2xl border backdrop-blur-md shadow-[0_20px_50px_rgba(230,63,136,0.14)]" style={{ background: "var(--mm-panel)", borderColor: "var(--mm-border)" }}>
        
        {/* Step Indicator Header */}
        <div className="mb-10">
          <div className="flex justify-between items-center text-xs tracking-[0.2em] uppercase text-[#cc2d71] font-semibold">
            <span>Step {step} of 4 • {step === 1 ? "Identity" : step === 2 ? "Career & Education" : step === 3 ? "Astrology" : "Requirements"}</span>
            <span>{step * 25}% Complete</span>
          </div>
          <div className="w-full h-[2px] mt-3 bg-[#f2c8dd]">
            <div className="h-[2px] transition-all duration-500 bg-[#e63f88]" style={{ width: `${step * 25}%` }}></div>
          </div>
        </div>

        {/* STEP 1: Personal Profile */}
        {step === 1 && (
          <div className="space-y-6">
            <h3 className="font-cormorant text-3xl font-light text-[#cc2d71]">Personal Base Setup</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">Email Identity</label>
                <input type="email" name="email" value={profileData.email} onChange={handleProfileChange} className="w-full p-3 text-sm outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39] focus:border-[#e63f88]" />
              </div>
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">Preferred Name</label>
                <input type="text" name="preferred_name" value={profileData.preferred_name} onChange={handleProfileChange} className="w-full p-3 text-sm outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39] focus:border-[#e63f88]" />
              </div>
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">Gender Identity (Auto-maps Role)</label>
                <select name="gender" value={profileData.gender} onChange={handleProfileChange} className="w-full p-3 text-sm outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39] focus:border-[#e63f88]">
                  <option value="Male">Male (Groom)</option>
                  <option value="Female">Female (Bride)</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">Date of Birth</label>
                <input type="date" name="date_of_birth" value={profileData.date_of_birth} onChange={handleProfileChange} className="w-full p-3 text-sm outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39] focus:border-[#e63f88]" />
              </div>
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-500 mb-2">Calculated Age (Automatic)</label>
                <input type="text" disabled value={`${profileData.age} Years Old`} className="w-full p-3 text-sm font-mono cursor-not-allowed rounded-lg bg-[#fde8f3] border border-[#f5c2dc] text-[#cc2d71]" />
              </div>
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">NIC Number</label>
                <input type="text" name="nic" value={profileData.nic} onChange={handleProfileChange} className="w-full p-3 text-sm outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39] focus:border-[#e63f88]" />
              </div>
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">Profile Picture Asset File</label>
                <input type="file" accept="image/*" onChange={e => e.target.files && setProfilePic(e.target.files[0])} className="w-full p-2 text-xs rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#7f4968]" />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Career & Multi-Education */}
        {step === 2 && (
          <div className="space-y-6">
            <h3 className="font-cormorant text-3xl font-light text-[#cc2d71]">Career & Education Pipeline</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">Current Occupation</label>
                <input type="text" name="occupation" value={profileData.occupation} onChange={handleProfileChange} className="w-full p-3 text-sm outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39]" />
              </div>
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">Monthly Basic Revenue (LKR)</label>
                <input type="number" name="monthly_income" value={profileData.monthly_income} onChange={handleProfileChange} className="w-full p-3 text-sm outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39]" />
              </div>

              {/* Multi Selection Dropdown System for Qualifications */}
              <div className="md:col-span-2 p-4 border rounded-xl space-y-3 bg-[#fff6fb] border-[#f2cade]">
                <label className="block text-[10px] tracking-widest uppercase text-gray-400">Add Academic Qualifications</label>
                <div className="flex gap-3">
                  <select value={selQual} onChange={e => setSelQual(e.target.value)} className="p-3 text-sm flex-1 focus:outline-none rounded-lg bg-white border border-[#e63f88]/25 text-[#4a1a39]">
                    {qualificationOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                  <button type="button" onClick={() => addTag(selQual, qualifications, setQualifications)} className="px-5 bg-[#ffd5e8] border border-[#e63f88]/45 text-[#cc2d71] text-xs font-mono uppercase flex items-center gap-1 font-bold hover:bg-[#e63f88] hover:text-white tracking-wider transition-all rounded-lg">
                    <Plus className="w-4 h-4"/> Stack
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {qualifications.map(q => (
                    <span key={q} className="bg-white border border-[#e63f88]/35 text-[#4a1a39] px-3 py-1 rounded-lg flex items-center gap-2 font-mono text-xs">
                      {q} <X className="w-3.5 h-3.5 text-red-400 cursor-pointer hover:text-red-500" onClick={() => removeTag(q, qualifications, setQualifications)}/>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Religion & Custom Horoscope Asset */}
        {step === 3 && (
          <div className="space-y-6">
            <h3 className="font-cormorant text-3xl font-light text-[#cc2d71]">Astrological Matrix Specifications</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">Religion Group</label>
                <select name="religion" value={profileData.religion} onChange={handleProfileChange} className="w-full p-3 text-sm focus:outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39]">
                  {religionOptions.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">Lineage Caste</label>
                <select name="caste" value={profileData.caste} onChange={handleProfileChange} className="w-full p-3 text-sm focus:outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39]">
                  {casteOptions.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">Nakatha Star Sign (Optional)</label>
                <select name="nakatha" value={profileData.nakatha} onChange={handleProfileChange} className="w-full p-3 text-sm focus:outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39]">
                  {nakathaOptions.map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">Time of Birth (Optional)</label>
                <input type="text" name="birth_time" placeholder="e.g. 09:23 PM" value={profileData.birth_time} onChange={handleProfileChange} className="w-full p-3 text-sm outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39]" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">Place of Birth (Optional)</label>
                <input type="text" name="birth_place" placeholder="e.g. Kandy General Hospital" value={profileData.birth_place} onChange={handleProfileChange} className="w-full p-3 text-sm outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39]" />
              </div>
              <div className="md:col-span-3 p-4 border rounded-xl bg-[#fff6fb] border-[#f2cade]">
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2 font-bold">Upload Digital Horoscope Asset (Optional Image Upload)</label>
                <input type="file" accept="image/*" onChange={e => e.target.files && setHoroscopeImage(e.target.files[0])} className="text-[#7f4968] text-xs block w-full file:bg-white file:border file:border-[#e63f88]/20 file:text-[#4a1a39] file:px-4 file:py-2 file:cursor-pointer hover:file:bg-[#fff0f8]" />
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Target Preferences Matrix */}
        {step === 4 && (
          <div className="space-y-6">
            <h3 className="font-cormorant text-3xl font-light text-[#cc2d71]">Strategic Match Demands</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">Minimum Acceptable Age</label>
                <input type="number" value={preferenceData.min_age} onChange={e => setPreferenceData({...preferenceData, min_age: e.target.value})} className="w-full p-3 text-sm outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39]" />
              </div>
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">Maximum Acceptable Age</label>
                <input type="number" value={preferenceData.max_age} onChange={e => setPreferenceData({...preferenceData, max_age: e.target.value})} className="w-full p-3 text-sm outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39]" />
              </div>

              {/* Target Multi Religions Dropdown selection */}
              <div className="p-4 border rounded-xl space-y-2 bg-[#fff6fb] border-[#f2cade]">
                <label className="block text-[10px] tracking-widest uppercase text-gray-400">Target Religions Criteria</label>
                <div className="flex gap-2">
                  <select value={selRel} onChange={e => setSelRel(e.target.value)} className="p-2 text-sm flex-1 focus:outline-none rounded-lg bg-white border border-[#e63f88]/25 text-[#4a1a39]">
                    {religionOptions.concat("Any").map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                  <button type="button" onClick={() => addTag(selRel, targetReligions, setTargetReligions)} className="px-3 bg-[#ffd5e8] border border-[#e63f88]/45 text-[#cc2d71] font-mono text-xs uppercase font-bold rounded-lg">Add</button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {targetReligions.map(r => (
                    <span key={r} className="bg-white border border-[#e63f88]/35 text-[#4a1a39] pl-2 pr-1 py-0.5 font-mono text-[10px] flex items-center gap-1 rounded-lg">
                      {r} <X className="w-3 h-3 text-red-400 cursor-pointer" onClick={() => removeTag(r, targetReligions, setTargetReligions)}/>
                    </span>
                  ))}
                </div>
              </div>

              {/* Target Multi Districts Dropdown selection */}
              <div className="p-4 border rounded-xl space-y-2 bg-[#fff6fb] border-[#f2cade]">
                <label className="block text-[10px] tracking-widest uppercase text-gray-400">Target Geolocation Districts</label>
                <div className="flex gap-2">
                  <select value={selDist} onChange={e => setSelDist(e.target.value)} className="p-2 text-sm flex-1 focus:outline-none rounded-lg bg-white border border-[#e63f88]/25 text-[#4a1a39]">
                    {districtOptions.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <button type="button" onClick={() => addTag(selDist, targetDistricts, setTargetDistricts)} className="px-3 bg-[#ffd5e8] border border-[#e63f88]/45 text-[#cc2d71] font-mono text-xs uppercase font-bold rounded-lg">Add</button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {targetDistricts.map(d => (
                    <span key={d} className="bg-white border border-[#e63f88]/35 text-[#4a1a39] pl-2 pr-1 py-0.5 font-mono text-[10px] flex items-center gap-1 rounded-lg">
                      {d} <X className="w-3 h-3 text-red-400 cursor-pointer" onClick={() => removeTag(d, targetDistricts, setTargetDistricts)}/>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Wizard Navigation Controller System */}
        <div className="mt-12 flex justify-between items-center pt-6 border-t border-[#efbfd8]">
          {step > 1 && (
            <button type="button" onClick={() => setStep(s => s - 1)} className="px-6 py-3 border border-[#e63f88]/30 text-xs tracking-widest uppercase text-[#cc2d71] hover:bg-[#ffe7f3] transition duration-300 rounded-lg">
              Previous
            </button>
          )}
          <div className="ml-auto">
            {step < 4 ? (
              <button type="button" onClick={() => setStep(s => s + 1)} className="px-8 py-3 bg-gradient-to-r from-[#ff8eb8] to-[#e63f88] hover:brightness-110 text-white text-xs font-bold tracking-widest uppercase transition duration-300 rounded-lg">
                Next Step
              </button>
            ) : (
              <button type="button" onClick={handleSubmit} disabled={isLoading} className="px-8 py-3 bg-gradient-to-r from-[#ff8eb8] to-[#e63f88] hover:brightness-110 text-white text-xs font-bold tracking-widest uppercase transition duration-300 disabled:opacity-50 rounded-lg">
                {isLoading ? "Compiling Matrix..." : "Save Setup & Finish"}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}