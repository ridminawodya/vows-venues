"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
// Swapping the hardcoded text out for your dedicated Logo component
import Logo from "@/components/layout/Logo"; 

const NAV_LINKS = [
  { label: "How It Works",    id: "how-it-works"       },
  { label: "For Vendors",     id: "for-vendors"        },
  { label: "Success Stories", id: "success-stories"    },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 md:px-16 py-5 transition-all duration-300 ${
        scrolled 
          ? "bg-[#1A0F2E]/90 backdrop-blur-md border-b border-[#D4AF37]/15 shadow-xl"
          : "bg-gradient-to-b from-[#1A0F2E]/95 to-transparent"
      }`}
    >
      {/* Dynamic App Logo wrapper */}
      <Link href="/" className="hover:opacity-90 transition-opacity">
        <Logo />
      </Link>

      {/* Desktop links */}
      <div className="hidden md:flex items-center gap-8">
        {NAV_LINKS.map(({ label, id }) => (
          <a
            key={id}
            href={`/#${id}`}
            className="relative group text-[0.68rem] tracking-[0.2em] uppercase transition-colors duration-200 text-[#F8F6F1]/75 hover:text-[#D4AF37]"
          >
            {label}
            <span className="absolute -bottom-1 left-0 h-px w-0 bg-[#D4AF37] transition-all duration-300 group-hover:w-full" />
          </a>
        ))}
        <Link
          href="registration/login"
          className="px-6 py-2 text-[0.68rem] tracking-[0.2em] uppercase border border-[#D4AF37] text-[#D4AF37] rounded-sm hover:bg-[#D4AF37] hover:text-[#1A0F2E] transition-all duration-300"
        >
          Sign In
        </Link>
      </div>

      {/* Mobile hamburger */}
      <button
        type="button"
        className="md:hidden flex flex-col gap-1.5 p-2 focus:outline-none"
        onClick={() => setMenuOpen((o) => !o)}
        aria-label="Toggle menu"
      >
        <span className={`block w-6 h-px bg-[#D4AF37] transition-transform duration-300 ${menuOpen ? "rotate-45 translate-y-2" : ""}`} />
        <span className={`block w-6 h-px bg-[#D4AF37] transition-opacity duration-300 ${menuOpen ? "opacity-0" : ""}`} />
        <span className={`block w-6 h-px bg-[#D4AF37] transition-transform duration-300 ${menuOpen ? "-rotate-45 -translate-y-2" : ""}`} />
      </button>

      {/* Mobile menu overlay */}
      {menuOpen && (
        <div className="absolute top-full left-0 right-0 bg-[#1A0F2E]/98 border-t border-[#D4AF37]/20 flex flex-col items-center gap-6 py-8 shadow-2xl animate-fade-in-down backdrop-blur-lg">
          {NAV_LINKS.map(({ label, id }) => (
            <a
              key={id}
              href={`/#${id}`}
              onClick={() => setMenuOpen(false)}
              className="text-xs tracking-[0.2em] uppercase text-[#D4AF37] hover:text-[#F8F6F1] transition-colors duration-200 hover:animate-pulse-gold"
            >
              {label}
            </a>
          ))}
          <Link
            href="/registration/login"
            onClick={() => setMenuOpen(false)}
            className="px-8 py-2.5 border border-[#D4AF37] text-[#D4AF37] text-xs tracking-[0.2em] uppercase rounded-sm"
          >
            Sign In
          </Link>
        </div>
      )}
    </nav>
  );
}
