"use client";
import { useEffect, useRef, useState } from "react";
import { Eye, Bookmark, BookmarkCheck } from "lucide-react";
import { api } from "@/lib/api";

function ScoreRing({ score }: { score: number }) {
  const color = score >= 85 ? "#16a34a" : score >= 70 ? "#b8722e" : "#a8a29e";
  const circumference = 2 * Math.PI * 26;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative h-16 w-16">
      <svg width="64" height="64" className="-rotate-90">
        <circle cx="32" cy="32" r="26" fill="none" stroke="#f1f1ef" strokeWidth="6" />
        <circle
          cx="32" cy="32" r="26" fill="none" stroke={color} strokeWidth="6"
          strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold">
        {score}%
      </span>
    </div>
  );
}

export default function MatchCard({ match }: { match: any }) {
  const { candidate, hard_constraints_passed, hard_constraints_total, soft_preference_score, horoscope_status, overall_score } = match;
  const [saved, setSaved] = useState(false);
  const loggedView = useRef(false);

  // Log a 'viewed' action once, the first time this card actually renders on screen.
  // This is the cheapest, highest-volume signal — every match shown becomes a data point.
  useEffect(() => {
    if (!loggedView.current && candidate?.id) {
      loggedView.current = true;
      api.logAction(candidate.id, "viewed").catch(() => {
        // Silently ignore — logging failures shouldn't break the UI for the user.
      });
    }
  }, [candidate?.id]);

  async function handleViewDetails() {
    if (candidate?.id) {
      await api.logAction(candidate.id, "viewed").catch(() => {});
    }
    // TODO: navigate to a real detail view once that page exists.
  }

  async function handleSaveToggle() {
    if (!candidate?.id) return;
    const next = !saved;
    setSaved(next); // optimistic UI update
    try {
      await api.logAction(candidate.id, next ? "saved" : "skipped");
    } catch {
      setSaved(!next); // revert on failure
    }
  }

  const horoscopeColor =
    horoscope_status === "matched" ? "bg-emerald-100 text-emerald-700"
    : horoscope_status === "pending" ? "bg-amber-100 text-amber-700"
    : "bg-stone-100 text-stone-500";

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-full bg-gradient-to-br from-brand-700 to-brand-500 text-white flex items-center justify-center font-medium text-sm">
            {candidate.display_id?.slice(0, 2) || "SK"}
          </div>
          <div>
            <p className="font-medium text-sm">Anonymous Match</p>
            <p className="text-xs text-stone-400">ID: {candidate.display_id}</p>
          </div>
        </div>
        <ScoreRing score={Number(overall_score)} />
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4 text-center">
        <div className="bg-stone-50 rounded-lg py-2">
          <p className="text-xs text-stone-400">Age</p>
          <p className="text-sm font-medium">{candidate.age}</p>
        </div>
        <div className="bg-stone-50 rounded-lg py-2">
          <p className="text-xs text-stone-400">Religion</p>
          <p className="text-sm font-medium">{candidate.religion}</p>
        </div>
        <div className="bg-stone-50 rounded-lg py-2">
          <p className="text-xs text-stone-400">District</p>
          <p className="text-sm font-medium">{candidate.district}</p>
        </div>
      </div>

      <div className="space-y-2 mb-4 text-sm">
        <div className="flex justify-between">
          <span className="text-stone-500">Hard Constraints</span>
          <span className="font-medium text-emerald-600">{hard_constraints_passed}/{hard_constraints_total}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-stone-500">Soft Preferences</span>
          <span className="font-medium text-rose-600">{soft_preference_score}%</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-stone-500">Horoscope</span>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${horoscopeColor}`}>
            {horoscope_status}
          </span>
        </div>
      </div>

      <div className="flex gap-2 mt-auto">
        <button
          onClick={handleViewDetails}
          className="flex-1 bg-gradient-to-r from-brand-700 to-brand-500 text-white text-sm py-2 rounded-lg flex items-center justify-center gap-1.5"
        >
          <Eye size={14} /> View Details
        </button>
        <button
          onClick={handleSaveToggle}
          className={`border rounded-lg px-3 ${saved ? "border-brand-500 bg-brand-50 text-brand-700" : "border-stone-300"}`}
        >
          {saved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
        </button>
      </div>
    </div>
  );
}