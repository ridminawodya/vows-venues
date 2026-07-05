"use client";

import { useEffect, useState } from "react";
import VendorSidebar from "../../VendorSidebar";

export default function PackagesPage() {

  const [packages, setPackages] = useState([]);

  const [editingId, setEditingId] = useState(null);

  const [newPackage, setNewPackage] = useState({
    name: "",
    price: "",
    image: "",
    description: "",
    inclusions: "",
    deliveryTime: "",
  });

  // Load packages
  const fetchPackages = async () => {
    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/packages/"
      );

      const data = await response.json();

      setPackages(data.results??data);

    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchPackages();
  }, []);

  const handleChange = (e) => {
    setNewPackage({
      ...newPackage,
      [e.target.name]: e.target.value,
    });
  };

  // Edit Package
  const editPackage = (pkg) => {

    setEditingId(pkg.id);

    setNewPackage({
      name: pkg.name,
      price: pkg.price,
      image: pkg.image || "",
      description: pkg.description,
      inclusions: pkg.inclusions || "",
      deliveryTime: pkg.delivery_time || "",
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Add or Update Package
  const savePackage = async () => {

    if (
      !newPackage.name ||
      !newPackage.price ||
      !newPackage.description
    ) {
      alert("Please fill required fields");
      return;
    }

    try {

      let response;

      const payload = {
        agent: 1,
        name: newPackage.name,
        price: newPackage.price,
        image: newPackage.image,
        description: newPackage.description,
        inclusions: newPackage.inclusions,
        delivery_time: newPackage.deliveryTime,
      };

      if (editingId) {

        response = await fetch(
          `http://127.0.0.1:8000/api/packages/${editingId}/`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          }
        );

      } else {

        response = await fetch(
          "http://127.0.0.1:8000/api/packages/",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          }
        );
      }

      if (response.ok) {

        alert(
          editingId
            ? "Package Updated Successfully"
            : "Package Added Successfully"
        );

        setEditingId(null);

        setNewPackage({
          name: "",
          price: "",
          image: "",
          description: "",
          inclusions: "",
          deliveryTime: "",
        });

        fetchPackages();

      } else {
        alert("Something went wrong");
      }

    } catch (error) {
      console.error(error);
    }
  };

  // Delete Package
  const deletePackage = async (id) => {

    const confirmDelete = confirm(
      "Are you sure you want to delete this package?"
    );

    if (!confirmDelete) return;

    try {

      const response = await fetch(
        `http://127.0.0.1:8000/api/packages/${id}/`,
        {
          method: "DELETE",
        }
      );

      if (response.ok) {
        fetchPackages();
      }

    } catch (error) {
      console.error(error);
    }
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

        <h1 className="text-4xl font-bold text-[#800020]">
          Manage Packages
        </h1>

        {/* Form */}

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
            {editingId
              ? "Edit Package"
              : "Add New Package"}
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
            /*Category select */
            <select
              name="category"
              placeholder="Category"
              value={newPackage.category}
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

            <input
              type="text"
              name="image"
              placeholder="Image URL"
              value={newPackage.image}
              onChange={handleChange}
              className="border p-3 rounded-xl"
            />

            <input
              type="text"
              name="deliveryTime"
              placeholder="Delivery Time"
              value={newPackage.deliveryTime}
              onChange={handleChange}
              className="border p-3 rounded-xl"
            />

          </div>

          <textarea
            name="description"
            placeholder="Description"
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
            placeholder="Inclusions"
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
            onClick={savePackage}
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
            {editingId
              ? "Update Package"
              : "Add Package"}
          </button>

        </div>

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

                <div className="flex gap-3 mt-6">

                  <button
                    onClick={() => editPackage(pkg)}
                    className="
                    bg-[#C5A059]
                    text-white
                    px-5
                    py-2
                    rounded-full
                  "
                  >
                    Edit
                  </button>

                  <button
                    onClick={() =>
                      deletePackage(pkg.id)
                    }
                    className="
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

              </div>

            </div>

          ))}

        </div>

      </div>

    </div>
  );
}