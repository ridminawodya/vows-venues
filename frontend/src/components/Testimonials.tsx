"use client";

import { useEffect, useRef, useState } from "react";
import apiInstance from "@/lib/api";

interface Testimonial {
  id: number;
  rating: number;
  review_text: string;
  names: string;
  location: string;
  married: string;
}

export default function Testimonials() {
  const ref = useRef<HTMLDivElement>(null);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await apiInstance.get("/wedding-services/testimonials/public/");
        if (!cancelled) setTestimonials(res.data);
      } catch (err) {
        console.error("Failed to load testimonials", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const cards = ref.current?.querySelectorAll(".reveal");
    if (!cards) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("visible"); }),
      { threshold: 0.12 }
    );
    cards.forEach((c) => observer.observe(c));
    return () => observer.disconnect();
  }, [testimonials]);

  // Nothing approved yet — quietly skip the whole section rather than
  // show an empty or placeholder grid where hardcoded quotes used to be.
  if (!loading && testimonials.length === 0) return null;

  return (
    <section
      id="success-stories"
      className="py-24 px-6 md:px-16 scroll-mt-20"
      style={{ background: "linear-gradient(180deg, #FEFDFB 0%, #F4F1EA 100%)" }}
    >
      <div className="max-w-7xl mx-auto">
        <p className="text-[0.65rem] tracking-[0.2em] uppercase text-[#651D32] mb-3">
          Success Stories
        </p>
        <h2
          className="font-cormorant font-light text-[#2E2B2B]"
          style={{ fontSize: "clamp(2rem, 3.5vw, 3rem)", lineHeight: 1.2 }}
        >
          Families who found their <em className="italic text-[#651D32]">blessing</em>
        </h2>

        <div
          ref={ref}
          className="grid grid-cols-1 md:grid-cols-3 mt-12 gap-6"
        >
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-56 rounded-2xl border border-[#C6A15B]/20 bg-white/60 animate-pulse" />
            ))
          ) : (
            testimonials.map((t) => (
              <div
                key={t.id}
                className="reveal p-8 rounded-2xl border border-[#C6A15B]/30 bg-white/88 backdrop-blur-sm hover:bg-white/96 transition-colors duration-300 flex flex-col justify-between shadow-[0_14px_40px_rgba(101,29,50,0.1)]"
              >
                <div>
                  <div className="text-[#651D32] text-xs mb-3 tracking-widest tracking-[0.3em]">
                    {"★".repeat(t.rating)}{"☆".repeat(5 - t.rating)}
                  </div>
                  <div className="font-cormorant text-5xl leading-none mb-1 text-[#C6A15B]/25">"</div>
                  <p className="text-sm italic leading-relaxed text-[#5C554D] font-light mb-8">
                    {t.review_text}
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-4 border-t border-[#C6A15B]/25">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center font-cormorant text-base font-semibold text-white flex-shrink-0 shadow-lg"
                    style={{ background: "linear-gradient(135deg, #7A2740, #651D32)" }}
                  >
                    {t.names.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-[0.8rem] font-medium text-[#2E2B2B] tracking-wide">{t.names}</div>
                    <div className="text-[0.68rem] text-[#5C554D] font-light mt-0.5">
                      {[t.location, t.married && `Married ${t.married}`].filter(Boolean).join(" · ")}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
