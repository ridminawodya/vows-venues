import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import CategoryCard from "@/components/CategoryCard";
import { categories } from "@/data/categories";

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

          {/* Categories Grid */}

          <div
            className="
            mt-16
            grid
            grid-cols-1
            sm:grid-cols-2
            md:grid-cols-3
            lg:grid-cols-4
            gap-8
            "
          >
            {categories.map((category) => (
              <CategoryCard
                key={category.id}
                category={category}
              />
            ))}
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
          © 2025 Vows&Venues. All Rights Reserved.
        </p>
      </footer>

    </div>
  );
}