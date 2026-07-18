"use client";
import { useEffect, useState } from "react";
import VendorSidebar from "../VendorSidebar";

export default function Dashboard() {
  const vendorId = 1;
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState({
    vendor_name: "",
    total_bookings: 0,
    pending_requests: 0,
    total_revenue: 0,
    portfolio_images: 0,
    average_rating: 0,
    total_packages: 0,
    total_reviews: 0,
    notifications: 0,
    unread_notifications: 0,
  });
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    fetchDashboard();
    fetchReviews();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/vendors/dashboard/${vendorId}/`
      );
      const data = await response.json();
      setDashboard(data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/reviews/");
      const data = await response.json();
      const vendorReviews = (data.results ?? data).filter(
        (review) => review.agent === vendorId
      );
      setReviews(vendorReviews);
    } catch (error) {
      console.log(error);
    }
  };

  if (loading) {
    return (
      <div className="flex">
        <VendorSidebar />
        <div className="ml-72 p-10 vv-page w-full min-h-screen" style={{ color: "var(--gold)" }}>
          Loading Dashboard...
        </div>
      </div>
    );
  }

  const StatCard = ({ label, value, gold }) => (
    <div className="vv-card p-8">
      <h3 className="vv-text-muted">{label}</h3>
      <p
        className="text-5xl font-bold mt-3"
        style={{ color: gold ? "var(--gold)" : "var(--text-primary)" }}
      >
        {value}
      </p>
    </div>
  );

  return (
    <div className="flex">
      <VendorSidebar />
      <div className="ml-72 p-10 min-h-screen w-full vv-page">
        <div className="mb-10">
          <h1 className="text-5xl font-bold text-white">
            Dashboard Overview
          </h1>
          <p className="vv-text-muted mt-2">
            Welcome back,
            <span className="font-bold text-white"> {dashboard.vendor_name}</span>
          </p>
        </div>

        {/* Statistics Cards */}
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-8">
          <StatCard label="Total Bookings" value={dashboard.total_bookings} />
          <StatCard label="Pending Requests" value={dashboard.pending_requests} gold />
          <StatCard label="Total Revenue" value={`LKR ${dashboard.total_revenue}`} />
          <StatCard label="Portfolio Images" value={dashboard.portfolio_images} gold />
          <StatCard label="Average Rating" value={`${dashboard.average_rating} ★`} />
          <StatCard label="Active Packages" value={dashboard.total_packages} gold />
        </div>

        {/* Recent Reviews */}
        <div className="mt-12">
          <h2 className="text-3xl font-bold text-white mb-6">
            Recent Reviews
          </h2>

          <div className="space-y-5">
            {reviews.length === 0 ? (
              <div className="vv-card p-8">
                <p className="vv-text-muted">No reviews yet.</p>
              </div>
            ) : (
              reviews.slice(0, 5).map((review) => (
                <div key={review.id} className="vv-card p-6">
                  <p className="font-semibold text-white">{review.customer_name}</p>
                  <p style={{ color: "var(--gold)" }}>
                    {"⭐".repeat(review.rating)}
                  </p>
                  <p className="mt-2 vv-text-muted">{review.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
