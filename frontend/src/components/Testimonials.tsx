"use client";

import { useEffect, useRef } from "react";

const testimonials = [
  {
    initials: "P",
    name: "Priya & Roshan",
    location: "Colombo · Married March 2026",
    text: "From the moment our family joined, we felt the difference. The family portal made my parents feel involved and reassured. We found our match within two months.",
  },
  {
    initials: "S",
    name: "Suresh & Dilani",
    location: "Kandy · Married January 2026",
    text: "The Algorithm compatibility scores were remarkably accurate. The horoscope matching aligned perfectly with what our elders had advised. A truly trustworthy platform.",
  },
  {
    initials: "N",
    name: "Nimal & Sanduni",
    location: "Galle · Married December 2025",
    text: "We booked our photographer, caterer and venue all in one place. Everything was handled so smoothly. Vows & Venues genuinely made our wedding magical.",
  },
];

export default function Testimonials() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cards = ref.current?.querySelectorAll(".reveal");
    if (!cards) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("visible"); }),
      { threshold: 0.12 }
    );
    cards.forEach((c) => observer.observe(c));
    return () => observer.disconnect();
  }, []);

  return (
    <section id="success-stories" className="py-24 px-6 md:px-16 scroll-mt-20" style={{ background: "rgba(26,15,46,0.4)" }}>
      <div className="max-w-7xl mx-auto">
        <p className="text-[0.65rem] tracking-[0.2em] uppercase text-[#D4AF37] mb-3">
          Success Stories
        </p>
        <h2
          className="font-cormorant font-light text-[#F8F6F1]"
          style={{ fontSize: "clamp(2rem, 3.5vw, 3rem)", lineHeight: 1.2 }}
        >
          Families who found their <em className="italic text-[#D4AF37]">blessing</em>
        </h2>

        <div
          ref={ref}
          className="grid grid-cols-1 md:grid-cols-3 mt-12 bg-[#D4AF37]/10 gap-px border border-[#D4AF37]/15"
        >
          {testimonials.map((t) => (
            <div
              key={t.name}
              className="reveal p-10 bg-[#1A0F2E] hover:bg-[rgba(212,175,55,0.02)] transition-colors duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="text-[#D4AF37] text-xs mb-3 tracking-widest tracking-[0.3em]">★★★★★</div>
                <div className="font-cormorant text-5xl leading-none mb-1 text-[#D4AF37]/20">"</div>
                <p className="text-sm italic leading-relaxed text-[#F8F6F1]/70 font-light mb-8">
                  {t.text}
                </p>
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-[#D4AF37]/10">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center font-cormorant text-base font-semibold text-[#F8F6F1] flex-shrink-0 shadow-lg"
                  style={{ background: "linear-gradient(135deg, #6B21A8, #D4AF37)" }}
                >
                  {t.initials}
                </div>
                <div>
                  <div className="text-[0.8rem] font-medium text-[#F8F6F1] tracking-wide">{t.name}</div>
                  <div className="text-[0.68rem] text-[#F8F6F1]/40 font-light mt-0.5">
                    {t.location}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
