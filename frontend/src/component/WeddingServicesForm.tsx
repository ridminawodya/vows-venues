"use client";

import React, { useState } from "react";

export default function WeddingServicesForm() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    weddingDate: "",
    location: "",
    guestCount: "",
    budget: "",
    weddingStyle: "",
    mealType: "",
    notes: "",

    photography: false,
    catering: false,
    decoration: false,
    music: false,
    makeup: false,
    venue: false,
    transport: false,
    cake: false,
    dress: false,
    jewellery: false,
    planner: false,
    hall: false,
  });

  const services = [
    { key: "photography", label: "📸 Photography" },
    { key: "catering", label: "🍽 Catering" },
    { key: "decoration", label: "🌸 Decoration" },
    { key: "music", label: "🎵 Music / DJ" },
    { key: "makeup", label: "💄 Makeup Artist" },
    { key: "venue", label: "🏨 Venue" },
    { key: "transport", label: "🚗 Transport" },
    { key: "cake", label: "🎂 Cake" },
    { key: "dress", label: "👗 Wedding Dress" },
    { key: "jewellery", label: "💎 Jewellery" },
    { key: "planner", label: "📋 Wedding Planner" },
    { key: "hall", label: "🏛 Wedding Hall" },
  ];

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value, type } = e.target;

    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;

      setFormData({
        ...formData,
        [name]: checked,
      });
    } else {
      setFormData({
        ...formData,
        [name]: value,
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    console.log(formData);

    alert(
      "Wedding Service Request Submitted Successfully! Waiting for Admin Approval."
    );
  };

  return (
    <div className="min-h-screen p-6 bg-gradient-to-br from-[#faf8f6] via-[#fffaf5] to-[#fdf3e7]">
      <div className="max-w-7xl mx-auto">
        {/* Header */}

        <div className="relative overflow-hidden rounded-[30px] bg-gradient-to-r from-[#4a1225] to-[#7a1f3d] text-white p-10 shadow-2xl mb-8">
          <div className="absolute top-0 right-0 w-72 h-72 bg-[#d4af37]/20 rounded-full blur-3xl"></div>

          <h1 className="text-4xl md:text-5xl font-black mb-4">
            Dream Wedding Planning Form
          </h1>

          <p className="text-lg text-white/80 max-w-3xl">
            Share your wedding requirements and our admin team will review,
            connect with trusted vendors, and prepare the perfect wedding
            package tailored just for you.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Customer Details */}

          <div className="bg-white rounded-[30px] shadow-lg border border-[#d4af37]/20 p-8">
            <h2 className="text-2xl font-bold text-[#4a1225] mb-6">
              Customer Information
            </h2>

            <div className="grid md:grid-cols-2 gap-5">
              <input
                type="text"
                name="fullName"
                placeholder="Full Name"
                required
                onChange={handleChange}
                className="border rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
              />

              <input
                type="email"
                name="email"
                placeholder="Email Address"
                required
                onChange={handleChange}
                className="border rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
              />

              <input
                type="text"
                name="phone"
                placeholder="Phone Number"
                required
                onChange={handleChange}
                className="border rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
              />

              <input
                type="date"
                name="weddingDate"
                required
                onChange={handleChange}
                className="border rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
              />

              <input
                type="text"
                name="location"
                placeholder="Wedding Location"
                onChange={handleChange}
                className="border rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
              />

              <input
                type="number"
                name="guestCount"
                placeholder="Expected Guest Count"
                onChange={handleChange}
                className="border rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
              />

              <input
                type="number"
                name="budget"
                placeholder="Budget (LKR)"
                onChange={handleChange}
                className="border rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
              />

              <select
                name="weddingStyle"
                onChange={handleChange}
                className="border rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
              >
                <option value="">Select Wedding Style</option>
                <option>Luxury Wedding</option>
                <option>Traditional Wedding</option>
                <option>Beach Wedding</option>
                <option>Garden Wedding</option>
                <option>Destination Wedding</option>
              </select>

              <select
                name="mealType"
                onChange={handleChange}
                className="border rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
              >
                <option value="">Select Meal Type</option>
                <option>Buffet</option>
                <option>Set Menu</option>
                <option>Sri Lankan Traditional</option>
                <option>International Cuisine</option>
              </select>
            </div>
          </div>

          {/* Services */}

          <div className="bg-white rounded-[30px] shadow-lg border border-[#d4af37]/20 p-8">
            <h2 className="text-2xl font-bold text-[#4a1225] mb-6">
              Select Required Services
            </h2>

            <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-5">
              {services.map((service) => (
                <label
                  key={service.key}
                  className="cursor-pointer group"
                >
                  <input
                    type="checkbox"
                    name={service.key}
                    className="hidden"
                    onChange={handleChange}
                  />

                  <div className="border-2 border-gray-200 rounded-2xl p-6 text-center transition-all duration-300 hover:border-[#d4af37] hover:shadow-xl hover:-translate-y-1 bg-gradient-to-br from-white to-[#fff9f0]">
                    <h3 className="font-bold text-[#4a1225] text-lg">
                      {service.label}
                    </h3>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Additional Requirements */}

          <div className="bg-white rounded-[30px] shadow-lg border border-[#d4af37]/20 p-8">
            <h2 className="text-2xl font-bold text-[#4a1225] mb-6">
              Special Requirements
            </h2>

            <textarea
              name="notes"
              rows={5}
              placeholder="Describe your dream wedding, preferred hotels, themes, decoration colors, entertainment preferences, religious requirements, etc."
              onChange={handleChange}
              className="w-full border rounded-2xl p-5 focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
            />
          </div>

          {/* Workflow */}

          <div className="bg-gradient-to-r from-[#fff8e8] to-[#fffef8] border border-[#d4af37] rounded-[30px] p-8 shadow-md">
            <h2 className="text-2xl font-bold text-[#4a1225] mb-6">
              Wedding Service Request Process
            </h2>

            <div className="grid md:grid-cols-5 gap-4">
              <div className="bg-white rounded-xl p-4 shadow text-center">
                <div className="text-3xl mb-2">📝</div>
                <p className="font-semibold">
                  Submit Request
                </p>
              </div>

              <div className="bg-white rounded-xl p-4 shadow text-center">
                <div className="text-3xl mb-2">👨‍💼</div>
                <p className="font-semibold">
                  Admin Review
                </p>
              </div>

              <div className="bg-white rounded-xl p-4 shadow text-center">
                <div className="text-3xl mb-2">🏢</div>
                <p className="font-semibold">
                  Vendor Matching
                </p>
              </div>

              <div className="bg-white rounded-xl p-4 shadow text-center">
                <div className="text-3xl mb-2">🎁</div>
                <p className="font-semibold">
                  Package Creation
                </p>
              </div>

              <div className="bg-white rounded-xl p-4 shadow text-center">
                <div className="text-3xl mb-2">💌</div>
                <p className="font-semibold">
                  Recommendations Sent
                </p>
              </div>
            </div>
          </div>

          {/* Submit */}

          <button
            type="submit"
            className="w-full py-5 rounded-[20px] bg-gradient-to-r from-[#4a1225] to-[#7a1f3d] text-white text-xl font-bold shadow-xl hover:scale-[1.02] transition-all duration-300"
          >
            Submit Wedding Service Request
          </button>
        </form>
      </div>
    </div>
  );
}