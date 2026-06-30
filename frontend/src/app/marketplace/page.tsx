"use client";

import Link from "next/link";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import { categories } from "./categories";

export default function Home() {
  return (
    <div
      className="
      min-h-screen
      bg-gradient-to-br
      from-[#FFF9F5]
      via-[#FDF7EE]
      to-[#F8ECE8]
      "
    >
      <Navbar />

      <Hero />

      {/* Services Section */}

      <section
        id="services"
        className="
        py-24
        "
      >
        <div className="max-w-7xl mx-auto px-6">

          <div className="text-center">

            <p
              className="
              uppercase
              tracking-[4px]
              text-[#C5A059]
              font-semibold
              "
            >
              Our Services
            </p>

            <h2
              className="
              text-5xl
              font-bold
              text-[#800020]
              mt-3
              "
            >
              Wedding Service Categories
            </h2>

            <p
              className="
              mt-4
              text-gray-600
              max-w-2xl
              mx-auto
              "
            >
              Discover trusted wedding vendors to make
              your special day unforgettable.
            </p>

          </div>

          {/* Categories Card */}

          <div className="mt-16 flex justify-center">
            <div
              className="
              w-full
              max-w-3xl
              bg-white
              rounded-[30px]
              shadow-2xl
              border
              border-[#F3E7D3]
              p-10
              hover:shadow-3xl
              transition-all
              duration-300
              "
            >
              {/* Header */}

              <div className="text-center">

                <div
                  className="
                  w-24
                  h-24
                  mx-auto
                  rounded-full
                  bg-gradient-to-br
                  from-[#C5A059]
                  to-[#E6C98A]
                  flex
                  items-center
                  justify-center
                  text-5xl
                  "
                >
                  💒
                </div>

                <h3 className="text-3xl font-bold text-[#800020] mt-6">
                  Wedding Service Categories
                </h3>

                <p className="text-gray-600 mt-3">
                  Explore all available wedding services in one place.
                </p>

              </div>

              {/* Categories */}

              <div className="grid grid-cols-2 md:grid-cols-3 gap-5 mt-10">

                {categories.map((category) => (

                  <div
                    key={category.id}
                    className="
                    flex
                    items-center
                    gap-3
                    bg-[#FFF9F5]
                    rounded-2xl
                    px-5
                    py-4
                    hover:bg-[#F8ECE8]
                    transition
                    "
                  >
                    <span className="text-3xl">
                      {category.icon}
                    </span>

                    <span className="font-semibold text-[#800020]">
                      {category.name}
                    </span>

                  </div>

                ))}

              </div>

              {/* Button */}

              <div className="flex justify-center mt-10">

                <Link
                  href="/vendor-dashboard"
                  className="
                  bg-[#800020]
                  hover:bg-[#5E0017]
                  text-white
                  px-10
                  py-3
                  rounded-full
                  font-semibold
                  transition
                  inline-block
                  text-center
                  "
                >
                  Explore All Services →
                </Link>

              </div>

            </div>
          </div>

        </div>
      </section>

      {/* Footer */}

      <footer
        className="
        bg-[#800020]
        text-white
        py-8
        text-center
        "
      >
        <h3 className="text-2xl font-bold">
          Vows<span className="text-[#C5A059]">&</span>Venues
        </h3>

        <p className="mt-2 text-white/80">
          Making Dream Weddings Come True ✨
        </p>

        <p className="mt-4 text-sm text-white/60">
          © 2025 Vows&Venues. All Rights Reserved
        </p>
      </footer>

    </div>
  );
}