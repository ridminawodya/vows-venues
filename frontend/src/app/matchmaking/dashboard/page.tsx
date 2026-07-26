"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import NoticeModal, { NoticeState } from "../NoticeModal";

interface Match {
  id: number;
  // TEMP-DEV-NAME-REVEAL: preferred_name is a temporary local-only field —
  // see matching backend note in matchmaking/views.py. Anonymous
  // matchmaking normally excludes name, exact age, exact height, email,
  // phone, NIC, address, or photo from this endpoint. Only coarse
  // categorical details plus a compatibility score are meant to be exposed.
  preferred_name?: string;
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
const inputCls =
  "w-full p-2.5 text-xs outline-none rounded-lg bg-white/90 border border-[#651D32]/25 text-[#2E2B2B] focus:border-[#651D32]";

const RELIGION_OPTIONS = ["Buddhist", "Hindu", "Christian", "Muslim", "Other"];
const CASTE_OPTIONS = ["Govi", "Karava", "Durava", "Salagama", "Rada", "Other"];
const DISTRICT_OPTIONS = ["Colombo", "Gampaha", "Kandy", "Galle", "Kalutara", "Kurunegala", "Jaffna", "Matara"];

const selectCls =
  "w-full p-2.5 text-xs outline-none rounded-lg bg-white/90 border border-[#651D32]/25 text-[#2E2B2B] focus:border-[#651D32] appearance-none";

const SKIP_REASONS: { value: string; label: string }[] = [
  { value: "religion", label: "Religion" },
  { value: "caste", label: "Caste" },
  { value: "location", label: "Location" },
  { value: "age", label: "Age" },
  { value: "height", label: "Height" },
  { value: "family_background", label: "Family Background" },
  { value: "occupation", label: "Occupation" },
  { value: "other", label: "Other" },
];

export default function MatchmakingDashboard() {
  const router = useRouter();
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [viewerEmail, setViewerEmail] = useState<string>("");
  const [acceptedIds, setAcceptedIds] = useState<Set<number>>(new Set());
  const [acceptingId, setAcceptingId] = useState<number | null>(null);
  const [skipping, setSkipping] = useState(false);
  const [pendingSkip, setPendingSkip] = useState<Match | null>(null);
  const [skipReason, setSkipReason] = useState<string>("");
  const [skipOtherDetail, setSkipOtherDetail] = useState<string>("");
  const [notice, setNotice] = useState<NoticeState | null>(null);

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
    // This trial pool (matchmaking.PersonalInfo) is a completely separate
    // candidate pool and compatibility algorithm from the real
    // post-registration one (profiles.Profile, shown in Couple Room) — an
    // already-registered account landing here would see a DIFFERENT
    // anonymous "match" with a different score, which looks like a sync
    // bug but is really just two disconnected systems. Once registered,
    // send them to their real dashboard instead of letting this page load.
    if (typeof window !== "undefined" && localStorage.getItem("access_token")) {
      router.push("/proposal_consent/marriage_seeker");
      return;
    }
    const stored = typeof window !== "undefined" ? localStorage.getItem(TRIAL_EMAIL_KEY) : null;
    if (stored) setViewerEmail(stored);
    getMatchData(stored || "anonymous");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAccept = async (candidateId: number) => {
    if (!viewerEmail) {
      setNotice({
        variant: "error",
        title: "Trial profile required",
        message: "Please complete the trial form first so we know who you are.",
        onConfirm: () => router.push("/matchmaking/register"),
      });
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
        setNotice({
          variant: "confirm",
          title: "Interest recorded!",
          message: "Create your account now to activate this match and start chatting once it's mutual. Continue to registration?",
          confirmLabel: "Continue to registration",
          onConfirm: () => router.push("/matchmaking/complete-registration"),
        });
      } else {
        const err = await res.json().catch(() => ({}));
        setNotice({ variant: "error", title: "Couldn't record interest", message: err.error || res.statusText });
      }
    } catch (err) {
      console.error("Failed to accept candidate", err);
      setNotice({ variant: "error", title: "Network error", message: "Please try again." });
    } finally {
      setAcceptingId(null);
    }
  };

  const handleSkip = async (candidateId: number) => {
    if (!viewerEmail) {
      setNotice({
        variant: "error",
        title: "Trial profile required",
        message: "Please complete the trial form first so we know who you are.",
        onConfirm: () => router.push("/matchmaking/register"),
      });
      return;
    }
    setSkipping(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/api/matchmaking/skip/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          viewer_email: viewerEmail,
          candidate_id: candidateId,
          reason: skipReason,
          reason_detail: skipReason === "other" ? skipOtherDetail.trim() : "",
        }),
      });
      if (res.ok) {
        setSelectedMatch(null);
        await getMatchData(); // refetch — the skipped candidate (and, if a reason was given, similar future ones) is now excluded server-side
      } else {
        const err = await res.json().catch(() => ({}));
        setNotice({ variant: "error", title: "Couldn't skip this profile", message: err.error || res.statusText });
      }
    } catch (err) {
      console.error("Failed to skip candidate", err);
      setNotice({ variant: "error", title: "Network error", message: "Please try again." });
    } finally {
      setSkipping(false);
      setPendingSkip(null);
      setSkipReason("");
      setSkipOtherDetail("");
    }
  };

  return (
    <div className="min-h-screen text-[#2E2B2B]" style={{ background: "var(--mm-bg-main)" }}>
      {/* Header */}
      <header
        className="backdrop-blur-md px-6 py-6 sticky top-0 z-40 border-b"
        style={{ background: "var(--mm-panel)", borderColor: "var(--mm-border)" }}
      >
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="font-cormorant text-3xl font-light text-[#4E1626]">Elite Heritage Matchmaker</h1>
            <p className="text-[10px] tracking-widest uppercase text-[#5C554D] mt-1">Free Trial — Anonymous Browsing</p>
          </div>
          <div
            className="rounded-full px-4 py-2 flex items-center gap-3 border"
            style={{ background: "var(--mm-panel-soft)", borderColor: "var(--mm-border)" }}
          >
            <span className={`h-2 w-2 rounded-full animate-pulse ${viewerEmail ? "bg-emerald-500" : "bg-amber-500"}`}></span>
            <span className="text-[10px] tracking-widest uppercase font-semibold text-[#4E1626]">
              {viewerEmail ? `Browsing as: ${viewerEmail}` : "No trial profile found — fill the form first"}
            </span>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-10 grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside
          className="lg:col-span-1 border rounded-2xl p-6 backdrop-blur-md h-fit shadow-[0_10px_30px_rgba(230,63,136,0.08)]"
          style={{ background: "var(--mm-panel)", borderColor: "var(--mm-border)" }}
        >
          <h3 className="font-cormorant text-xl text-[#4E1626] mb-6 border-b pb-2" style={{ borderColor: "var(--mm-border)" }}>
            Filter Parameters
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-[9px] tracking-widest uppercase text-[#5C554D] mb-1">Age Limits</label>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" placeholder="Min" value={filters.ageMin} onChange={(e) => setFilters((p) => ({ ...p, ageMin: e.target.value }))} className={inputCls} />
                <input type="number" placeholder="Max" value={filters.ageMax} onChange={(e) => setFilters((p) => ({ ...p, ageMax: e.target.value }))} className={inputCls} />
              </div>
            </div>
            <div>
              <label className="block text-[9px] tracking-widest uppercase text-[#5C554D] mb-1">Religion</label>
              <select value={filters.religion} onChange={(e) => setFilters((p) => ({ ...p, religion: e.target.value }))} className={selectCls}>
                <option value="">Any</option>
                {RELIGION_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[9px] tracking-widest uppercase text-[#5C554D] mb-1">Caste</label>
              <select value={filters.caste} onChange={(e) => setFilters((p) => ({ ...p, caste: e.target.value }))} className={selectCls}>
                <option value="">Any</option>
                {CASTE_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[9px] tracking-widest uppercase text-[#5C554D] mb-1">District</label>
              <select value={filters.district} onChange={(e) => setFilters((p) => ({ ...p, district: e.target.value }))} className={selectCls}>
                <option value="">Any</option>
                {DISTRICT_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <button
              onClick={() => getMatchData()}
              className="w-full py-3 bg-gradient-to-r from-[#8A4258] to-[#651D32] hover:brightness-110 text-white font-bold text-xs tracking-widest uppercase transition duration-300 rounded-lg mt-2"
            >
              Apply Settings
            </button>
          </div>
        </aside>

        <section className="lg:col-span-3">
          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="w-8 h-8 animate-spin text-[#651D32]" />
            </div>
          ) : matches.length === 0 ? (
            <div className="text-center py-20 rounded-2xl border" style={{ background: "var(--mm-panel)", borderColor: "var(--mm-border)" }}>
              <p className="font-cormorant text-2xl text-[#5C554D] px-6">No more compatible profiles right now — check back soon.</p>
            </div>
          ) : (
            // Only the single most-compatible candidate comes back from the
            // API now (opposite gender, highest compatibility, excluding
            // anyone already skipped or already expressed interest in).
            (() => {
              const match = matches[0];
              const accepted = acceptedIds.has(match.id);
              return (
                <div
                  className="max-w-md mx-auto border rounded-2xl p-6 flex flex-col justify-between transition duration-300 shadow-[0_10px_30px_rgba(230,63,136,0.1)]"
                  style={{ background: "var(--mm-panel)", borderColor: "var(--mm-border)" }}
                >
                  <div>
                    <div className="flex justify-between items-start gap-4 mb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-cormorant text-2xl text-[#2E2B2B] font-light">{match.preferred_name || "Anonymous Member"}</h4>
                          {match.horoscope_available && (
                            <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/25 text-[8px] px-2 py-0.5 tracking-widest uppercase font-semibold rounded-full">Horoscope Up</span>
                          )}
                        </div>
                        <p className="text-xs text-[#5C554D] mt-1">{match.age_range} Yrs • {match.occupation || "Professional"}</p>
                        <p className="text-[10px] tracking-wider text-[#5C554D]/70 mt-0.5">{match.district} District</p>
                      </div>
                      <div className="flex-shrink-0 rounded-xl px-3 py-1.5 text-center border" style={{ background: "var(--mm-panel-soft)", borderColor: "var(--mm-border)" }}>
                        <div className="text-lg font-bold text-[#4E1626] leading-none">{match.compatibility}%</div>
                        <div className="text-[7px] tracking-widest uppercase text-[#5C554D] mt-0.5">Match</div>
                      </div>
                    </div>
                  </div>

                  <div className="border-t pt-4 mt-6 space-y-2" style={{ borderColor: "var(--mm-border)" }}>
                    <button
                      onClick={() => setSelectedMatch(match)}
                      className="w-full py-2 border text-[#4E1626] text-[10px] tracking-widest uppercase font-semibold transition duration-300 rounded-lg hover:bg-[rgba(198,161,91,0.12)]"
                      style={{ borderColor: "var(--mm-border)" }}
                    >
                      View Profile Matrix Details
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setPendingSkip(match)}
                        disabled={skipping}
                        className="w-full py-2 bg-transparent border text-[#5C554D] hover:border-[#651D32]/50 hover:text-[#4E1626] text-[10px] tracking-widest uppercase font-semibold transition duration-300 rounded-lg disabled:opacity-50"
                        style={{ borderColor: "var(--mm-border)" }}
                      >
                        {skipping ? "…" : "Not Interested"}
                      </button>
                      <button
                        onClick={() => handleAccept(match.id)}
                        disabled={accepted || acceptingId === match.id}
                        className="w-full py-2 bg-gradient-to-r from-[#8A4258] to-[#651D32] hover:brightness-110 text-white text-[10px] tracking-widest uppercase font-bold transition duration-300 rounded-lg disabled:opacity-50"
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
            <div className="fixed inset-0 bg-[#2E2B2B]/60 backdrop-blur-sm flex justify-center items-center p-4 z-50">
              <div
                className="max-w-2xl w-full p-8 overflow-y-auto max-h-[90vh] shadow-[0_25px_60px_rgba(230,63,136,0.25)] rounded-2xl border"
                style={{ background: "var(--mm-panel)", borderColor: "var(--mm-border)" }}
              >
                <div className="flex justify-between items-start border-b pb-4 mb-6" style={{ borderColor: "var(--mm-border)" }}>
                  <div>
                    <h3 className="font-cormorant text-3xl text-[#4E1626] font-light">{selectedMatch.preferred_name || "Anonymous Member"}</h3>
                    <p className="text-[10px] tracking-widest uppercase text-[#5C554D] mt-1">Name and contact stay hidden until you're both confirmed</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl px-3 py-1.5 text-center border" style={{ background: "var(--mm-panel-soft)", borderColor: "var(--mm-border)" }}>
                      <div className="text-lg font-bold text-[#4E1626] leading-none">{selectedMatch.compatibility}%</div>
                      <div className="text-[7px] tracking-widest uppercase text-[#5C554D] mt-0.5">Match</div>
                    </div>
                    <button onClick={() => setSelectedMatch(null)} className="text-[#4E1626] hover:text-[#651D32] transition font-mono text-lg">✕</button>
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
                    <div key={dim.title} className="rounded-xl p-3 text-center border" style={{ background: "var(--mm-panel-soft)", borderColor: "var(--mm-border)" }}>
                      <div className="text-[9px] tracking-widest uppercase text-[#5C554D] mb-1">{dim.title}</div>
                      <div className="text-sm font-bold text-[#4E1626] truncate">{dim.value}</div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setPendingSkip(selectedMatch)}
                    disabled={skipping}
                    className="w-full py-3 bg-transparent border text-[#5C554D] hover:border-[#651D32]/50 hover:text-[#4E1626] text-xs tracking-widest uppercase font-semibold rounded-lg disabled:opacity-50"
                    style={{ borderColor: "var(--mm-border)" }}
                  >
                    {skipping ? "…" : "Not Interested"}
                  </button>
                  <button
                    onClick={() => handleAccept(selectedMatch.id)}
                    disabled={acceptedIds.has(selectedMatch.id) || acceptingId === selectedMatch.id}
                    className="w-full py-3 bg-gradient-to-r from-[#8A4258] to-[#651D32] hover:brightness-110 text-white text-xs tracking-widest uppercase font-bold rounded-lg disabled:opacity-50"
                  >
                    {acceptedIds.has(selectedMatch.id) ? "Recorded ✓" : "I'm Interested"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {pendingSkip && (
            <div className="fixed inset-0 bg-[#2E2B2B]/60 backdrop-blur-sm flex justify-center items-center p-4 z-[60]">
              <div
                className="max-w-sm w-full p-6 rounded-2xl border shadow-[0_25px_60px_rgba(230,63,136,0.25)]"
                style={{ background: "var(--mm-panel)", borderColor: "var(--mm-border)" }}
              >
                <h3 className="font-cormorant text-2xl text-[#4E1626] font-light mb-2">Mark as Not Interested?</h3>
                <p className="text-xs text-[#5C554D] mb-4">
                  This profile won't be shown to you again. This can't be undone.
                </p>

                <p className="text-[9px] tracking-widest uppercase text-[#5C554D] mb-2">
                  What put you off? <span className="normal-case tracking-normal">(helps us stop suggesting similar profiles)</span>
                </p>
                <div className="flex flex-wrap gap-1.5 mb-6">
                  {SKIP_REASONS.map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => setSkipReason(skipReason === r.value ? "" : r.value)}
                      className="px-2.5 py-1 rounded-full text-[10px] font-semibold border transition"
                      style={
                        skipReason === r.value
                          ? { background: "#651D32", borderColor: "#651D32", color: "#fff" }
                          : { background: "transparent", borderColor: "var(--mm-border)", color: "#5C554D" }
                      }
                    >
                      {r.label}
                    </button>
                  ))}
                </div>

                {skipReason === "other" && (
                  <input
                    type="text"
                    autoFocus
                    value={skipOtherDetail}
                    onChange={(e) => setSkipOtherDetail(e.target.value)}
                    placeholder="Tell us more…"
                    maxLength={200}
                    className={`${inputCls} mb-4`}
                  />
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => { setPendingSkip(null); setSkipReason(""); setSkipOtherDetail(""); }}
                    disabled={skipping}
                    className="w-full py-2.5 border text-[#5C554D] hover:text-[#4E1626] text-[10px] tracking-widest uppercase font-semibold rounded-lg disabled:opacity-50"
                    style={{ borderColor: "var(--mm-border)" }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleSkip(pendingSkip.id)}
                    disabled={skipping}
                    className="w-full py-2.5 bg-gradient-to-r from-[#8A4258] to-[#651D32] hover:brightness-110 text-white text-[10px] tracking-widest uppercase font-bold rounded-lg disabled:opacity-50"
                  >
                    {skipping ? "…" : "Yes, Not Interested"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
      <NoticeModal notice={notice} onClose={() => setNotice(null)} />
    </div>
  );
}
