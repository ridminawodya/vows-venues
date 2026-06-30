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

    <div className="min-h-screen bg-[#FFF9F5] p-10">

      <h1 className="
      text-5xl
      font-bold
      text-[#800020]
      text-center
      ">
        Photography Vendors
      </h1>

      <p className="
      text-center
      text-gray-600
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
            className="
            bg-white
            rounded-3xl
            shadow-lg
            p-6
            hover:scale-105
            transition
            "
          >

            <div className="
            w-24
            h-24
            rounded-full
            bg-[#C5A059]
            mx-auto
            flex
            items-center
            justify-center
            text-3xl
            ">
              📸
            </div>

            <h2 className="
            text-2xl
            font-bold
            text-center
            mt-6
            text-[#800020]
            ">
              {vendor.name}
            </h2>

            <p className="
            text-center
            text-gray-500
            mt-2
            ">
              {vendor.category}
            </p>

            <p className="
            text-center
            mt-4
            text-gray-700
            ">
              {vendor.description}
            </p>

            <div className="text-center mt-6">

              <Link
                href={`/vendors/${vendor.id}`}
              >
                <button
                  className="
                  bg-[#800020]
                  text-white
                  px-6
                  py-3
                  rounded-full
                  hover:bg-[#5c0017]
                  "
                >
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