"use client";

import { useEffect, useState } from "react";

interface Match {
  id: number;
  email: string;
  preferred_name: string;
  gender: string;
  age: number;
  province: string;
  district: string;
  city: string;
  occupation: string;
  profile_picture: string | null;
  religion: string;
  caste: string;
  horoscope_available: boolean;
  family_background: string;
}

export default function MatchmakingDashboard() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Default active testing user identifier
  const testUserId = "test_user_1";

  const [filters, setFilters] = useState({
    ageMin: "",
    ageMax: "",
    religion: "",
    caste: "",
    district: "",
  });

  const getMatchData = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        userId: testUserId,
        ...filters
      });
      
      // Explicit target routing directly pointing to your Django local testing layer port
      const res = await fetch(`http://127.0.0.1:8000/api/matchmaking/matches/?${params.toString()}`);
      const data = await res.json();
      
      // Django DRF ListAPIView returns a plain JSON array directly rather than nested structures
      if (Array.isArray(data)) {
        setMatches(data);
      } else if (data.results && Array.isArray(data.results)) {
        setMatches(data.results);
      }
    } catch (err) {
      console.error("Match retrieval error", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getMatchData();
  }, []);

  return (
    <div className="min-h-screen bg-[#0f0620] text-[#fdf8f0]">
      {/* Header */}
      <header className="border-b border-[#C5A059]/10 bg-[#1e0f38]/60 backdrop-blur-md px-6 py-6 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="font-cormorant text-3xl font-light text-[#dfc07a]">Elite Heritage Matchmaker</h1>
            <p className="text-[10px] tracking-widest uppercase text-gray-400 mt-1">Authorization-Free Sandbox Feed</p>
          </div>
          <div className="bg-[#1e0f38] border border-[#C5A059]/20 px-4 py-2 flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[10px] tracking-widest uppercase font-semibold text-[#dfc07a]">Active Testing: {testUserId}</span>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-10 grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Filters Panel */}
        <aside className="lg:col-span-1 bg-[#1e0f38]/50 border border-[#C5A059]/10 p-6 rounded-none backdrop-blur-md h-fit">
          <h3 className="font-cormorant text-xl text-[#dfc07a] mb-6 border-b border-[#C5A059]/10 pb-2">Filter Parameters</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-[9px] tracking-widest uppercase text-gray-400 mb-1">Age Limits</label>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" placeholder="Min" value={filters.ageMin} onChange={(e) => setFilters(p => ({ ...p, ageMin: e.target.value }))} className="w-full bg-[#0f0620] border border-[#C5A059]/10 p-2 text-xs text-white focus:outline-none focus:border-[#C5A059]" />
                <input type="number" placeholder="Max" value={filters.ageMax} onChange={(e) => setFilters(p => ({ ...p, ageMax: e.target.value }))} className="w-full bg-[#0f0620] border border-[#C5A059]/10 p-2 text-xs text-white focus:outline-none focus:border-[#C5A059]" />
              </div>
            </div>
            <div>
              <label className="block text-[9px] tracking-widest uppercase text-gray-400 mb-1">Religion</label>
              <input type="text" placeholder="e.g. Buddhist" value={filters.religion} onChange={(e) => setFilters(p => ({ ...p, religion: e.target.value }))} className="w-full bg-[#0f0620] border border-[#C5A059]/10 p-2 text-xs text-white focus:outline-none focus:border-[#C5A059]" />
            </div>
            <div>
              <label className="block text-[9px] tracking-widest uppercase text-gray-400 mb-1">Caste</label>
              <input type="text" placeholder="e.g. Govi" value={filters.caste} onChange={(e) => setFilters(p => ({ ...p, caste: e.target.value }))} className="w-full bg-[#0f0620] border border-[#C5A059]/10 p-2 text-xs text-white focus:outline-none focus:border-[#C5A059]" />
            </div>
            <div>
              <label className="block text-[9px] tracking-widest uppercase text-gray-400 mb-1">District</label>
              <input type="text" placeholder="e.g. Colombo" value={filters.district} onChange={(e) => setFilters(p => ({ ...p, district: e.target.value }))} className="w-full bg-[#0f0620] border border-[#C5A059]/10 p-2 text-xs text-white focus:outline-none focus:border-[#C5A059]" />
            </div>
            <button onClick={getMatchData} className="w-full py-3 bg-[#C5A059] text-[#0f0620] font-bold text-xs tracking-widest uppercase hover:brightness-110 transition duration-300 rounded-none mt-2">
              Apply Settings
            </button>
          </div>
        </aside>

        {/* Dashboard Feed Grid Column */}
        <section className="lg:col-span-3">
          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin h-8 w-8 border-2 border-[#C5A059] border-t-transparent rounded-full" />
            </div>
          ) : matches.length === 0 ? (
            <div className="text-center py-20 bg-[#1e0f38]/30 border border-[#C5A059]/10">
              <p className="font-cormorant text-2xl text-gray-400 px-6">No profiles saved inside your registry database sandbox yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {matches.map((match) => (
                <div key={match.id} className="bg-[#1e0f38]/30 border border-[#C5A059]/10 p-6 flex flex-col justify-between hover:border-[#C5A059]/40 transition duration-300 rounded-none">
                  <div>
                    <div className="flex justify-between items-start gap-4 mb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-cormorant text-2xl text-[#fdf8f0] font-light">{match.preferred_name || "Premium Member"}</h4>
                          {match.horoscope_available && (
                            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[8px] px-2 py-0.5 tracking-widest uppercase font-semibold">Horoscope Up</span>
                          )}
                        </div>
                        <p className="text-xs text-gray-400 mt-1">{match.age} Yrs Old • {match.occupation || "Professional"}</p>
                        <p className="text-[10px] tracking-wider text-gray-500 mt-0.5">{match.city}, {match.district} District</p>
                      </div>
                      <div className="bg-[#1e0f38] border border-[#C5A059]/30 px-3 py-2 text-center min-w-[75px]">
                        <div className="text-[8px] text-[#dfc07a] tracking-widest uppercase font-semibold">Match</div>
                        {/* Interactive UI display calculation fallback values */}
                        <div className="text-2xl font-bold font-mono text-white mt-1">94%</div>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[#C5A059]/10 pt-4 mt-6">
                    <button onClick={() => setSelectedMatch(match)} className="w-full py-2 bg-[#0f0620] border border-[#C5A059]/30 hover:bg-[#1e0f38] text-[#dfc07a] text-[10px] tracking-widest uppercase font-semibold transition duration-300 rounded-none">
                      View Profile Matrix Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Compatibility Breakdown Modal Overlay */}
          {selectedMatch && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center p-4 z-50">
              <div className="bg-[#0f0620] border border-[#C5A059]/30 max-w-2xl w-full p-8 overflow-y-auto max-h-[90vh] shadow-[0_25px_60px_rgba(0,0,0,0.8)] rounded-none">
                
                <div className="flex justify-between items-start border-b border-[#C5A059]/10 pb-4 mb-6">
                  <div>
                    <h3 className="font-cormorant text-3xl text-[#dfc07a] font-light">{selectedMatch.preferred_name || "Profile Specifications"}</h3>
                    <p className="text-[10px] tracking-widest uppercase text-gray-400 mt-1">Detailed Heritage Mapping Report</p>
                  </div>
                  <button onClick={() => setSelectedMatch(null)} className="text-[#C5A059] hover:text-white transition font-mono text-lg">✕</button>
                </div>

                {/* Categories Breakdown Dashboard */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
                  {[
                    { title: "Core Religion", value: selectedMatch.religion },
                    { title: "Caste Lineage", value: selectedMatch.caste },
                    { title: "Region Province", value: selectedMatch.province },
                    { title: "Family Values", value: selectedMatch.family_background },
                    { title: "Gender Role", value: selectedMatch.gender === "M" ? "Male" : "Female" },
                    { title: "Verification", value: selectedMatch.horoscope_available ? "Astrology Active" : "Standard" },
                  ].map((dim) => (
                    <div key={dim.title} className="bg-[#1e0f38]/40 border border-[#C5A059]/10 p-3 text-center">
                      <div className="text-[9px] tracking-widest uppercase text-gray-400 mb-1">{dim.title}</div>
                      <div className="text-sm font-bold text-[#dfc07a] truncate">{dim.value}</div>
                    </div>
                  ))}
                </div>

                {/* Additional Metadata Fields */}
                <div className="bg-[#1e0f38]/20 border border-[#C5A059]/5 p-4 space-y-2">
                  <h4 className="text-[10px] tracking-widest uppercase text-[#dfc07a] mb-2 font-bold">Contact & Geolocation Footprint</h4>
                  <p className="text-xs text-gray-300"><span className="text-gray-500 font-mono">Email Track Key:</span> {selectedMatch.email}</p>
                  <p className="text-xs text-gray-300"><span className="text-gray-500 font-mono">Living Location Address:</span> {selectedMatch.province} Province, {selectedMatch.district}, {selectedMatch.city}</p>
                </div>

              </div>
            </div>
          )}
        </section>

      </main>
    </div>
  );
}