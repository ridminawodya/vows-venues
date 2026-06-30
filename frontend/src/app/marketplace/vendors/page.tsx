"use client";

import { useEffect, useState } from "react";

export default function UserPackagesPage() {

  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load packages (same fetch logic as vendor page)
  const fetchPackages = async () => {
    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/packages/"
      );

      const data = await response.json();

      setPackages(data);

    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackages();
  }, []);

  return (
    <div
      className="
      p-10
      min-h-screen
      w-full
      bg-gradient-to-br
      from-[#FFF9F5]
      via-[#FDF7EE]
      to-[#F8ECE8]
    "
    >

      <h1 className="text-4xl font-bold text-[#800020] text-center">
        Our Packages
      </h1>

      <p className="text-center text-gray-500 mt-2">
        Choose the perfect package for your event
      </p>

      {/* Loading state */}
      {loading && (
        <p className="text-center mt-10 text-[#800020]">
          Loading packages...
        </p>
      )}

      {/* No packages */}
      {!loading && packages.length === 0 && (
        <p className="text-center mt-10 text-gray-500">
          No packages available at the moment.
        </p>
      )}

      {/* Package List */}

      <div
        className="
        mt-10
        grid
        md:grid-cols-2
        xl:grid-cols-3
        gap-8
      "
      >

        {packages.map((pkg) => (

          <div
            key={pkg.id}
            className="
            bg-white
            rounded-3xl
            overflow-hidden
            shadow-xl
            hover:shadow-2xl
            transition
          "
          >

            {pkg.image && (
              <img
                src={pkg.image}
                alt={pkg.name}
                className="
                w-full
                h-56
                object-cover
              "
              />
            )}

            <div className="p-6">

              <h2
                className="
                text-2xl
                font-bold
                text-[#800020]
              "
              >
                {pkg.name}
              </h2>

              <p
                className="
                text-[#C5A059]
                font-bold
                text-xl
                mt-2
              "
              >
                LKR {pkg.price}
              </p>

              <p className="mt-4 text-gray-600">
                {pkg.description}
              </p>

              <div className="mt-4">
                <strong>Includes:</strong>
                <p>{pkg.inclusions}</p>
              </div>

              <div className="mt-3 text-sm text-[#800020] font-semibold">
                Delivery: {pkg.delivery_time}
              </div>

              {/* Booking button instead of Edit/Delete */}
              <button
                onClick={() => alert(`Booking request sent for ${pkg.name}`)}
                className="
                mt-6
                w-full
                bg-[#800020]
                text-white
                px-5
                py-3
                rounded-full
                hover:bg-[#5E0017]
                transition
              "
              >
                Book Now
              </button>

            </div>

          </div>

        ))}

      </div>

    </div>
  );
}