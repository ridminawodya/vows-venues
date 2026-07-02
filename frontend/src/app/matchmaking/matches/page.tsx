"use client";
import { useEffect, useState } from "react";
import api from "@/lib/api";
import MatchCard from "@/app/matchmaking/MatchCard";

export default function MatchesPage() {
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [recomputing, setRecomputing] = useState(false);
  const [minScore, setMinScore] = useState(0);

  async function load() {
    setLoading(true);
    const res = await api.getMatches(minScore);
    setMatches(res.results ?? res);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [minScore]);

  async function recompute() {
    setRecomputing(true);
    await api.recomputeMatches();
    setTimeout(load, 1500); // give the Celery task a moment; poll properly in production
    setRecomputing(false);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <h1 className="font-serif text-2xl">Match Results</h1>
        <button
          onClick={recompute}
          disabled={recomputing}
          className="text-sm bg-stone-100 hover:bg-stone-200 px-4 py-2 rounded-lg disabled:opacity-50"
        >
          {recomputing ? "Recomputing…" : "Refresh Matches"}
        </button>
      </div>
      <p className="text-stone-500 mb-6">Top compatible matches based on your preferences.</p>

      <div className="flex items-center gap-3 mb-6">
        <span className="text-sm text-stone-500">Minimum score:</span>
        {[0, 60, 80].map((s) => (
          <button
            key={s}
            onClick={() => setMinScore(s)}
            className={`text-sm px-3 py-1 rounded-full ${
              minScore === s ? "bg-brand-700 text-white" : "bg-stone-100 text-stone-600"
            }`}
          >
            {s === 0 ? "All" : `${s}%+`}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-stone-400">Loading matches…</p>
      ) : matches.length === 0 ? (
        <p className="text-stone-400">
          No matches yet. Make sure your constraints aren't too strict, then hit "Refresh Matches".
        </p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {matches.map((m, i) => (
            <MatchCard key={i} match={m} />
          ))}
        </div>
      )}
    </div>
  );
}
