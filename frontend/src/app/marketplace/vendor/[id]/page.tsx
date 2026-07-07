export default function VendorProfilePage() {
  return (
    <div className="vv-page p-10">
      {/* Hero */}

      <div className="vv-card overflow-hidden">

        <img
          src="https://images.unsplash.com/photo-1511285560929-80b456fea0bc"
          alt="Vendor"
          className="w-full h-[400px] object-cover"
        />

        <div className="p-10">

          <h1 className="text-5xl font-bold text-white">
            Dream Photography
          </h1>

          <p className="mt-3 text-xl" style={{ color: "var(--gold)" }}>
            ⭐ 4.9 Rating
          </p>

          <p className="mt-5 vv-text-muted">
            Professional wedding photography team
            specializing in luxury weddings across Sri Lanka.
          </p>

          <button className="vv-btn-gold mt-6">
            Request Quote
          </button>

        </div>

      </div>

      {/* Packages */}

      <div className="mt-12">

        <h2 className="text-4xl font-bold text-white">
          Packages
        </h2>

        <div className="grid md:grid-cols-3 gap-8 mt-8">

          <div className="vv-card p-8">

            <h3 className="text-2xl font-bold text-white">
              Silver Package
            </h3>

            <p className="text-2xl mt-3" style={{ color: "var(--gold)" }}>
              LKR 50,000
            </p>

            <ul className="mt-4 space-y-2 vv-text-muted">
              <li>✓ 200 Photos</li>
              <li>✓ Edited Images</li>
            </ul>

          </div>

          <div className="vv-card p-8">

            <h3 className="text-2xl font-bold text-white">
              Gold Package
            </h3>

            <p className="text-2xl mt-3" style={{ color: "var(--gold)" }}>
              LKR 75,000
            </p>

            <ul className="mt-4 space-y-2 vv-text-muted">
              <li>✓ 300 Photos</li>
              <li>✓ Album</li>
              <li>✓ Drone Coverage</li>
            </ul>

          </div>

        </div>

      </div>

      {/* Portfolio */}

      <div className="mt-12">

        <h2 className="text-4xl font-bold text-white">
          Portfolio
        </h2>

        <div className="grid md:grid-cols-4 gap-6 mt-8">

          <img
            src="https://images.unsplash.com/photo-1519741497674-611481863552"
            className="rounded-3xl h-64 w-full object-cover"
          />

          <img
            src="https://images.unsplash.com/photo-1522673607200-164d1b6ce486"
            className="rounded-3xl h-64 w-full object-cover"
          />

          <img
            src="https://images.unsplash.com/photo-1511285560929-80b456fea0bc"
            className="rounded-3xl h-64 w-full object-cover"
          />

          <img
            src="https://images.unsplash.com/photo-1469371670807-013ccf25f16a"
            className="rounded-3xl h-64 w-full object-cover"
          />

        </div>

      </div>

      {/* Reviews */}

      <div className="mt-12">

        <h2 className="text-4xl font-bold text-white">
          Reviews
        </h2>

        <div className="space-y-5 mt-8">

          <div className="vv-card p-6">

            <p className="font-bold text-white">
              Nimal & Tharushi
            </p>

            <p style={{ color: "var(--gold)" }}>
              ⭐⭐⭐⭐⭐
            </p>

            <p className="mt-2 vv-text-muted">
              Amazing photography service.
            </p>

          </div>

          <div className="vv-card p-6">

            <p className="font-bold text-white">
              Kasun & Dinithi
            </p>

            <p style={{ color: "var(--gold)" }}>
              ⭐⭐⭐⭐
            </p>

            <p className="mt-2 vv-text-muted">
              Highly recommended.
            </p>

          </div>

        </div>

      </div>

    </div>
  );
}
