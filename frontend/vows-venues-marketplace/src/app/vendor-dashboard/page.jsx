"use client";
import { useEffect, useState } from "react";
import VendorSidebar from "@/components/VendorSidebar";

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
      const vendorReviews = data.filter(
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
        <div className="ml-72 p-10">Loading Dashboard...</div>
      </div>
    );
  }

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
        <div className="mb-10">
          <h1
            className="
            text-5xl
            font-bold
            text-[#800020]
          "
          >
            Dashboard Overview
          </h1>
          <p className="text-gray-600 mt-2">
            Welcome back,
            <span className="font-bold text-[#800020]">
              {" "}
              {dashboard.vendor_name}
            </span>
          </p>
        </div>

        {/* Statistics Cards */}
        <div
          className="
          grid
          md:grid-cols-2
          xl:grid-cols-3
          gap-8
          "
        >
          <div className="bg-white rounded-3xl p-8 shadow-xl">
            <h3 className="text-gray-500">Total Bookings</h3>
            <p
              className="
              text-5xl
              font-bold
              text-[#800020]
              mt-3
              "
            >
              {dashboard.total_bookings}
            </p>
          </div>

          <div className="bg-white rounded-3xl p-8 shadow-xl">
            <h3 className="text-gray-500">Pending Requests</h3>
            <p
              className="
              text-5xl
              font-bold
              text-[#C5A059]
              mt-3
              "
            >
              {dashboard.pending_requests}
            </p>
          </div>

          <div className="bg-white rounded-3xl p-8 shadow-xl">
            <h3 className="text-gray-500">Total Revenue</h3>
            <p
              className="
              text-4xl
              font-bold
              text-[#800020]
              mt-3
              "
            >
              LKR {dashboard.total_revenue}
            </p>
          </div>

          <div className="bg-white rounded-3xl p-8 shadow-xl">
            <h3 className="text-gray-500">Portfolio Images</h3>
            <p
              className="
              text-5xl
              font-bold
              text-[#C5A059]
              mt-3
              "
            >
              {dashboard.portfolio_images}
            </p>
          </div>

          <div className="bg-white rounded-3xl p-8 shadow-xl">
            <h3 className="text-gray-500">Average Rating</h3>
            <p
              className="
              text-5xl
              font-bold
              text-[#800020]
              mt-3
              "
            >
              {dashboard.average_rating} ★
            </p>
          </div>

          <div className="bg-white rounded-3xl p-8 shadow-xl">
            <h3 className="text-gray-500">Active Packages</h3>
            <p
              className="
              text-5xl
              font-bold
              text-[#C5A059]
              mt-3
              "
            >
              {dashboard.total_packages}
            </p>
          </div>
        </div>

        {/* Recent Reviews */}
        <div className="mt-12">
          <h2
            className="
            text-3xl
            font-bold
            text-[#800020]
            mb-6
            "
          >
            Recent Reviews
          </h2>

          <div className="space-y-5">
            {reviews.length === 0 ? (
              <div className="bg-white rounded-3xl shadow-lg p-8">
                <p className="text-gray-500">No reviews yet.</p>
              </div>
            ) : (
              reviews.slice(0, 5).map((review) => (
                <div
                  key={review.id}
                  className="bg-white p-6 rounded-3xl shadow-lg"
                >
                  <p className="font-semibold">{review.customer_name}</p>
                  <p className="text-[#C5A059]">
                    {"⭐".repeat(review.rating)}
                  </p>
                  <p className="mt-2 text-gray-600">{review.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}