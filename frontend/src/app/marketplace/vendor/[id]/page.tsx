export default function VendorProfilePage() {
  return (
    <div
      className="
      min-h-screen
      bg-gradient-to-br
      from-[#FFF9F5]
      via-[#FDF7EE]
      to-[#F8ECE8]
      p-10
      "
    >
      {/* Hero */}

      <div className="bg-white rounded-3xl shadow-xl overflow-hidden">

        <img
          src="https://images.unsplash.com/photo-1511285560929-80b456fea0bc"
          alt="Vendor"
          className="w-full h-[400px] object-cover"
        />

        <div className="p-10">

          <h1 className="text-5xl font-bold text-[#800020]">
            Dream Photography
          </h1>

          <p className="mt-3 text-[#C5A059] text-xl">
            ⭐ 4.9 Rating
          </p>

          <p className="mt-5 text-gray-600">
            Professional wedding photography team
            specializing in luxury weddings across Sri Lanka.
          </p>

          <button
            className="
            mt-6
            bg-[#800020]
            text-white
            px-8
            py-3
            rounded-full
            "
          >
            Request Quote
          </button>

        </div>

      </div>

      {/* Packages */}

      <div className="mt-12">

        <h2 className="text-4xl font-bold text-[#800020]">
          Packages
        </h2>

        <div className="grid md:grid-cols-3 gap-8 mt-8">

          <div className="bg-white p-8 rounded-3xl shadow-xl">

            <h3 className="text-2xl font-bold">
              Silver Package
            </h3>

            <p className="text-[#C5A059] text-2xl mt-3">
              LKR 50,000
            </p>

            <ul className="mt-4 space-y-2">
              <li>✓ 200 Photos</li>
              <li>✓ Edited Images</li>
            </ul>

          </div>

          <div className="bg-white p-8 rounded-3xl shadow-xl">

            <h3 className="text-2xl font-bold">
              Gold Package
            </h3>

            <p className="text-[#C5A059] text-2xl mt-3">
              LKR 75,000
            </p>

            <ul className="mt-4 space-y-2">
              <li>✓ 300 Photos</li>
              <li>✓ Album</li>
              <li>✓ Drone Coverage</li>
            </ul>

          </div>

        </div>

      </div>

      {/* Portfolio */}

      <div className="mt-12">

        <h2 className="text-4xl font-bold text-[#800020]">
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

        <h2 className="text-4xl font-bold text-[#800020]">
          Reviews
        </h2>

        <div className="space-y-5 mt-8">

          <div className="bg-white p-6 rounded-3xl shadow-lg">

            <p className="font-bold">
              Nimal & Tharushi
            </p>

            <p className="text-[#C5A059]">
              ⭐⭐⭐⭐⭐
            </p>

            <p className="mt-2">
              Amazing photography service.
            </p>

          </div>

          <div className="bg-white p-6 rounded-3xl shadow-lg">

            <p className="font-bold">
              Kasun & Dinithi
            </p>

            <p className="text-[#C5A059]">
              ⭐⭐⭐⭐
            </p>

            <p className="mt-2">
              Highly recommended.
            </p>

          </div>

        </div>

      </div>

    </div>
  );
}