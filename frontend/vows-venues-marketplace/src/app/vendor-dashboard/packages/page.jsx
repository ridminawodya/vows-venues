"use client";

import { useState } from "react";
import VendorSidebar from "@/components/VendorSidebar";

export default function PackagesPage() {

  const [packages, setPackages] = useState([]);

  const [newPackage, setNewPackage] = useState({
    name: "",
    price: "",
    inclusions: "",
  });

  const handleChange = (e) => {
    setNewPackage({
      ...newPackage,
      [e.target.name]: e.target.value,
    });
  };

  const addPackage = () => {

    if (!newPackage.name || !newPackage.price) {
      alert("Please fill package name and price");
      return;
    }

    setPackages([...packages, newPackage]);

    setNewPackage({
      name: "",
      price: "",
      inclusions: "",
    });
  };

  const deletePackage = (index) => {
    setPackages(
      packages.filter((_, i) => i !== index)
    );
  };

  return (
    <div className="flex">

      <VendorSidebar />

      <div className="ml-72 p-10 bg-[#FFF9F5] min-h-screen w-full">

        <h1 className="text-4xl font-bold text-[#800020]">
          Manage Packages
        </h1>

        {/* Form */}

        <div className="bg-white rounded-3xl shadow-lg p-8 mt-8">

          <div className="grid md:grid-cols-2 gap-6">

            <input
              type="text"
              name="name"
              placeholder="Package Name"
              value={newPackage.name}
              onChange={handleChange}
              className="border p-3 rounded-xl"
            />

            <input
              type="number"
              name="price"
              placeholder="Price"
              value={newPackage.price}
              onChange={handleChange}
              className="border p-3 rounded-xl"
            />

          </div>

          <textarea
            name="inclusions"
            placeholder="Package Inclusions"
            value={newPackage.inclusions}
            onChange={handleChange}
            className="w-full border p-3 rounded-xl mt-4"
            rows="4"
          />

          <button
            onClick={addPackage}
            className="
            mt-5
            bg-[#800020]
            text-white
            px-8
            py-3
            rounded-full
            "
          >
            Add Package
          </button>

        </div>

        {/* Package List */}

        <div className="mt-10 grid md:grid-cols-2 gap-6">

          {packages.map((pkg, index) => (

            <div
              key={index}
              className="
              bg-white
              p-6
              rounded-3xl
              shadow-lg
              "
            >
              <h2 className="text-2xl font-bold text-[#800020]">
                {pkg.name}
              </h2>

              <p className="mt-2 font-semibold">
                LKR {pkg.price}
              </p>

              <p className="mt-3 text-gray-600">
                {pkg.inclusions}
              </p>

              <button
                onClick={() => deletePackage(index)}
                className="
                mt-5
                bg-red-500
                text-white
                px-5
                py-2
                rounded-full
                "
              >
                Delete
              </button>
            </div>

          ))}

        </div>

      </div>

    </div>
  );
}