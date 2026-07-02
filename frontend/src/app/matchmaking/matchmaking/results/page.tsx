"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, ArrowLeft } from "lucide-react";
import { api } from "@/lib/api";

export default function CompatibleMatchesTeaser() {
  const router = useRouter();
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    api.getTeaserCount().then((res) => setCount(res.compatible_count));
  }, []);

  return (
    <div className="max-w-xl mx-auto text-center">
      <button
        onClick={() => router.push("/matchmaking/horoscope")}
        className="flex items-center gap-1 text-sm text-stone-400 hover:text-stone-600 mb-10"
      >
        <ArrowLeft size={14} /> Back
      </button>

      <div className="h-16 w-16 rounded-full bg-gradient-to-br from-brand-700 to-brand-500 flex items-center justify-center text-white mx-auto mb-6">
        <Heart size={28} />
      </div>

      {count === null ? (
        <p className="text-stone-400">Calculating…</p>
      ) : (
        <>
          <p className="text-5xl font-serif font-medium text-brand-700 mb-2">{count}</p>
          <h1 className="font-serif text-2xl mb-3">Compatible Matches Found</h1>
          <p className="text-stone-500 mb-10">
            Based on your basic details, this many members could be a good fit. Complete your profile next so we can
            rank them by real compatibility — religion, education, lifestyle, and more.
          </p>
        </>
      )}

      <button
        onClick={() => router.push("/profile")}
        className="bg-gradient-to-r from-brand-700 to-brand-500 text-white px-8 py-3 rounded-lg font-medium"
      >
        Create Your Profile
      </button>
    </div>
  );
}