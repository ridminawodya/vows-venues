"use client";

import { useEffect, useRef } from "react";

const steps = [
  {
    n: "01",
    title: "Create Your Profile",
    desc: "Register securely with KYC verification. Your identity stays private until mutual consent is given.",
    icon: (
      <svg className="w-10 h-10 text-[#651D32]" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.2">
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
      <svg className="w-10 h-10 text-[#651D32]" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M22 6 L26 16 L38 16 L28 23 L32 34 L22 27 L12 34 L16 23 L6 16 L18 16 Z" />
      </svg>
    ),
  },
  {
    n: "03",
    title: "Family Approval",
    desc: "Parents and guardians review proposals through a dedicated Family Portal before any contact is revealed.",
    icon: (
      <svg className="w-10 h-10 text-[#651D32]" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.2">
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
      <svg className="w-10 h-10 text-[#651D32]" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.2">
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
      className="relative scroll-mt-20 overflow-hidden border-y border-[#C6A15B]/30"
      style={{
        background: [
          "radial-gradient(circle at 18% 22%, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0) 28%)",
          "radial-gradient(circle at 84% 18%, rgba(198,161,91,0.16) 0%, rgba(198,161,91,0) 22%)",
          "radial-gradient(circle at 72% 78%, rgba(101,29,50,0.08) 0%, rgba(101,29,50,0) 18%)",
          "linear-gradient(135deg, #FEFDFB 0%, #FCFBF7 30%, #F4F1EA 58%, #FCFBF7 100%)",
        ].join(", "),
      }}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/30 to-transparent" aria-hidden="true" />
      <div className="pointer-events-none absolute left-[-6rem] top-20 h-56 w-56 rounded-full bg-[#C6A15B]/18 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute right-[-5rem] bottom-10 h-64 w-64 rounded-full bg-[#651D32]/10 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 z-0 howit-petals" aria-hidden="true">
        <span className="howit-petal p1" />
        <span className="howit-petal p2" />
        <span className="howit-petal p3" />
        <span className="howit-petal p4" />
        <span className="howit-petal p5" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-6 py-24 md:px-12 lg:px-16">
        <div className="mb-12 max-w-3xl">
          <p className="text-[0.7rem] tracking-[0.28em] uppercase text-[#651D32] mb-3">
            The Journey
          </p>
          <h2 className="font-cormorant font-light text-[#2E2B2B]"
            style={{ fontSize: "clamp(2.2rem, 4vw, 4rem)", lineHeight: 1.1 }}>
            Four steps to your <em className="italic text-[#651D32]">forever</em>
          </h2>
          <p className="mt-5 max-w-2xl text-[1rem] leading-8 text-[#5C554D]">
            A seamless path from private introductions to celebration planning, wrapped into one richer, more elegant experience.
          </p>
        </div>

        <div className="relative z-10 howit-petal-trail mb-10 max-w-xl" aria-hidden="true" />

        <div ref={cardsRef} className="relative z-10 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {steps.map((step) => (
            <div
              key={step.n}
              data-n={step.n}
              className="reveal step-ghost group relative overflow-hidden rounded-[30px] border border-[#C6A15B]/30 bg-[linear-gradient(180deg,rgba(255,255,255,0.92),rgba(252,251,247,0.85))] p-8 shadow-[0_24px_60px_rgba(101,29,50,0.14)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-2 hover:border-[#651D32]/35 hover:shadow-[0_28px_70px_rgba(101,29,50,0.2)]"
            >
              <div className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-[#D8BE84] to-transparent opacity-80" />
              <div className="mb-5 flex items-center justify-between gap-4">
                <div className="transform transition-transform duration-300 group-hover:scale-105">{step.icon}</div>
                <span className="font-cormorant text-3xl leading-none text-[#D8BE84] transition-colors duration-300 group-hover:text-[#651D32]">
                  {step.n}
                </span>
              </div>
              <h3 className="font-cormorant text-[1.9rem] font-normal leading-tight text-[#2E2B2B] mb-3 transition-colors duration-200 group-hover:text-[#4E1626]">
                {step.title}
              </h3>
              <p className="text-[0.98rem] leading-8 text-[#5C554D] font-light">
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-4 text-sm text-[#5C554D]">
          <span className="inline-flex items-center rounded-full border border-[#C6A15B]/35 bg-white/80 px-4 py-2 shadow-[0_10px_30px_rgba(101,29,50,0.08)]">
            Private by default
          </span>
          <span className="inline-flex items-center rounded-full border border-[#C6A15B]/35 bg-white/80 px-4 py-2 shadow-[0_10px_30px_rgba(101,29,50,0.08)]">
            Family-guided matching
          </span>
          <span className="inline-flex items-center rounded-full border border-[#C6A15B]/35 bg-white/80 px-4 py-2 shadow-[0_10px_30px_rgba(101,29,50,0.08)]">
            Wedding planning built in
          </span>
        </div>
      </div>
    </section>
  );
}
