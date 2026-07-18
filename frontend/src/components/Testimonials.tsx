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
    <section
      id="success-stories"
      className="py-24 px-6 md:px-16 scroll-mt-20"
      style={{ background: "linear-gradient(180deg, #fff0f7 0%, #fde8f1 100%)" }}
    >
      <div className="max-w-7xl mx-auto">
        <p className="text-[0.65rem] tracking-[0.2em] uppercase text-[#cc2d71] mb-3">
          Success Stories
        </p>
        <h2
          className="font-cormorant font-light text-[#2f0f27]"
          style={{ fontSize: "clamp(2rem, 3.5vw, 3rem)", lineHeight: 1.2 }}
        >
          Families who found their <em className="italic text-[#e63f88]">blessing</em>
        </h2>

        <div
          ref={ref}
          className="grid grid-cols-1 md:grid-cols-3 mt-12 gap-6"
        >
          {testimonials.map((t) => (
            <div
              key={t.name}
              className="reveal p-8 rounded-2xl border border-[#e63f88]/15 bg-white/80 backdrop-blur-sm hover:bg-white/95 transition-colors duration-300 flex flex-col justify-between shadow-[0_14px_40px_rgba(230,63,136,0.08)]"
            >
              <div>
                <div className="text-[#e63f88] text-xs mb-3 tracking-widest tracking-[0.3em]">★★★★★</div>
                <div className="font-cormorant text-5xl leading-none mb-1 text-[#e63f88]/20">"</div>
                <p className="text-sm italic leading-relaxed text-[#5e1f47]/80 font-light mb-8">
                  {t.text}
                </p>
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-[#e63f88]/15">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center font-cormorant text-base font-semibold text-white flex-shrink-0 shadow-lg"
                  style={{ background: "linear-gradient(135deg, #ff8eb2, #e63f88)" }}
                >
                  {t.initials}
                </div>
                <div>
                  <div className="text-[0.8rem] font-medium text-[#2f0f27] tracking-wide">{t.name}</div>
                  <div className="text-[0.68rem] text-[#5e1f47]/65 font-light mt-0.5">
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
