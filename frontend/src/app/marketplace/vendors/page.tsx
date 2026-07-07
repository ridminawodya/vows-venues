"use client";

import { useEffect, useState } from "react";

export default function UserPackagesPage() {

  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load packages (only admin-approved packages are shown to the public)
  const fetchPackages = async () => {
    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/packages/?status=approved"
      );

      const data = await response.json();

      const list = data.results ?? data;

      // Safety net: filter client-side too, in case the API
      // doesn't support the ?status= query param yet.
      const approvedOnly = list.filter(
        (pkg) => !pkg.status || pkg.status === "approved"
      );

      setPackages(approvedOnly);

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
    <div className="vv-page p-10">

      <h1 className="text-4xl font-bold text-white text-center">
        Our Packages
      </h1>

      <p className="text-center vv-text-muted mt-2">
        Choose the perfect package for your event
      </p>

      {/* Loading state */}
      {loading && (
        <p className="text-center mt-10" style={{ color: "var(--gold)" }}>
          Loading packages...
        </p>
      )}

      {/* No packages */}
      {!loading && packages.length === 0 && (
        <p className="text-center mt-10 vv-text-muted">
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
            className="vv-card overflow-hidden hover:shadow-2xl transition"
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

              <h2 className="text-2xl font-bold text-white">
                {pkg.name}
              </h2>

              <p
                className="font-bold text-xl mt-2"
                style={{ color: "var(--gold)" }}
              >
                LKR {pkg.price}
              </p>

              <p className="mt-4 vv-text-muted">
                {pkg.description}
              </p>

              <div className="mt-4">
                <strong className="text-white">Includes:</strong>
                <p className="vv-text-muted">{pkg.inclusions}</p>
              </div>

              <div
                className="mt-3 text-sm font-semibold"
                style={{ color: "var(--gold-light)" }}
              >
                Delivery: {pkg.delivery_time}
              </div>

              {/* Booking button instead of Edit/Delete */}
              <button
                onClick={() => alert(`Booking request sent for ${pkg.name}`)}
                className="vv-btn-gold w-full mt-6"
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
