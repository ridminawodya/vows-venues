"use client";

import { useEffect, useState } from "react";
import VendorSidebar from "@/components/VendorSidebar";

export default function VendorProfile() {

  const [vendor, setVendor] = useState({
    name: "",
    category: "",
    contact: "",
    description: "",
    status: "",
    verified: false,
  });

  useEffect(() => {
    fetch("http://127.0.0.1:8000/api/vendors/2")
      .then((res) => res.json())
      .then((data) => {
        setVendor(data);
      });
  }, []);

  const handleSave = async () => {

    const response = await fetch(
      "http://127.0.0.1:8000/api/vendors/2",
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(vendor),
      }
    );

    if (response.ok) {
      alert("Profile Updated Successfully");
    } else {
      alert("Update Failed");
    }
  };

  return (
    <div className="flex">
      <VendorSidebar />

      <div className="ml-72 p-10 w-full bg-[#FFF9F5] min-h-screen">

        <h1 className="text-4xl font-bold text-[#800020]">
          Vendor Profile
        </h1>

        <div className="bg-white rounded-3xl shadow-lg p-8 mt-8">

          <div className="grid md:grid-cols-2 gap-6">

            <div>
              <label className="font-semibold">
                Business Name
              </label>

              <input
                type="text"
                value={vendor.name}
                onChange={(e)=>
                  setVendor({
                    ...vendor,
                    name:e.target.value
                  })
                }
                className="w-full border rounded-xl p-3 mt-2"
              />
            </div>

            <div>
              <label className="font-semibold">
                Category
              </label>

              <input
                type="text"
                value={vendor.category}
                onChange={(e)=>
                  setVendor({
                    ...vendor,
                    category:e.target.value
                  })
                }
                className="w-full border rounded-xl p-3 mt-2"
              />
            </div>

            <div>
              <label className="font-semibold">
                Contact Number
              </label>

              <input
                type="text"
                value={vendor.contact}
                onChange={(e)=>
                  setVendor({
                    ...vendor,
                    contact:e.target.value
                  })
                }
                className="w-full border rounded-xl p-3 mt-2"
              />
            </div>

            <div>
              <label className="font-semibold">
                Status
              </label>

              <input
                type="text"
                value={vendor.status}
                onChange={(e)=>
                  setVendor({
                    ...vendor,
                    status:e.target.value
                  })
                }
                className="w-full border rounded-xl p-3 mt-2"
              />
            </div>

          </div>

          <div className="mt-6">

            <label className="font-semibold">
              About Business
            </label>

            <textarea
              rows="5"
              value={vendor.description}
              onChange={(e)=>
                setVendor({
                  ...vendor,
                  description:e.target.value
                })
              }
              className="w-full border rounded-xl p-3 mt-2"
            />

          </div>

          {vendor.verified && (
            <div className="mt-6">
              <span className="bg-green-100 text-green-700 px-4 py-2 rounded-full">
                ✅ Verified Vendor
              </span>
            </div>
          )}

          <button
            onClick={handleSave}
            className="
            mt-8
            bg-[#800020]
            text-white
            px-8
            py-3
            rounded-full
            "
          >
            Save Profile
          </button>

        </div>

      </div>
    </div>
  );
}