"use client";
import Link from "next/link";
import { useState } from "react";

const categories = [
  {
    id: "photography",
    name: "Photography",
    count: 234,
    emoji: "📸",
    color: "from-rose-100 to-rose-50",
    accent: "#e11d48",
    bg: "bg-rose-50",
    border: "border-rose-200",
    desc: "Capture every moment",
  },
  {
    id: "catering",
    name: "Caterings",
    count: 189,
    emoji: "🍽️",
    color: "from-amber-100 to-amber-50",
    accent: "#d97706",
    bg: "bg-amber-50",
    border: "border-amber-200",
    desc: "Delight every guest",
  },
  {
    id: "decoration",
    name: "Decoration",
    count: 156,
    emoji: "🌸",
    color: "from-pink-100 to-pink-50",
    accent: "#db2777",
    bg: "bg-pink-50",
    border: "border-pink-200",
    desc: "Transform your venue",
  },
  {
    id: "music",
    name: "Music",
    count: 98,
    emoji: "🎶",
    color: "from-violet-100 to-violet-50",
    accent: "#7c3aed",
    bg: "bg-violet-50",
    border: "border-violet-200",
    desc: "Set the perfect tone",
  },
  {
    id: "makeup",
    name: "Makeup",
    count: 143,
    emoji: "💄",
    color: "from-fuchsia-100 to-fuchsia-50",
    accent: "#c026d3",
    bg: "bg-fuchsia-50",
    border: "border-fuchsia-200",
    desc: "Look your very best",
  },
  {
    id: "venue",
    name: "Venue",
    count: 87,
    emoji: "🏛️",
    color: "from-orange-100 to-orange-50",
    accent: "#ea580c",
    bg: "bg-orange-50",
    border: "border-orange-200",
    desc: "Your dream location",
  },
  {
    id: "transport",
    name: "Transport",
    count: 64,
    emoji: "🚗",
    color: "from-sky-100 to-sky-50",
    accent: "#0284c7",
    bg: "bg-sky-50",
    border: "border-sky-200",
    desc: "Arrive in style",
  },
  {
    id: "cake",
    name: "Cake",
    count: 112,
    emoji: "🎂",
    color: "from-yellow-100 to-yellow-50",
    accent: "#ca8a04",
    bg: "bg-yellow-50",
    border: "border-yellow-200",
    desc: "The sweetest moment",
  },
  {
    id: "dress",
    name: "Dress",
    count: 178,
    emoji: "👗",
    color: "from-rose-100 to-pink-50",
    accent: "#be185d",
    bg: "bg-pink-50",
    border: "border-pink-200",
    desc: "The perfect gown",
  },
  {
    id: "jewellery",
    name: "Jewellery",
    count: 95,
    emoji: "💍",
    color: "from-champagne-100 to-yellow-50",
    accent: "#b45309",
    bg: "bg-yellow-50",
    border: "border-yellow-200",
    desc: "Shine brilliantly",
  },
  {
    id: "planning",
    name: "Planning",
    count: 73,
    emoji: "📋",
    color: "from-teal-100 to-teal-50",
    accent: "#0f766e",
    bg: "bg-teal-50",
    border: "border-teal-200",
    desc: "Every detail, perfect",
  },
];

const stats = [
  { value: "1,200+", label: "Vendors" },
  { value: "4,800+", label: "Weddings" },
  { value: "11", label: "Categories" },
  { value: "4.9★", label: "Avg Rating" },
];

export default function HomePage() {
  const [hovered, setHovered] = useState(null);
  const [search, setSearch] = useState("");

  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen" style={{ background: "#fdfaf6" }}>
      {/* ── NAV ── */}
      <nav
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4"
        style={{
          background: "rgba(253, 250, 246, 0.92)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid rgba(223, 82, 52, 0.1)",
        }}
      >
        <div className="flex items-center gap-2">
          <span className="text-2xl">🌿</span>
          <span
            className="font-serif font-bold text-xl tracking-tight"
            style={{ color: "#2d1f1a" }}
          >
            Vows{" "}
            <span style={{ color: "#df5234" }}>&amp;</span>{" "}
            Vines
          </span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm font-medium" style={{ color: "#6b4c3b" }}>
          <Link href="/" className="hover:text-rose-600 transition-colors">Home</Link>
          <a href="#categories" className="hover:text-rose-600 transition-colors">Categories</a>
          <a href="#about" className="hover:text-rose-600 transition-colors">About</a>
        </div>
        <Link
          href="/vendor"
          className="px-5 py-2 rounded-full text-sm font-semibold text-white transition-all hover:shadow-lg hover:-translate-y-0.5"
          style={{ background: "linear-gradient(135deg, #df5234, #c43d22)" }}
        >
          Vendor Portal
        </Link>
      </nav>

      {/* ── HERO ── */}
      <section
        className="relative flex flex-col items-center justify-center text-center px-6 pt-36 pb-24 overflow-hidden"
        style={{
          background:
            "radial-gradient(ellipse at 20% 50%, rgba(253, 244, 240, 0.8) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(253, 250, 238, 0.7) 0%, transparent 60%), #fdfaf6",
        }}
      >
        {/* Decorative blobs */}
        <div
          className="absolute top-20 left-10 w-72 h-72 rounded-full opacity-20 pointer-events-none"
          style={{
            background: "radial-gradient(circle, #f3a488 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute bottom-10 right-10 w-96 h-96 rounded-full opacity-15 pointer-events-none"
          style={{
            background: "radial-gradient(circle, #e2b476 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute top-40 right-20 w-48 h-48 rounded-full opacity-10 pointer-events-none"
          style={{
            background: "radial-gradient(circle, #f43f5e 0%, transparent 70%)",
          }}
        />

        {/* Floating petals */}
        {["🌸", "🌹", "🌼", "✨", "🌺"].map((p, i) => (
          <span
            key={i}
            className="absolute text-2xl pointer-events-none select-none"
            style={{
              top: `${15 + i * 14}%`,
              left: i % 2 === 0 ? `${5 + i * 3}%` : `${85 - i * 3}%`,
              opacity: 0.25,
              animation: `float ${3 + i * 0.4}s ease-in-out infinite`,
              animationDelay: `${i * 0.5}s`,
            }}
          >
            {p}
          </span>
        ))}

        <div className="relative z-10 max-w-4xl">
          <p
            className="inline-flex items-center gap-2 text-sm font-medium px-4 py-1.5 rounded-full mb-6"
            style={{
              background: "rgba(223, 82, 52, 0.1)",
              color: "#df5234",
              border: "1px solid rgba(223, 82, 52, 0.2)",
            }}
          >
            <span>🇱🇰</span> Sri Lanka's Premier Wedding Platform
          </p>

          <h1
            className="font-serif text-5xl md:text-7xl font-bold mb-6 leading-tight"
            style={{ color: "#2d1f1a" }}
          >
            Your Perfect Wedding{" "}
            <span
              style={{
                background: "linear-gradient(135deg, #df5234, #e2b476)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              Begins Here
            </span>
          </h1>

          <p
            className="text-lg md:text-xl mb-10 max-w-2xl mx-auto leading-relaxed"
            style={{ color: "#6b4c3b" }}
          >
            Browse{" "}
            <strong style={{ color: "#df5234" }}>1,200+ trusted vendors</strong>{" "}
            across 11 categories. From photographers to planners — find the
            perfect match for your special day.
          </p>

          {/* Search */}
          <div
            className="relative max-w-xl mx-auto mb-12"
            style={{
              background: "white",
              borderRadius: "50px",
              boxShadow: "0 4px 32px rgba(223, 82, 52, 0.12)",
              border: "1px solid rgba(223, 82, 52, 0.15)",
            }}
          >
            <span className="absolute left-5 top-1/2 -translate-y-1/2 text-xl">
              🔍
            </span>
            <input
              type="text"
              placeholder="Search categories…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-6 py-4 text-base rounded-full bg-transparent outline-none"
              style={{ color: "#2d1f1a" }}
            />
          </div>

          {/* Stats bar */}
          <div className="flex flex-wrap items-center justify-center gap-8">
            {stats.map((s, i) => (
              <div key={i} className="text-center">
                <div
                  className="font-serif text-3xl font-bold"
                  style={{ color: "#df5234" }}
                >
                  {s.value}
                </div>
                <div className="text-sm" style={{ color: "#a07060" }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CATEGORIES ── */}
      <section id="categories" className="px-6 md:px-12 pb-24 pt-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2
              className="font-serif text-4xl md:text-5xl font-bold mb-4"
              style={{ color: "#2d1f1a" }}
            >
              Service Categories
            </h2>
            <p className="text-lg" style={{ color: "#6b4c3b" }}>
              Browse all wedding services and find your perfect match
            </p>
            <div
              className="w-16 h-1 mx-auto mt-4 rounded-full"
              style={{ background: "linear-gradient(90deg, #df5234, #e2b476)" }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 md:gap-6">
            {filtered.map((cat, i) => (
              <Link
                key={cat.id}
                href={`/vendor`}
                className={`category-card animate-fade-up stagger-${i + 1} relative flex flex-col items-center text-center p-6 md:p-8 rounded-2xl border cursor-pointer group ${cat.bg} ${cat.border}`}
                onMouseEnter={() => setHovered(cat.id)}
                onMouseLeave={() => setHovered(null)}
                style={{
                  boxShadow:
                    hovered === cat.id
                      ? `0 16px 48px ${cat.accent}28`
                      : "0 2px 12px rgba(0,0,0,0.04)",
                }}
              >
                {/* Glow on hover */}
                <div
                  className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle at 50% 30%, ${cat.accent}10 0%, transparent 70%)`,
                  }}
                />

                {/* Icon */}
                <div
                  className="relative z-10 w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mb-4 transition-transform group-hover:scale-110 duration-300"
                  style={{
                    background: `${cat.accent}15`,
                    border: `1px solid ${cat.accent}25`,
                  }}
                >
                  {cat.emoji}
                </div>

                <h3
                  className="relative z-10 font-serif font-semibold text-lg mb-1 group-hover:transition-colors duration-200"
                  style={{ color: "#2d1f1a" }}
                >
                  {cat.name}
                </h3>
                <p
                  className="relative z-10 text-xs mb-3"
                  style={{ color: "#a07060" }}
                >
                  {cat.desc}
                </p>
                <span
                  className="relative z-10 inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full"
                  style={{
                    background: `${cat.accent}12`,
                    color: cat.accent,
                  }}
                >
                  {cat.count} vendors
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer
        className="py-12 px-8 text-center"
        style={{
          background: "#2d1f1a",
          color: "rgba(253, 244, 240, 0.6)",
        }}
      >
        <div className="flex items-center justify-center gap-2 mb-3">
          <span className="text-2xl">🌿</span>
          <span
            className="font-serif font-bold text-xl"
            style={{ color: "#f3a488" }}
          >
            Vows &amp; Vines
          </span>
        </div>
        <p className="text-sm">© 2026 Vows &amp; Vines. Crafted with ♥ for beautiful weddings.</p>
      </footer>
    </main>
  );
}
