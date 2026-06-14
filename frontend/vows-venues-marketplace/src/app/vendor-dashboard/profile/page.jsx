"use client";

import VendorSidebar from "@/components/VendorSidebar";

export default function VendorProfile() {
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
                placeholder="Dream Photography"
                className="w-full border rounded-xl p-3 mt-2"
              />
            </div>

            <div>
              <label className="font-semibold">
                Category
              </label>

              <select
                className="w-full border rounded-xl p-3 mt-2"
              >
                <option>Photography</option>
                <option>Catering</option>
                <option>Decoration</option>
                <option>Music</option>
                <option>Makeup</option>
                <option>Venue</option>
                <option>Transport</option>
                <option>Cake</option>
                <option>Dress</option>
                <option>Jewellery</option>
                <option>Planning</option>
              </select>
            </div>

            <div>
              <label className="font-semibold">
                Phone Number
              </label>

              <input
                type="text"
                placeholder="0771234567"
                className="w-full border rounded-xl p-3 mt-2"
              />
            </div>

            <div>
              <label className="font-semibold">
                Location
              </label>

              <input
                type="text"
                placeholder="Colombo"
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
              placeholder="Tell couples about your service..."
              className="w-full border rounded-xl p-3 mt-2"
            />

          </div>

          <button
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