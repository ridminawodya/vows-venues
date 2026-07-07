"use client";

import React, { useState } from "react";

interface FormDataType {
  fullName: string;
  email: string;
  phone: string;
  weddingDate: string;
  location: string;
  guestCount: number;
  budget: number;
  weddingStyle: string;
  mealType: string;
  notes: string;
  photography: boolean;
  catering: boolean;
  decoration: boolean;
  music: boolean;
  makeup: boolean;
  venue: boolean;
  transport: boolean;
  cake: boolean;
  dress: boolean;
  jewellery: boolean;
  planner: boolean;
  hall: boolean;
}
interface WeddingServicesFormProps {
  onComplete?: () => void;
}
export default function WeddingServicesForm({ onComplete }: WeddingServicesFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({
    type: null,
    message: "",
  });

  const [formData, setFormData] = useState<FormDataType>({
    fullName: "",
    email: "",
    phone: "",
    weddingDate: "",
    location: "",
    guestCount: 0,
    budget: 0,
    weddingStyle: "Traditional",
    mealType: "Buffet",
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

  const [errors, setErrors] = useState<{ [key: string]: string }>({});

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
    { key: "planner", label: "🤵 Wedding Planner" },
    { key: "hall", label: "🏰 Reception Hall" },
  ];

  // Client-side validation
  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required.";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required.";
    } else if (formData.phone.replace(/\D/g, "").length < 10) {
      newErrors.phone = "Phone must have at least 10 digits.";
    }

    if (!formData.weddingDate) {
      newErrors.weddingDate = "Wedding date is required.";
    } else {
      const selectedDate = new Date(formData.weddingDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate < today) {
        newErrors.weddingDate = "Wedding date must be in the future.";
      }
    }

    if (!formData.location.trim()) {
      newErrors.location = "Location is required.";
    }

    if (formData.guestCount <= 0) {
      newErrors.guestCount = "Guest count must be greater than 0.";
    }

    if (formData.budget <= 0) {
      newErrors.budget = "Budget must be greater than 0.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;

    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }

    // Handle numeric fields
    if (name === "guestCount" || name === "budget") {
      setFormData((prev) => ({
        ...prev,
        [name]: value === "" ? 0 : parseInt(value, 10),
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleCheckboxChange = (key: keyof FormDataType) => {
    setFormData((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  if (!validateForm()) {
    setSubmitStatus({
      type: "error",
      message: "Please correct the errors above before submitting.",
    });
    return;
  }

  setIsSubmitting(true);
  setSubmitStatus({ type: null, message: "" });

  try {
    const response = await fetch(
      "http://127.0.0.1:8000/api/wedding-request/",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      }
    );

    const data = await response.json();

    if (response.ok && data?.status === "success") {

      setSubmitStatus({
        type: "success",
        message: `🎉 ${
          data.message ||
          "Your wedding request has been saved successfully!"
        }`,
      });


      // redirect to admin dashboard
      setTimeout(() => {

  if(onComplete){
    onComplete();
  }

},1500);


    } else {

      setSubmitStatus({
        type: "error",
        message: data?.message || "Failed to process your request.",
      });

    }


  } catch (error) {

    setSubmitStatus({
      type: "error",
      message:
        "Connection Error: Cannot reach the backend. Is your Django server running?",
    });


  } finally {

    setIsSubmitting(false);

  }
};

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-3xl shadow-xl border border-gray-100">
      <h2 className="text-3xl font-extrabold text-[#6B21A8] mb-2 text-center">
        Custom Wedding Packages
      </h2>
      <p className="text-gray-500 mb-6 text-center text-sm">
        Select services to build your customized matching arrangement.
      </p>

      {submitStatus.type && (
        <div
          className={`p-4 mb-6 rounded-2xl text-sm font-semibold text-center ${
            submitStatus.type === "success"
              ? "bg-green-50 text-green-800 border border-green-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {submitStatus.message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
              Full Name *
            </label>
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleInputChange}
              className={`w-full p-3 border rounded-xl text-sm bg-gray-50 ${
                errors.fullName ? "border-red-500" : ""
              }`}
            />
            {errors.fullName && (
              <p className="text-red-600 text-xs mt-1">{errors.fullName}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
              Email Address *
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className={`w-full p-3 border rounded-xl text-sm bg-gray-50 ${
                errors.email ? "border-red-500" : ""
              }`}
            />
            {errors.email && (
              <p className="text-red-600 text-xs mt-1">{errors.email}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
              Phone Number *
            </label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              className={`w-full p-3 border rounded-xl text-sm bg-gray-50 ${
                errors.phone ? "border-red-500" : ""
              }`}
            />
            {errors.phone && (
              <p className="text-red-600 text-xs mt-1">{errors.phone}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
              Wedding Date *
            </label>
            <input
              type="date"
              name="weddingDate"
              value={formData.weddingDate}
              onChange={handleInputChange}
              className={`w-full p-3 border rounded-xl text-sm bg-gray-50 ${
                errors.weddingDate ? "border-red-500" : ""
              }`}
            />
            {errors.weddingDate && (
              <p className="text-red-600 text-xs mt-1">{errors.weddingDate}</p>
            )}
          </div>
        </div>

        {/* Location, Guest Count, Budget */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
              Location *
            </label>
            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              placeholder="e.g., Colombo"
              className={`w-full p-3 border rounded-xl text-sm bg-gray-50 ${
                errors.location ? "border-red-500" : ""
              }`}
            />
            {errors.location && (
              <p className="text-red-600 text-xs mt-1">{errors.location}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
              Guest Count *
            </label>
            <input
              type="number"
              name="guestCount"
              value={formData.guestCount || ""}
              onChange={handleInputChange}
              min="1"
              placeholder="150"
              className={`w-full p-3 border rounded-xl text-sm bg-gray-50 ${
                errors.guestCount ? "border-red-500" : ""
              }`}
            />
            {errors.guestCount && (
              <p className="text-red-600 text-xs mt-1">{errors.guestCount}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
              Estimated Budget (LKR) *
            </label>
            <input
              type="number"
              name="budget"
              value={formData.budget || ""}
              onChange={handleInputChange}
              min="1"
              placeholder="500000"
              className={`w-full p-3 border rounded-xl text-sm bg-gray-50 ${
                errors.budget ? "border-red-500" : ""
              }`}
            />
            {errors.budget && (
              <p className="text-red-600 text-xs mt-1">{errors.budget}</p>
            )}
          </div>
        </div>

        {/* Wedding Style & Meal Type */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
              Wedding Style
            </label>
            <select
              name="weddingStyle"
              value={formData.weddingStyle}
              onChange={handleInputChange}
              className="w-full p-3 border rounded-xl text-sm bg-gray-50"
            >
              <option value="Traditional">Traditional</option>
              <option value="Modern">Modern</option>
              <option value="Contemporary">Contemporary</option>
              <option value="Fusion">Fusion</option>
              <option value="Minimalist">Minimalist</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
              Meal Type
            </label>
            <select
              name="mealType"
              value={formData.mealType}
              onChange={handleInputChange}
              className="w-full p-3 border rounded-xl text-sm bg-gray-50"
            >
              <option value="Buffet">Buffet</option>
              <option value="Plated">Plated Service</option>
              <option value="Family Style">Family Style</option>
              <option value="Cocktail">Cocktail Reception</option>
              <option value="Vegetarian">Vegetarian</option>
            </select>
          </div>
        </div>

        {/* Services Selection */}
        <div>
          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-3">
            Select Services Required
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {services.map((service) => (
              <div
                key={service.key}
                onClick={() =>
                  handleCheckboxChange(service.key as keyof FormDataType)
                }
                className={`p-3 rounded-xl border text-center cursor-pointer select-none transition-all duration-200 ${
                  formData[service.key as keyof FormDataType]
                    ? "bg-[#6B21A8] text-white border-[#6B21A8] shadow-md"
                    : "bg-gray-50 text-gray-700 hover:bg-gray-100 border-gray-200"
                }`}
              >
                <span className="text-xs font-semibold">{service.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
            Special Requirements / Notes
          </label>
          <textarea
            name="notes"
            rows={3}
            value={formData.notes}
            onChange={handleInputChange}
            placeholder="Any special preferences, dietary restrictions, or requirements..."
            className="w-full p-3 border rounded-xl text-sm bg-gray-50 resize-none"
          ></textarea>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className={`w-full py-4 rounded-xl font-bold text-white transition-all ${
            isSubmitting
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-gradient-to-r from-[#6B21A8] to-[#7a1f3d] shadow-lg hover:opacity-95"
          }`}
        >
          {isSubmitting ? "Processing Request..." : "Submit Wedding Request"}
        </button>
      </form>
    </div>
  );
}
