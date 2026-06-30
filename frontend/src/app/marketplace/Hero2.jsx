import Link from "next/link";

export default function Hero() {
  return (
    <section
      className="
      relative
      min-h-[85vh]
      flex
      items-center
      justify-center
      bg-gradient-to-r
      from-[#800020]
      via-[#9A2143]
      to-[#C5A059]
      overflow-hidden
      "
    >
      {/* Decorative Circles */}

      <div className="absolute top-10 left-10 w-72 h-72 bg-white/10 rounded-full blur-3xl"></div>

      <div className="absolute bottom-10 right-10 w-96 h-96 bg-[#C5A059]/20 rounded-full blur-3xl"></div>

      {/* Content */}

      <div className="text-center px-6 max-w-4xl z-10">

        <p className="uppercase tracking-[6px] text-[#FDF7EE] mb-4">
          Wedding Marketplace
        </p>

        <h1
          className="
          text-5xl
          md:text-7xl
          font-extrabold
          text-white
          leading-tight
          "
        >
           Trusted Suppliers. Verified Quality. 
          <span className="block text-[#F8DFAF]">
            One Platform
          </span>
        </h1>

        <p
          className="
          mt-6
          text-lg
          md:text-xl
          text-white/90
          "
        >
          Discover photographers, caterers, venues,
          decorators, makeup artists and more —
          all in one place.
        </p>

      </div>
    </section>
  );
}