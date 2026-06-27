"use client";

import { useEffect, useState } from "react";
import VendorSidebar from "@/components/VendorSidebar";

export default function Reviews() {
  const [customerName, setCustomerName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviews, setReviews] = useState([]);

  // Fetch Reviews
  const fetchReviews = async () => {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/reviews/");
      const data = await response.json();
      setReviews(data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  // Submit Review
  const submitReview = async () => {
    if (customerName === "" || comment === "") {
      alert("Please fill all fields.");
      return;
    }

    try {
      const response = await fetch("http://127.0.0.1:8000/api/reviews/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          agent: 1,
          customer_name: customerName,
          rating: rating,
          comment: comment,
        }),
      });

      if (response.ok) {
        alert("Review Added Successfully!");
        setCustomerName("");
        setRating(5);
        setComment("");
        fetchReviews();
      } else {
        alert("Failed to add review.");
      }
    } catch (error) {
      console.error(error);
    }
  };

  // Dashboard Summary
  const totalReviews = reviews.length;

  const averageRating =
    reviews.length === 0
      ? 0
      : (
          reviews.reduce((sum, item) => sum + item.rating, 0) /
          reviews.length
        ).toFixed(1);

  const fiveStarReviews = reviews.filter((item) => item.rating === 5).length;

  return (
    <div className="flex">
      <VendorSidebar />

      <div className="ml-64 w-full min-h-screen bg-[#E8CFCF] p-10">
        <h1 className="text-4xl font-bold text-[#800020] mb-8">
          Customer Reviews
        </h1>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-3xl shadow-lg p-6">
            <p className="text-gray-500">Total Reviews</p>
            <h2 className="text-5xl font-bold text-[#800020] mt-3">
              {totalReviews}
            </h2>
          </div>

          <div className="bg-white rounded-3xl shadow-lg p-6">
            <p className="text-gray-500">Average Rating</p>
            <h2 className="text-5xl font-bold text-yellow-500 mt-3">
              {averageRating} ⭐
            </h2>
          </div>

          <div className="bg-white rounded-3xl shadow-lg p-6">
            <p className="text-gray-500">5 Star Reviews</p>
            <h2 className="text-5xl font-bold text-green-600 mt-3">
              {fiveStarReviews}
            </h2>
          </div>
        </div>

        {/* Review Form */}
        <div className="bg-white rounded-3xl shadow-xl p-8">
          <h2 className="text-2xl font-bold text-[#800020] mb-6">
            Add Customer Review
          </h2>

          <div className="grid grid-cols-1 gap-6">
            {/* Customer Name */}
            <div>
              <label className="block mb-2 font-semibold text-[#800020]">
                Vendor Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter customer name"
                className="w-full border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-[#800020]"
              />
            </div>

            {/* Rating */}
            <div>
              <label className="block mb-2 font-semibold text-[#800020]">
                Rating
              </label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-[#800020]"
              >
                <option value={5}>⭐⭐⭐⭐⭐ (5)</option>
                <option value={4}>⭐⭐⭐⭐ (4)</option>
                <option value={3}>⭐⭐⭐ (3)</option>
                <option value={2}>⭐⭐ (2)</option>
                <option value={1}>⭐ (1)</option>
              </select>
            </div>

            {/* Comment */}
            <div>
              <label className="block mb-2 font-semibold text-[#800020]">
                Review
              </label>
              <textarea
                rows={5}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write customer review..."
                className="w-full border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-[#800020]"
              />
            </div>

            {/* Submit Button */}
            <button
              onClick={submitReview}
              className="bg-[#800020] hover:bg-[#5E0017] text-white font-semibold py-3 rounded-xl transition duration-300"
            >
              Submit Review
            </button>
          </div>
        </div>

        {/* Reviews List */}
        <div className="bg-white rounded-3xl shadow-xl p-8 mt-8">
          <h2 className="text-2xl font-bold text-[#800020] mb-6">
            vendor Reviews
          </h2>

          <div className="space-y-5">
            {reviews.length === 0 ? (
              <div className="bg-[#F8ECE8] rounded-2xl p-6 text-center text-gray-500">
                No reviews available.
              </div>
            ) : (
              reviews.map((review) => (
                <div
                  key={review.id}
                  className="bg-[#F8ECE8] rounded-2xl p-6 shadow-md hover:shadow-xl transition-all duration-300"
                >
                  {/* Rating */}
                  <div className="text-2xl mb-3">
                    {"⭐".repeat(review.rating)}
                  </div>

                  {/* Customer */}
                  <h3 className="text-xl font-bold text-[#800020]">
                    {review.customer_name}
                  </h3>

                  {/* Comment */}
                  <p className="text-gray-700 mt-3">{review.comment}</p>

                  {/* Date */}
                  <div className="mt-4 text-sm text-gray-500">
                    {new Date(review.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}