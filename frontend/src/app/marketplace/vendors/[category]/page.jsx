"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function VendorsPage() {

  const [vendors, setVendors] = useState([]);

  useEffect(() => {

    fetch("http://127.0.0.1:8000/api/vendors/")
      .then((res) => res.json())
      .then((data) => {
        setVendors(data.results??data);
      });

  }, []);

  return (

    <div className="min-h-screen vv-page p-10">

      <h1 className="
      text-5xl
      font-bold
      text-white
      text-center
      ">
        Photography Vendors
      </h1>

      <p className="
      text-center
      vv-text-muted
      mt-4
      ">
        Find the perfect wedding photographer
      </p>

      <div className="
      max-w-7xl
      mx-auto
      grid
      md:grid-cols-3
      gap-8
      mt-14
      ">

        {vendors.map((vendor) => (

          <div
            key={vendor.id}
            className="vv-card p-6 hover:scale-105 transition"
          >

            <div
              className="
              w-24
              h-24
              rounded-full
              mx-auto
              flex
              items-center
              justify-center
              text-3xl
              "
              style={{ background: "var(--gold)" }}
            >
              📸
            </div>

            <h2 className="
            text-2xl
            font-bold
            text-center
            mt-6
            text-white
            ">
              {vendor.name}
            </h2>

            <p className="
            text-center
            vv-text-muted
            mt-2
            ">
              {vendor.category}
            </p>

            <p className="
            text-center
            mt-4
            vv-text-muted
            ">
              {vendor.description}
            </p>

            <div className="text-center mt-6">

              <Link
                href={`/vendors/${vendor.id}`}
              >
                <button className="vv-btn-gold">
                  View Profile
                </button>
              </Link>

            </div>

          </div>

        ))}

      </div>

    </div>
  );
}
