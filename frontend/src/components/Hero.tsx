"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

const slides = [
  {
    title: "About Vows & Venues",
    text: "Sri Lanka's all-in-one platform for matchmaking, family approvals, and elegant wedding planning.",
  },
  {
    title: "Verified & Private",
    text: "KYC-backed profiles, controlled visibility, and trust-first interactions at every step.",
  },
  {
    title: "From Match to Wedding Day",
    text: "Discover compatible matches and book premium vendors in one smooth journey.",
  },
];

export default function Hero() {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="relative min-h-screen flex items-center justify-center pt-28 pb-16 px-6 md:px-16 overflow-hidden bg-gradient-to-br from-[#fff2fa] via-[#ffe4f1] to-[#ffcfe6]">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-[#ff8eb2]/38 blur-3xl vv-float" />
        <div className="absolute right-[-4rem] top-20 h-64 w-64 rounded-full bg-[#e63f88]/28 blur-3xl vv-float-delayed" />
        <div className="absolute left-1/2 bottom-8 h-80 w-80 -translate-x-1/2 rounded-full bg-[#cc2d71]/18 blur-3xl vv-float" />
      </div>

      <div className="relative z-10 grid w-full max-w-7xl grid-cols-1 items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="flex flex-col gap-6 text-center lg:text-left">
          <span className="inline-flex items-center justify-center rounded-full bg-[#ff8eb2]/22 px-4 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.3em] text-[#b81e62] lg:justify-start border border-[#e63f88]/20">
            Sri Lanka wedding matchmaking platform
          </span>

          <h1 className="text-4xl font-black leading-tight text-[#4a1238] sm:text-5xl xl:text-6xl">
            Where sacred vows meet
            <br className="hidden sm:block" />
            elegant venues.
          </h1>

          <p className="mx-auto max-w-xl text-base leading-relaxed text-[#4a1238]/86 md:text-lg lg:mx-0">
            Match with confidence, plan with trusted vendors, and begin your wedding journey on one refined platform built for Sri Lankan families.
          </p>

          <div className="flex flex-wrap justify-center gap-4 pt-1 lg:justify-start">
            <Link href="/registration/register" className="vv-home-btn-primary px-8 py-4 text-xs">
              Create Free Account
            </Link>
            <Link href="/#how-it-works" className="vv-home-btn-secondary px-8 py-4 text-xs">
              See How It Works
            </Link>
          </div>

          <div className="relative mt-3 mx-auto w-full max-w-xl rounded-2xl border border-[#e63f88]/28 bg-white/86 p-5 shadow-[0_14px_36px_rgba(230,63,136,0.16)] backdrop-blur-sm lg:mx-0">
            <div className="flex items-center gap-2 mb-3">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-2.5 rounded-full transition-all ${activeSlide === idx ? "w-8 bg-[#e63f88]" : "w-2.5 bg-[#e9a6c8]"}`}
                />
              ))}
            </div>
            <h3 className="text-lg font-semibold text-[#4a1238]">{slides[activeSlide].title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#5a2545]">{slides[activeSlide].text}</p>
          </div>
        </div>

        <div className="flex items-center justify-center">
          <Image
            src="/images/couple-hero.jpg"
            alt="Wedding couple"
            width={900}
            height={1100}
            priority
            className="h-auto w-auto max-h-[700px] max-w-full rounded-[30px] border border-[#f3bfd7]/70 shadow-[0_24px_60px_rgba(230,63,136,0.22)]"
          />
        </div>
      </div>
    </section>
  );
}
