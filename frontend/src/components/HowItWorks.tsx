"use client";

import { useEffect, useRef } from "react";

const steps = [
  {
    n: "01",
    title: "Create Your Profile",
    desc: "Register securely with KYC verification. Your identity stays private until mutual consent is given.",
    icon: (
      <svg className="w-10 h-10 text-[#e63f88]" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.2">
        <circle cx="22" cy="16" r="8" />
        <path d="M8 38c0-7.7 6.3-14 14-14s14 6.3 14 14" />
        <path d="M30 10l2 2 4-4" />
      </svg>
    ),
  },
  {
    n: "02",
    title: "Matchmaking",
    desc: "Our engine weighs compatibility, horoscopes, family values, and lifestyle to surface your most aligned matches.",
    icon: (
      <svg className="w-10 h-10 text-[#e63f88]" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M22 6 L26 16 L38 16 L28 23 L32 34 L22 27 L12 34 L16 23 L6 16 L18 16 Z" />
      </svg>
    ),
  },
  {
    n: "03",
    title: "Family Approval",
    desc: "Parents and guardians review proposals through a dedicated Family Portal before any contact is revealed.",
    icon: (
      <svg className="w-10 h-10 text-[#e63f88]" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M8 34 C8 26 14 20 22 20 C30 20 36 26 36 34" />
        <circle cx="22" cy="12" r="6" />
        <path d="M16 28 L22 34 L28 28" />
      </svg>
    ),
  },
  {
    n: "04",
    title: "Plan Your Wedding",
    desc: "Book photographers, venues, caterers and more — all in one elegant platform. Your dream wedding, arranged.",
    icon: (
      <svg className="w-10 h-10 text-[#e63f88]" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M22 8 C14 8 8 14 8 22 C8 30 14 36 22 36 C30 36 36 30 36 22" />
        <path d="M28 6 L36 6 L36 14" />
        <path d="M36 6 L22 20" />
        <path d="M16 22 L20 26 L30 16" />
      </svg>
    ),
  },
];

export default function HowItWorks() {
  const cardsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cards = cardsRef.current?.querySelectorAll(".reveal");
    if (!cards) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("visible"); }),
      { threshold: 0.12 }
    );
    cards.forEach((c) => observer.observe(c));
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="how-it-works"
      className="relative scroll-mt-20 overflow-hidden border-y border-[#eeb9d1]/45"
      style={{
        background: [
          "radial-gradient(circle at 18% 22%, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0) 28%)",
          "radial-gradient(circle at 84% 18%, rgba(246,120,170,0.2) 0%, rgba(246,120,170,0) 22%)",
          "radial-gradient(circle at 72% 78%, rgba(214,79,138,0.14) 0%, rgba(214,79,138,0) 18%)",
          "linear-gradient(135deg, #fff4fb 0%, #ffe6f1 30%, #ffd6e8 58%, #fff0f7 100%)",
        ].join(", "),
      }}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/30 to-transparent" aria-hidden="true" />
      <div className="pointer-events-none absolute left-[-6rem] top-20 h-56 w-56 rounded-full bg-[#f49ac1]/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute right-[-5rem] bottom-10 h-64 w-64 rounded-full bg-[#f2b0cc]/25 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 z-0 howit-petals" aria-hidden="true">
        <span className="howit-petal p1" />
        <span className="howit-petal p2" />
        <span className="howit-petal p3" />
        <span className="howit-petal p4" />
        <span className="howit-petal p5" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-6 py-24 md:px-12 lg:px-16">
        <div className="mb-12 max-w-3xl">
          <p className="text-[0.7rem] tracking-[0.28em] uppercase text-[#cc2d71] mb-3">
            The Journey
          </p>
          <h2 className="font-cormorant font-light text-[#3e0f30]"
            style={{ fontSize: "clamp(2.2rem, 4vw, 4rem)", lineHeight: 1.1 }}>
            Four steps to your <em className="italic text-[#cc2d71]">forever</em>
          </h2>
          <p className="mt-5 max-w-2xl text-[1rem] leading-8 text-[#6a2d4e]">
            A seamless path from private introductions to celebration planning, wrapped into one richer, more elegant experience.
          </p>
        </div>

        <div className="relative z-10 howit-petal-trail mb-10 max-w-xl" aria-hidden="true" />

        <div ref={cardsRef} className="relative z-10 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {steps.map((step) => (
            <div
              key={step.n}
              data-n={step.n}
              className="reveal step-ghost group relative overflow-hidden rounded-[30px] border border-white/65 bg-[linear-gradient(180deg,rgba(255,255,255,0.92),rgba(255,247,251,0.82))] p-8 shadow-[0_24px_60px_rgba(214,79,138,0.16)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-2 hover:border-[#e63f88]/28 hover:shadow-[0_28px_70px_rgba(214,79,138,0.22)]"
            >
              <div className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-[#f3a7c7] to-transparent opacity-80" />
              <div className="mb-5 flex items-center justify-between gap-4">
                <div className="transform transition-transform duration-300 group-hover:scale-105">{step.icon}</div>
                <span className="font-cormorant text-3xl leading-none text-[#f0a0c2] transition-colors duration-300 group-hover:text-[#e63f88]">
                  {step.n}
                </span>
              </div>
              <h3 className="font-cormorant text-[1.9rem] font-normal leading-tight text-[#3e0f30] mb-3 transition-colors duration-200 group-hover:text-[#c92a6d]">
                {step.title}
              </h3>
              <p className="text-[0.98rem] leading-8 text-[#5a2545]/90 font-light">
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-4 text-sm text-[#7c3c5d]">
          <span className="inline-flex items-center rounded-full border border-[#edbad2] bg-white/55 px-4 py-2 shadow-[0_10px_30px_rgba(214,79,138,0.08)]">
            Private by default
          </span>
          <span className="inline-flex items-center rounded-full border border-[#edbad2] bg-white/55 px-4 py-2 shadow-[0_10px_30px_rgba(214,79,138,0.08)]">
            Family-guided matching
          </span>
          <span className="inline-flex items-center rounded-full border border-[#edbad2] bg-white/55 px-4 py-2 shadow-[0_10px_30px_rgba(214,79,138,0.08)]">
            Wedding planning built in
          </span>
        </div>
      </div>
    </section>
  );
}
