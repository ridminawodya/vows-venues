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
    <section className="py-24 px-6 md:px-16 relative overflow-hidden" style={{ background: "rgba(128,0,32,0.03)" }}>
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-[0.65rem] tracking-[0.3em] uppercase text-[#D4AF37] mb-3">Uncompromising Standard</p>
          <h2 className="font-cormorant font-light text-[#F8F6F1] text-3xl md:text-4xl">Built with safety and luxury in mind</h2>
        </div>

        <div ref={ref} className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {items.map((item, index) => (
            <div
              key={index}
              className="reveal p-8 border border-[#D4AF37]/10 rounded-sm hover:border-[#D4AF37]/40 bg-gradient-to-b from-[#6B21A8]/10 to-transparent hover:scale-[1.01] transition-all duration-300 group"
            >
              <div className="w-8 h-px bg-[#D4AF37] mb-6 group-hover:w-16 transition-all duration-500" />
              <h3 className="font-cormorant text-xl text-[#F8F6F1] mb-3 font-normal tracking-wide">{item.title}</h3>
              <p className="text-xs md:text-sm leading-relaxed text-[#F8F6F1]/50 font-light">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
