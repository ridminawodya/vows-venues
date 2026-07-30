"use client";

import { useEffect, useState } from "react";
import VendorSidebar from "../../VendorSidebar";
import apiInstance from "@/lib/api";
import { useMyVendor } from "../../useMyVendor";

export default function Reviews() {
  const { vendorId } = useMyVendor();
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

      <div className="md:ml-72 w-full min-h-screen vv-page p-6 pt-20 md:p-10">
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

        {/* Reviews List */}
        <div className="vv-card p-8">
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
