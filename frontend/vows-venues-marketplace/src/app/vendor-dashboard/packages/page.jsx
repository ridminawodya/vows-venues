"use client";

import { useState } from "react";
import VendorSidebar from "@/components/VendorSidebar";

export default function PackagesPage() {

  const [packages, setPackages] = useState([]);

  const [newPackage, setNewPackage] = useState({
    name: "",
    price: "",
    image: "",
    description: "",
    inclusions: "",
    deliveryTime: "",
  });

  const handleChange = (e) => {
    setNewPackage({
      ...newPackage,
      [e.target.name]: e.target.value,
    });
  };

  const addPackage = () => {

    if (
      !newPackage.name ||
      !newPackage.price ||
      !newPackage.description
    ) {
      alert("Please fill required fields");
      return;
    }

    setPackages([...packages, newPackage]);

    setNewPackage({
      name: "",
      price: "",
      image: "",
      description: "",
      inclusions: "",
      deliveryTime: "",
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

      <div
        className="
        ml-72
        p-10
        min-h-screen
        w-full
        bg-gradient-to-br
        from-[#FFF9F5]
        via-[#FDF7EE]
        to-[#F8ECE8]
        "
      >

        <h1
          className="
          text-4xl
          font-bold
          text-[#800020]
          "
        >
          Manage Packages
        </h1>

        {/* FORM */}

        <div
          className="
          bg-white
          rounded-3xl
          shadow-xl
          p-8
          mt-8
          "
        >

          <h2
            className="
            text-2xl
            font-semibold
            text-[#800020]
            mb-6
            "
          >
            Add New Packages.
          </h2>

          <div className="grid md:grid-cols-2 gap-5">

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
              placeholder="Price (LKR)"
              value={newPackage.price}
              onChange={handleChange}
              className="border p-3 rounded-xl"
            />

            <input
              type="text"
              name="image"
              placeholder="Package Image URL"
              value={newPackage.image}
              onChange={handleChange}
              className="border p-3 rounded-xl"
            />

            <input
              type="text"
              name="deliveryTime"
              placeholder="Delivery Time (e.g. 14 Days)"
              value={newPackage.deliveryTime}
              onChange={handleChange}
              className="border p-3 rounded-xl"
            />

          </div>

          <textarea
            name="description"
            placeholder="Package Description"
            value={newPackage.description}
            onChange={handleChange}
            rows="3"
            className="
            w-full
            border
            p-3
            rounded-xl
            mt-5
            "
          />

          <textarea
            name="inclusions"
            placeholder="Package Inclusions (e.g. Album, Drone, Edited Photos)"
            value={newPackage.inclusions}
            onChange={handleChange}
            rows="3"
            className="
            w-full
            border
            p-3
            rounded-xl
            mt-5
            "
          />

          <button
            onClick={addPackage}
            className="
            mt-6
            bg-[#800020]
            text-white
            px-8
            py-3
            rounded-full
            hover:bg-[#5E0017]
            transition
            "
          >
            Add Package
          </button>

        </div>

        {/* PACKAGE LIST */}

        <div
          className="
          mt-10
          grid
          md:grid-cols-2
          xl:grid-cols-3
          gap-8
          "
        >

          {packages.map((pkg, index) => (

            <div
              key={index}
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

                {pkg.inclusions && (
                  <div className="mt-4">

                    <h3 className="font-semibold">
                      Includes:
                    </h3>

                    <p className="text-gray-600 mt-1">
                      {pkg.inclusions}
                    </p>

                  </div>
                )}

                {pkg.deliveryTime && (
                  <div
                    className="
                    mt-4
                    text-sm
                    text-[#800020]
                    font-semibold
                    "
                  >
                    Delivery: {pkg.deliveryTime}
                  </div>
                )}

                <button
                  onClick={() =>
                    deletePackage(index)
                  }
                  className="
                  mt-6
                  bg-red-500
                  text-white
                  px-5
                  py-2
                  rounded-full
                  hover:bg-red-600
                  "
                >
                  Delete
                </button>

              </div>

            </div>

          ))}

        </div>

      </div>

    </div>
  );
}