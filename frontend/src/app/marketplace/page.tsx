"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "./Navbar2";
import Hero from "./Hero2";
import api from "@/lib/api";
import { categories as fallbackCategories } from "./categories";

export default function Home() {
  const [categories, setCategories] = useState(fallbackCategories);

  useEffect(() => {
    api
      .get("/vendors/categories/")
      .then((res) => {
        const active = Array.isArray(res.data)
          ? res.data.filter((c: { is_active?: boolean }) => c.is_active)
          : [];
        if (active.length > 0) {
          setCategories(active);
        }
      })
      .catch(() => {
        // Keep the static fallback list if the API call fails.
      });
  }, []);

  return (
    <div className="vv-page">
      <Navbar />

      <Hero />

      {/* Services Section */}

      <section id="services" className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center">
            <p className="vv-eyebrow">Our Services</p>

            <h2 className="text-5xl font-bold mt-3" style={{ color: "var(--text-primary)" }}>
              Wedding Service Categories
            </h2>

            <p className="mt-4 vv-text-muted max-w-2xl mx-auto">
              Discover trusted wedding vendors to make your special day
              unforgettable.
            </p>
          </div>

          {/* Categories Card */}

          <div className="mt-16 flex justify-center">
            <div className="vv-card w-full max-w-3xl p-10 hover:shadow-3xl transition-all duration-300">
              {/* Header */}

              <div className="text-center">
                <div
                  className="w-24 h-24 mx-auto rounded-full flex items-center justify-center text-5xl"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--gold) 0%, var(--gold-light) 100%)",
                  }}
                >
                  💒
                </div>

                <h3 className="text-3xl font-bold mt-6" style={{ color: "var(--text-primary)" }}>
                  Wedding Service Categories
                </h3>

                <p className="vv-text-muted mt-3">
                  Explore all available wedding services in one place.
                </p>
              </div>

              {/* Categories */}

              <div className="grid grid-cols-2 md:grid-cols-3 gap-5 mt-10">
                {categories.map((category) => (
                  <div
                    key={category.id}
                    className="flex items-center gap-3 rounded-2xl px-5 py-4 transition"
                    style={{ background: "var(--bg-input)" }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "var(--bg-card-hover)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "var(--bg-input)")
                    }
                  >
                    <span className="text-3xl">{category.icon}</span>

                    <span className="font-semibold" style={{ color: "var(--text-primary)" }}>
                      {category.name}
                    </span>
                  </div>
                ))}
              </div>

              {/* Button */}

              <div className="flex justify-center mt-10">
                <Link href="/marketplace/vendor-dashboard" className="vv-btn-gold">
                  Explore All Services →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}

      <footer
        className="py-8 text-center border-t"
        style={{ background: "var(--bg-primary-2)", borderColor: "var(--border-gold)" }}
      >
        <h3 className="text-2xl font-bold" style={{ color: "var(--text-primary)" }}>
          Vows<span style={{ color: "var(--gold)" }}>&amp;</span>Venues
        </h3>

        <p className="mt-2 vv-text-muted">Making Dream Weddings Come True ✨</p>

        <p className="mt-4 text-sm" style={{ color: "var(--text-muted)" }}>
          © 2025 Vows&amp;Venues. All Rights Reserved
        </p>
      </footer>
    </div>
  );
}
