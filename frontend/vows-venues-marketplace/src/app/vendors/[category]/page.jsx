import Link from "next/link";
import { vendors } from "@/data/vendors";

export default async function VendorsPage({
  params,
}) {

  const filtered = vendors.filter(
    (vendor) =>
      vendor.category === params.category
  );

  return (
    <div
      className="
      min-h-screen
      p-10
      bg-gradient-to-br
      from-[#FFF9F5]
      to-[#F8ECE8]
      "
    >
      <h1
        className="
        text-5xl
        font-bold
        text-[#800020]
        "
      >
        Vendors
      </h1>

      <div
        className="
        grid
        md:grid-cols-3
        gap-8
        mt-10
        "
      >
        {filtered.map((vendor) => (

          <Link
            key={vendor.id}
            href={`/vendor/${vendor.id}`}
          >

            <div
              className="
              bg-white
              rounded-3xl
              overflow-hidden
              shadow-xl
              cursor-pointer
              hover:-translate-y-2
              transition
              "
            >

              <img
                src={vendor.image}
                alt={vendor.name}
                className="
                w-full
                h-64
                object-cover
                "
              />

              <div className="p-6">

                <h2
                  className="
                  text-2xl
                  font-bold
                  text-[#800020]
                  "
                >
                  {vendor.name}
                </h2>

                <p className="mt-2">
                  ⭐ {vendor.rating}
                </p>

                <p className="text-gray-500">
                  📍 {vendor.location}
                </p>

              </div>

            </div>

          </Link>

        ))}
      </div>
    </div>
  );
}