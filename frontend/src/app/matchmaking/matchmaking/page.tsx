"use client";
import { useRouter } from "next/navigation";
import { Sparkles, ShieldCheck, SlidersHorizontal, Star } from "lucide-react";

const STAGES = [
  {
    icon: <ShieldCheck size={18} />,
    title: "Hard Constraints",
    desc: "We filter out anyone who fails your true dealbreakers — religion, age range, location, whatever you've marked as 'Must Match.'",
  },
  {
    icon: <SlidersHorizontal size={18} />,
    title: "Weighted Compatibility",
    desc: "Everyone who passes is scored on your soft preferences — personality, education, career, lifestyle — each weighted by how much it matters to you.",
  },
  {
    icon: <Star size={18} />,
    title: "Horoscope (Optional)",
    desc: "If you choose to enable it, traditional astrology compatibility is factored in separately, as a small adjustment — never the main score.",
  },
];

export default function MatchmakingEnginePage() {
  const router = useRouter();

  return (
    <div className="max-w-2xl mx-auto text-center">
      <div className="h-14 w-14 rounded-full bg-gradient-to-br from-brand-700 to-brand-500 flex items-center justify-center text-white mx-auto mb-5">
        <Sparkles size={24} />
      </div>
      <h1 className="font-serif text-3xl mb-2">How Our Matchmaking Engine Works</h1>
      <p className="text-stone-500 mb-10">
        Before we build your profile, here's exactly how we find your matches — no black box.
      </p>

      <div className="space-y-4 text-left mb-10">
        {STAGES.map((s, i) => (
          <div key={s.title} className="flex gap-4 rounded-xl border border-stone-200 bg-white p-5">
            <div className="h-9 w-9 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center flex-shrink-0">
              {s.icon}
            </div>
            <div>
              <p className="text-xs text-stone-400 mb-0.5">Step {i + 1}</p>
              <h3 className="font-medium text-stone-800 mb-1">{s.title}</h3>
              <p className="text-sm text-stone-500">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={() => router.push("/matchmaking/horoscope")}
        className="bg-gradient-to-r from-brand-700 to-brand-500 text-white px-8 py-3 rounded-lg font-medium"
      >
        Continue
      </button>
    </div>
  );
}