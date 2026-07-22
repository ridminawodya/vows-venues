export default function Hero() {
  return (
    <section
      className="relative min-h-[80vh] flex items-center justify-center overflow-hidden"
      style={{
        background:
          "radial-gradient(60% 60% at 50% 35%, #4E1626 0%, #3A0E24 55%, #2A0919 100%)",
      }}
    >
      {/* Decorative glows */}
      <div
        className="absolute top-10 left-10 w-72 h-72 rounded-full blur-3xl"
        style={{ background: "rgba(198,161,91,0.14)" }}
      ></div>

      <div
        className="absolute bottom-10 right-10 w-96 h-96 rounded-full blur-3xl"
        style={{ background: "rgba(216,190,132,0.12)" }}
      ></div>

      {/* Content */}
      <div className="text-center px-6 max-w-4xl z-10">
        <p className="vv-eyebrow mb-4">Wedding Marketplace</p>

        <h1 className="text-5xl md:text-7xl font-extrabold text-white leading-tight">
          Trusted Suppliers. Verified Quality.
          <span className="block italic" style={{ color: "var(--gold)" }}>
            One Platform
          </span>
        </h1>

        <p className="mt-6 text-lg md:text-xl" style={{ color: "rgba(255,255,255,0.75)" }}>
          Discover photographers, caterers, venues, decorators, makeup
          artists and more — all in one place.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <a href="#services" className="vv-btn-gold">
            Begin Your Heritage
          </a>
          <a href="/marketplace/vendors" className="vv-btn-outline" style={{ color: "#fff", borderColor: "rgba(255,255,255,0.4)" }}>
            Explore Journey
          </a>
        </div>
      </div>
    </section>
  );
}
