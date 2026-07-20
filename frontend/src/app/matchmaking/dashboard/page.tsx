"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Match {
  id: number;
  // Anonymous matchmaking — no name, exact age, exact height, email,
  // phone, NIC, address, or photo ever comes back from this endpoint.
  // Only coarse categorical details plus a compatibility score.
  age_range: string;
  height_range: string;
  gender: string;
  province: string;
  district: string;
  occupation: string;
  religion: string;
  caste: string;
  horoscope_available: boolean;
  family_background: string;
  compatibility: number;
}

const TRIAL_EMAIL_KEY = "vv_trial_email";

export default function MatchmakingDashboard() {
  const router = useRouter();
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [viewerEmail, setViewerEmail] = useState<string>("");
  const [acceptedIds, setAcceptedIds] = useState<Set<number>>(new Set());
  const [acceptingId, setAcceptingId] = useState<number | null>(null);

  const [filters, setFilters] = useState({
    ageMin: "",
    ageMax: "",
    religion: "",
    caste: "",
    district: "",
  });

  // Accepts an optional override so the very first call (on mount) can use
  // the value just read from localStorage directly, instead of relying on
  // React state that may not have re-rendered yet (stale closure fix).
  const getMatchData = async (emailOverride?: string) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        userId: emailOverride || viewerEmail || "anonymous",
        ...filters,
      });
      const res = await fetch(`http://127.0.0.1:8000/api/matchmaking/matches/?${params.toString()}`);
      const data = await res.json();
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

  // Real viewer identity — set by the trial wizard (MultiStepProfileForm /
  // ProgressiveRegistrationWizard) into localStorage on successful submit.
  // Resolves the email FIRST, then fetches using that value directly
  // (rather than through state) so the first request never goes out as
  // "anonymous" while state is still catching up.
  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem(TRIAL_EMAIL_KEY) : null;
    if (stored) setViewerEmail(stored);
    getMatchData(stored || "anonymous");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAccept = async (candidateId: number) => {
    if (!viewerEmail) {
      alert("Please complete the trial form first so we know who you are.");
      router.push("/matchmaking/register");
      return;
    }
    setAcceptingId(candidateId);
    try {
      const res = await fetch("http://127.0.0.1:8000/api/matchmaking/accept/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ viewer_email: viewerEmail, candidate_id: candidateId }),
      });
      if (res.ok) {
        setAcceptedIds((prev) => new Set(prev).add(candidateId));
        const goToRegister = window.confirm(
          "Interest recorded! Create your account now to activate this match and start chatting once it's mutual. Continue to registration?"
        );
        if (goToRegister) {
          router.push("/matchmaking/complete-registration");
        }
      } else {
        const err = await res.json().catch(() => ({}));
        alert(`Could not record interest: ${err.error || res.statusText}`);
      }
    } catch (err) {
      console.error("Failed to accept candidate", err);
      alert("Network error — please try again.");
    } finally {
      setAcceptingId(null);
    }
  };

  const [skipping, setSkipping] = useState(false);

  const handleSkip = async (candidateId: number) => {
    if (!viewerEmail) {
      alert("Please complete the trial form first so we know who you are.");
      router.push("/matchmaking/register");
      return;
    }
    setSkipping(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/api/matchmaking/skip/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ viewer_email: viewerEmail, candidate_id: candidateId }),
      });
      if (res.ok) {
        setSelectedMatch(null);
        await getMatchData(); // refetch — the skipped candidate is now excluded server-side
      } else {
        const err = await res.json().catch(() => ({}));
        alert(`Could not skip this profile: ${err.error || res.statusText}`);
      }
    } catch (err) {
      console.error("Failed to skip candidate", err);
      alert("Network error — please try again.");
    } finally {
      setSkipping(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f0620] text-[#fdf8f0]">
      {/* Header */}
      <header className="border-b border-[#C5A059]/10 bg-[#1e0f38]/60 backdrop-blur-md px-6 py-6 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="font-cormorant text-3xl font-light text-[#dfc07a]">Elite Heritage Matchmaker</h1>
            <p className="text-[10px] tracking-widest uppercase text-gray-400 mt-1">Free Trial — Anonymous Browsing</p>
          </div>
          <div className="bg-[#1e0f38] border border-[#C5A059]/20 px-4 py-2 flex items-center gap-3">
            <span className={`h-2 w-2 rounded-full animate-pulse ${viewerEmail ? "bg-emerald-500" : "bg-amber-500"}`}></span>
            <span className="text-[10px] tracking-widest uppercase font-semibold text-[#dfc07a]">
              {viewerEmail ? `Browsing as: ${viewerEmail}` : "No trial profile found — fill the form first"}
            </span>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-10 grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1 bg-[#1e0f38]/50 border border-[#C5A059]/10 p-6 rounded-none backdrop-blur-md h-fit">
          <h3 className="font-cormorant text-xl text-[#dfc07a] mb-6 border-b border-[#C5A059]/10 pb-2">Filter Parameters</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-[9px] tracking-widest uppercase text-gray-400 mb-1">Age Limits</label>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" placeholder="Min" value={filters.ageMin} onChange={(e) => setFilters((p) => ({ ...p, ageMin: e.target.value }))} className="w-full bg-[#0f0620] border border-[#C5A059]/10 p-2 text-xs text-white focus:outline-none focus:border-[#C5A059]" />
                <input type="number" placeholder="Max" value={filters.ageMax} onChange={(e) => setFilters((p) => ({ ...p, ageMax: e.target.value }))} className="w-full bg-[#0f0620] border border-[#C5A059]/10 p-2 text-xs text-white focus:outline-none focus:border-[#C5A059]" />
              </div>
            </div>
            <div>
              <label className="block text-[9px] tracking-widest uppercase text-gray-400 mb-1">Religion</label>
              <input type="text" placeholder="e.g. Buddhist" value={filters.religion} onChange={(e) => setFilters((p) => ({ ...p, religion: e.target.value }))} className="w-full bg-[#0f0620] border border-[#C5A059]/10 p-2 text-xs text-white focus:outline-none focus:border-[#C5A059]" />
            </div>
            <div>
              <label className="block text-[9px] tracking-widest uppercase text-gray-400 mb-1">Caste</label>
              <input type="text" placeholder="e.g. Govi" value={filters.caste} onChange={(e) => setFilters((p) => ({ ...p, caste: e.target.value }))} className="w-full bg-[#0f0620] border border-[#C5A059]/10 p-2 text-xs text-white focus:outline-none focus:border-[#C5A059]" />
            </div>
            <div>
              <label className="block text-[9px] tracking-widest uppercase text-gray-400 mb-1">District</label>
              <input type="text" placeholder="e.g. Colombo" value={filters.district} onChange={(e) => setFilters((p) => ({ ...p, district: e.target.value }))} className="w-full bg-[#0f0620] border border-[#C5A059]/10 p-2 text-xs text-white focus:outline-none focus:border-[#C5A059]" />
            </div>
            <button onClick={() => getMatchData()} className="w-full py-3 bg-[#C5A059] text-[#0f0620] font-bold text-xs tracking-widest uppercase hover:brightness-110 transition duration-300 rounded-none mt-2">
              Apply Settings
            </button>
          </div>
        </aside>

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
            // Only the single most-compatible candidate comes back from the
            // API now (opposite gender, highest compatibility, excluding
            // anyone already skipped or already expressed interest in).
            (() => {
              const match = matches[0];
              const accepted = acceptedIds.has(match.id);
              return (
                <div className="max-w-md mx-auto bg-[#1e0f38]/30 border border-[#C5A059]/10 p-6 flex flex-col justify-between hover:border-[#C5A059]/40 transition duration-300 rounded-none">
                  <div>
                    <div className="flex justify-between items-start gap-4 mb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-cormorant text-2xl text-[#fdf8f0] font-light">Anonymous Member</h4>
                          {match.horoscope_available && (
                            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[8px] px-2 py-0.5 tracking-widest uppercase font-semibold">Horoscope Up</span>
                          )}
                        </div>
                        <p className="text-xs text-gray-400 mt-1">{match.age_range} Yrs • {match.occupation || "Professional"}</p>
                        <p className="text-[10px] tracking-wider text-gray-500 mt-0.5">{match.district} District</p>
                      </div>
                      <div className="flex-shrink-0 bg-[#C5A059]/10 border border-[#C5A059]/30 px-3 py-1.5 text-center">
                        <div className="text-lg font-bold text-[#dfc07a] leading-none">{match.compatibility}%</div>
                        <div className="text-[7px] tracking-widest uppercase text-gray-400 mt-0.5">Match</div>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[#C5A059]/10 pt-4 mt-6 space-y-2">
                    <button onClick={() => setSelectedMatch(match)} className="w-full py-2 bg-[#0f0620] border border-[#C5A059]/30 hover:bg-[#1e0f38] text-[#dfc07a] text-[10px] tracking-widest uppercase font-semibold transition duration-300 rounded-none">
                      View Profile Matrix Details
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleSkip(match.id)}
                        disabled={skipping}
                        className="w-full py-2 bg-transparent border border-[#C5A059]/20 hover:border-[#C5A059]/50 text-gray-400 hover:text-[#dfc07a] text-[10px] tracking-widest uppercase font-semibold transition duration-300 rounded-none disabled:opacity-50"
                      >
                        {skipping ? "…" : "Not Interested"}
                      </button>
                      <button
                        onClick={() => handleAccept(match.id)}
                        disabled={accepted || acceptingId === match.id}
                        className="w-full py-2 bg-[#C5A059] text-[#0f0620] text-[10px] tracking-widest uppercase font-bold transition duration-300 rounded-none disabled:opacity-50"
                      >
                        {accepted ? "Recorded ✓" : acceptingId === match.id ? "…" : "I'm Interested"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()
          )}

          {selectedMatch && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center p-4 z-50">
              <div className="bg-[#0f0620] border border-[#C5A059]/30 max-w-2xl w-full p-8 overflow-y-auto max-h-[90vh] shadow-[0_25px_60px_rgba(0,0,0,0.8)] rounded-none">
                <div className="flex justify-between items-start border-b border-[#C5A059]/10 pb-4 mb-6">
                  <div>
                    <h3 className="font-cormorant text-3xl text-[#dfc07a] font-light">Anonymous Member</h3>
                    <p className="text-[10px] tracking-widest uppercase text-gray-400 mt-1">Name and contact stay hidden until you're both confirmed</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="bg-[#C5A059]/10 border border-[#C5A059]/30 px-3 py-1.5 text-center">
                      <div className="text-lg font-bold text-[#dfc07a] leading-none">{selectedMatch.compatibility}%</div>
                      <div className="text-[7px] tracking-widest uppercase text-gray-400 mt-0.5">Match</div>
                    </div>
                    <button onClick={() => setSelectedMatch(null)} className="text-[#C5A059] hover:text-white transition font-mono text-lg">✕</button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
                  {[
                    { title: "Age Range", value: selectedMatch.age_range },
                    { title: "Height Range", value: selectedMatch.height_range },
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

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleSkip(selectedMatch.id)}
                    disabled={skipping}
                    className="w-full py-3 bg-transparent border border-[#C5A059]/20 hover:border-[#C5A059]/50 text-gray-400 hover:text-[#dfc07a] text-xs tracking-widest uppercase font-semibold rounded-none disabled:opacity-50"
                  >
                    {skipping ? "…" : "Not Interested"}
                  </button>
                  <button
                    onClick={() => handleAccept(selectedMatch.id)}
                    disabled={acceptedIds.has(selectedMatch.id) || acceptingId === selectedMatch.id}
                    className="w-full py-3 bg-[#C5A059] text-[#0f0620] text-xs tracking-widest uppercase font-bold rounded-none disabled:opacity-50"
                  >
                    {acceptedIds.has(selectedMatch.id) ? "Recorded ✓" : "I'm Interested"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}