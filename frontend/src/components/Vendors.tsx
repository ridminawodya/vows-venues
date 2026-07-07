"use client";

import { useEffect, useRef } from "react";

const benefits = [
  {
    icon: (
      <svg className="w-8 h-8 text-[#D4AF37]" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.2">
        <circle cx="20" cy="20" r="14" />
        <path d="M20 10 V20 L26 26" />
      </svg>
    ),
    title: "Instant Booking Requests",
    desc: "Receive real-time booking requests from verified couples directly to your vendor dashboard — no middlemen, no delays.",
  },
  {
    icon: (
      <svg className="w-8 h-8 text-[#D4AF37]" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.2">
        <rect x="4" y="8" width="32" height="24" rx="2" />
        <circle cx="14" cy="18" r="4" />
        <path d="M4 28 L12 20 L20 26 L28 18 L36 26" />
      </svg>
    ),
    title: "Showcase Your Portfolio",
    desc: "Upload photos and videos of your best work. Let your portfolio speak for itself and attract the right couples.",
  },
  {
    icon: (
      <svg className="w-8 h-8 text-[#D4AF37]" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M20 4 L24 14 L36 14 L26 21 L30 32 L20 25 L10 32 L14 21 L4 14 L16 14 Z" />
      </svg>
    ),
    title: "Premium Visibility",
    desc: "Get featured across 11 wedding categories and appear in Algorithm-matched match recommendations to thousands of active users.",
  },
  {
    icon: (
      <svg className="w-8 h-8 text-[#D4AF37]" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.2">
        <rect x="6" y="6" width="28" height="28" rx="3" />
        <path d="M14 6 V10 M26 6 V10 M6 16 H34" />
        <path d="M13 24 L17 28 L27 20" />
      </svg>
    ),
    title: "Manage Availability Easily",
    desc: "Block and unblock dates on your built-in calendar. Couples only see your real-time availability — no double bookings.",
  },
  {
    icon: (
      <svg className="w-8 h-8 text-[#D4AF37]" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M6 34 L6 16 L20 6 L34 16 L34 34 Z" />
        <rect x="14" y="22" width="12" height="12" />
        <path d="M20 14 L20 22" />
      </svg>
    ),
    title: "Secure Payments",
    desc: "Receive payments through our integrated PayHere gateway. Every transaction is tracked, confirmed and receipt-ready.",
  },
  {
    icon: (
      <svg className="w-8 h-8 text-[#D4AF37]" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M8 34 C8 26 14 20 20 20 C26 20 32 26 32 34" />
        <circle cx="20" cy="12" r="6" />
        <path d="M28 8 L32 8 L32 12 M32 8 L26 14" strokeWidth="1.2" />
      </svg>
    ),
    title: "Grow Your Client Base",
    desc: "Connect with thousands of Sri Lankan families actively planning weddings. Your business gets seen by the right audience.",
  },
];

const stats = [
  { num: "500+",   label: "Active Vendors" },
  { num: "3,200+", label: "Bookings Made" },
  { num: "11",     label: "Categories" },
  { num: "4.8★",  label: "Avg. Vendor Rating" },
];

export default function Vendors() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const els = ref.current?.querySelectorAll(".reveal");
    if (!els) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("visible"); }),
      { threshold: 0.1 }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="for-vendors"
      className="py-24 px-6 md:px-16 scroll-mt-20 relative"
      style={{
        background: "linear-gradient(180deg, #2D1847 0%, #3E0E5F 60%, #1A0F2E 100%)",
        borderTop: "1px solid rgba(212,175,55,0.12)",
        borderBottom: "1px solid rgba(212,175,55,0.12)",
      }}
    >
      <div ref={ref} className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-16">
          <div>
            <p className="text-[0.65rem] tracking-[0.2em] uppercase text-[#D4AF37] mb-3">
              For Vendors
            </p>
            <h2
              className="font-cormorant font-light text-[#F8F6F1]"
              style={{ fontSize: "clamp(2rem, 3.5vw, 3rem)", lineHeight: 1.2 }}
            >
              Grow your wedding<br />
              business with <em className="italic text-[#D4AF37]">Vows&amp;Venues</em>
            </h2>
          </div>
          <p className="text-sm font-light leading-relaxed max-w-sm text-[#F8F6F1]/60">
            Join Sri Lanka's most trusted wedding platform and connect with thousands of couples actively planning their big day.
          </p>
        </div>

        {/* Stats bar */}
        <div
          className="reveal grid grid-cols-2 md:grid-cols-4 mb-16 divide-x divide-[#D4AF37]/15 backdrop-blur-sm"
          style={{ border: "1px solid rgba(212,175,55,0.15)", background: "rgba(107,33,168,0.15)" }}
        >
          {stats.map((s) => (
            <div key={s.label} className="py-8 text-center hover:bg-[#D4AF37]/5 transition-colors duration-300">
              <div className="font-cormorant text-3xl md:text-4xl font-semibold text-[#D4AF37] mb-1">
                {s.num}
              </div>
              <div className="text-[0.65rem] tracking-widest uppercase text-[#F8F6F1]/40">
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* Benefits grid */}
        <div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-[#D4AF37]/10 overflow-hidden"
          style={{ border: "1px solid rgba(212,175,55,0.15)" }}
        >
          {benefits.map((b) => (
            <div
              key={b.title}
              className="reveal flex gap-5 p-8 bg-[#1A0F2E] hover:bg-[rgba(212,175,55,0.03)] transition-all duration-300 group"
            >
              <div className="flex-shrink-0 mt-1 transform group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                {b.icon}
              </div>
              <div>
                <h4 className="font-cormorant text-lg text-[#F8F6F1] mb-2 tracking-wide group-hover:text-[#D4AF37] transition-colors duration-200">
                  {b.title}
                </h4>
                <p className="text-[0.8rem] leading-relaxed text-[#F8F6F1]/50 font-light">
                  {b.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Join CTA */}
        <div
          className="reveal mt-16 flex flex-col md:flex-row items-center justify-between gap-6 p-10 relative overflow-hidden group"
          style={{
            background: "linear-gradient(135deg, rgba(128,0,32,0.45), rgba(90,0,22,0.55))",
            border: "1px solid rgba(212,175,55,0.25)",
          }}
        >
          <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-[#D4AF37]/5 rounded-full blur-3xl pointer-events-none group-hover:bg-[#D4AF37]/10 transition-all duration-500" />
          <div className="text-center md:text-left z-10">
            <h3 className="font-cormorant text-2xl text-[#F8F6F1] mb-2 font-normal">
              Ready to list your business?
            </h3>
            <p className="text-[0.8rem] text-[#F8F6F1]/50 max-w-md">
              Setup takes less than 10 minutes. Start receiving automated, verified wedding bookings today.
            </p>
          </div>
          <a
            href="/marketplace/vendor/[id]/register"
            className="z-10 px-10 py-3.5 bg-[#D4AF37] text-[#0F051A] text-xs font-semibold tracking-widest uppercase rounded-sm hover:bg-[#dfc07a] hover:scale-[1.03] transition-all duration-300 shadow-[0_4px_25px_rgba(212,175,55,0.25)] whitespace-nowrap"
          >
            Join as a Vendor
          </a>
        </div>
          <div
          className="reveal mt-16 flex flex-col md:flex-row items-center justify-between gap-6 p-10 relative overflow-hidden group"
          style={{
            background: "linear-gradient(135deg, rgba(128,0,32,0.45), rgba(90,0,22,0.55))",
            border: "1px solid rgba(212,175,55,0.25)",
          }}
        >
          <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-[#D4AF37]/5 rounded-full blur-3xl pointer-events-none group-hover:bg-[#D4AF37]/10 transition-all duration-500" />
          <div className="text-center md:text-left z-10">
            <h3 className="font-cormorant text-2xl text-[#F8F6F1] mb-2 font-normal">
              Ready to find your dream partner?
            </h3>
            <p className="text-[0.8rem] text-[#F8F6F1]/50 max-w-md">
              Setup takes less than 10 minutes. Start receiving automated, verified anonymous matchmaking today.
            </p>
          </div>
          <a
            href="/proposal_consent/marriage_seeker/register"
            className="z-10 px-10 py-3.5 bg-[#D4AF37] text-[#0F051A] text-xs font-semibold tracking-widest uppercase rounded-sm hover:bg-[#dfc07a] hover:scale-[1.03] transition-all duration-300 shadow-[0_4px_25px_rgba(212,175,55,0.25)] whitespace-nowrap"
          >
            Join as a Marriage Seeker
          </a>
        </div>

      </div>
    </section>
  );
}
