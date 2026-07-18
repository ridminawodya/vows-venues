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
    <section id="how-it-works" className="relative py-24 px-6 md:px-16 scroll-mt-20 max-w-7xl mx-auto overflow-hidden">
      <div className="pointer-events-none absolute inset-0 z-0 howit-petals" aria-hidden="true">
        <span className="howit-petal p1" />
        <span className="howit-petal p2" />
        <span className="howit-petal p3" />
        <span className="howit-petal p4" />
        <span className="howit-petal p5" />
      </div>

      <div className="relative z-10 mb-12">
        <p className="text-[0.65rem] tracking-[0.2em] uppercase text-[#cc2d71] mb-3">
          The Journey
        </p>
        <h2 className="font-cormorant font-light text-[#2f0f27]"
          style={{ fontSize: "clamp(2rem, 3.5vw, 3rem)", lineHeight: 1.2 }}>
          Four steps to your <em className="italic text-[#cc2d71]">forever</em>
        </h2>
      </div>

      <div className="relative z-10 howit-petal-trail mb-8" aria-hidden="true" />

      <div ref={cardsRef} className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
        {steps.map((step) => (
          <div
            key={step.n}
            data-n={step.n}
            className="reveal step-ghost relative p-8 rounded-2xl border border-[#e63f88]/18 bg-white/78 hover:bg-white/92 hover:border-[#e63f88]/35 hover:-translate-y-1 transition-all duration-300 overflow-hidden group shadow-[0_12px_34px_rgba(230,63,136,0.1)]"
          >
            <div className="mb-6 transform group-hover:scale-105 transition-transform duration-300">{step.icon}</div>
            <h3 className="font-cormorant text-xl font-normal text-[#2f0f27] mb-3 group-hover:text-[#e63f88] transition-colors duration-200">
              {step.title}
            </h3>
            <p className="text-[0.8rem] leading-relaxed text-[#5e1f47]/80 font-light">
              {step.desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
