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
          ? "bg-[#FFF8F5]/95 backdrop-blur-md border-b border-[#F4A7A3]/30 shadow-md"
          : "bg-gradient-to-b from-[#FFF8F5]/95 to-[#FFF8F5]/40"
      }`}
    >
      {/* Dynamic App Logo wrapper */}
      <Link href="/" className="hover:opacity-90 transition-opacity">
        <Logo size="sm" />
      </Link>

      {/* Desktop links */}
      <div className="hidden md:flex items-center gap-8">
        {NAV_LINKS.map(({ label, id }) => (
          <a
            key={id}
            href={`/#${id}`}
            className="relative group text-[0.68rem] tracking-[0.2em] uppercase transition-colors duration-200 text-[#2E2E2E]/70 hover:text-[#E67E7A]"
          >
            {label}
            <span className="absolute -bottom-1 left-0 h-px w-0 bg-[#E67E7A] transition-all duration-300 group-hover:w-full" />
          </a>
        ))}
        <Link
          href="/registration/login"
          className="vv-home-btn-secondary px-6 py-2 text-xs"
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
        <span className={`block w-6 h-px bg-[#D96C6C] transition-transform duration-300 ${menuOpen ? "rotate-45 translate-y-2" : ""}`} />
        <span className={`block w-6 h-px bg-[#D96C6C] transition-opacity duration-300 ${menuOpen ? "opacity-0" : ""}`} />
        <span className={`block w-6 h-px bg-[#D96C6C] transition-transform duration-300 ${menuOpen ? "-rotate-45 -translate-y-2" : ""}`} />
      </button>

      {/* Mobile menu overlay */}
      {menuOpen && (
        <div className="absolute top-full left-0 right-0 bg-[#FFF8F5]/98 border-t border-[#F4A7A3]/40 flex flex-col items-center gap-6 py-8 shadow-2xl animate-fade-in-down backdrop-blur-lg">
          {NAV_LINKS.map(({ label, id }) => (
            <a
              key={id}
              href={`/#${id}`}
              onClick={() => setMenuOpen(false)}
              className="text-xs tracking-[0.2em] uppercase text-[#D96C6C] hover:text-[#E67E7A] transition-colors duration-200"
            >
              {label}
            </a>
          ))}
          <Link
            href="/registration/login"
            onClick={() => setMenuOpen(false)}
            className="vv-home-btn-secondary px-8 py-2.5 text-xs"
          >
            Sign In
          </Link>
        </div>
      )}
    </nav>
  );
}
