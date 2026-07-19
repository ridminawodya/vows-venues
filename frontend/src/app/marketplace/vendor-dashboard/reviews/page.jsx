"use client";

import { useEffect, useState } from "react";
import VendorSidebar from "../../VendorSidebar";
import apiInstance from "@/lib/api";
import { useMyVendor } from "../../useMyVendor";

export default function Reviews() {
  const { vendorId } = useMyVendor();
  const [customerName, setCustomerName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviews, setReviews] = useState([]);

  // Fetch Reviews — scoped to this vendor's own reviews
  const fetchReviews = async () => {
    if (!vendorId) return;
    try {
      const res = await apiInstance.get(`/reviews/?agent=${vendorId}`);
      setReviews(res.data.results ?? res.data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vendorId]);

  // Submit Review
  const submitReview = async () => {
    if (customerName === "" || comment === "") {
      alert("Please fill all fields.");
      return;
    }
    if (!vendorId) return;

    try {
      await apiInstance.post("/reviews/", {
        agent: vendorId,
        customer_name: customerName,
        rating: rating,
        comment: comment,
      });
      alert("Review Added Successfully!");
      setCustomerName("");
      setRating(5);
      setComment("");
      fetchReviews();
    } catch (error) {
      console.error(error);
      alert("Failed to add review.");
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

      <div className="ml-72 w-full min-h-screen vv-page p-10">
        <h1 className="text-4xl font-bold text-white mb-8">
          Vendor Reviews
        </h1>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="vv-card p-6">
            <p className="vv-text-muted">Total Reviews</p>
            <h2 className="text-5xl font-bold text-white mt-3">
              {totalReviews}
            </h2>
          </div>

          <div className="vv-card p-6">
            <p className="vv-text-muted">Average Rating</p>
            <h2 className="text-5xl font-bold mt-3" style={{ color: "var(--gold)" }}>
              {averageRating} ⭐
            </h2>
          </div>

          <div className="vv-card p-6">
            <p className="vv-text-muted">5 Star Reviews</p>
            <h2 className="text-5xl font-bold mt-3" style={{ color: "var(--success)" }}>
              {fiveStarReviews}
            </h2>
          </div>
        </div>

        {/* Review Form */}
        <div className="vv-card p-8">
          <h2 className="text-2xl font-bold text-white mb-6">
            Add Vendor Review
          </h2>

          <div className="grid grid-cols-1 gap-6">
            {/* Customer Name */}
            <div>
              <label className="vv-label">Vendor Name</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter vendor name"
                className="vv-input"
              />
            </div>

            {/* Rating */}
            <div>
              <label className="vv-label">Rating</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="vv-input"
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
              <label className="vv-label">Review</label>
              <textarea
                rows={5}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write vendor review..."
                className="vv-input"
              />
            </div>

            {/* Submit Button */}
            <button onClick={submitReview} className="vv-btn-gold">
              Submit Review
            </button>
          </div>
        </div>

        {/* Reviews List */}
        <div className="vv-card p-8 mt-8">
          <h2 className="text-2xl font-bold text-white mb-6">
            Vendor Reviews
          </h2>

          <div className="space-y-5">
            {reviews.length === 0 ? (
              <div
                className="rounded-2xl p-6 text-center vv-text-muted"
                style={{ background: "var(--bg-input)" }}
              >
                No reviews available.
              </div>
            ) : (
              reviews.map((review) => (
                <div
                  key={review.id}
                  className="rounded-2xl p-6 shadow-md hover:shadow-xl transition-all duration-300"
                  style={{ background: "var(--bg-input)", border: "1px solid var(--border-gold)" }}
                >
                  {/* Rating */}
                  <div className="text-2xl mb-3" style={{ color: "var(--gold)" }}>
                    {"⭐".repeat(review.rating)}
                  </div>

                  {/* Customer */}
                  <h3 className="text-xl font-bold text-white">
                    {review.customer_name}
                  </h3>

                  {/* Comment */}
                  <p className="vv-text-muted mt-3">{review.comment}</p>

                  {/* Date */}
                  <div className="mt-4 text-sm text-white/50">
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
