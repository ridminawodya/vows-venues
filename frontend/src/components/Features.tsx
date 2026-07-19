"use client";

import { useEffect, useRef } from "react";

const items = [
  {
    title: "100% Verified Profiles",
    desc: "Strict National Identity / KYC verification barriers guard our ecosystem against misrepresentation.",
  },
  {
    title: "Total Privacy Control",
    desc: "Your continuous absolute protection. Photographs, birth charts, and contacts hidden until you grant access.",
  },
  {
    title: "Vetted Premium Vendors",
    desc: "Exclusive match recommendations boasting only curated, top-tier service providers across Sri Lanka.",
  },
];

export default function Features() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cards = ref.current?.querySelectorAll(".reveal");
    if (!cards) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("visible"); }),
      { threshold: 0.15 }
    );
    cards.forEach((c) => observer.observe(c));
    return () => observer.disconnect();
  }, []);

  return (
    <section
      className="py-24 px-6 md:px-16 relative overflow-hidden"
      style={{ background: "linear-gradient(180deg, #fff6fc 0%, #ffe7f3 100%)" }}
    >
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-[0.65rem] tracking-[0.3em] uppercase text-[#cc2d71] mb-3">Uncompromising Standard</p>
          <h2 className="font-cormorant font-light text-[#3e0f30] text-3xl md:text-4xl">Built with safety and luxury in mind</h2>
        </div>

        <div ref={ref} className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {items.map((item, index) => (
            <div
              key={index}
              className="reveal p-8 border border-[#e63f88]/22 rounded-2xl hover:border-[#e63f88]/42 bg-gradient-to-b from-[#ffd6e8]/80 to-[#ffffff]/90 hover:scale-[1.01] transition-all duration-300 group shadow-[0_12px_36px_rgba(230,63,136,0.12)]"
            >
              <div className="w-8 h-px bg-[#e63f88] mb-6 group-hover:w-16 transition-all duration-500" />
              <h3 className="font-cormorant text-xl text-[#3e0f30] mb-3 font-normal tracking-wide">{item.title}</h3>
              <p className="text-sm leading-relaxed text-[#5a2545]/88 font-light">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
