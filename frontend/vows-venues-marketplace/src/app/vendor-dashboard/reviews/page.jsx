"use client";

import { useState } from "react";
import VendorSidebar from "@/components/VendorSidebar";

export default function ReviewsPage() {

  const [reviews, setReviews] = useState([
    {
      id: 1,
      customer: "Nimal & Tharushi",
      rating: 5,
      review:
        "Amazing photography service. Highly recommended.",
      response: "",
    },

    {
      id: 2,
      customer: "Kasun & Dinithi",
      rating: 4,
      review:
        "Beautiful wedding album and great support.",
      response: "",
    },
  ]);

  const handleResponse = (id, value) => {
    setReviews(
      reviews.map((review) =>
        review.id === id
          ? { ...review, response: value }
          : review
      )
    );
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

        <h1
          className="
          text-4xl
          font-bold
          text-[#800020]
          "
        >
          Reviews & Ratings
        </h1>

        <div className="mt-10 space-y-8">

          {reviews.map((review) => (

            <div
              key={review.id}
              className="
              bg-white
              rounded-3xl
              shadow-xl
              p-8
              "
            >

              <h2
                className="
                text-xl
                font-bold
                text-[#800020]
                "
              >
                {review.customer}
              </h2>

              <p className="mt-2 text-[#C5A059]">
                {"⭐".repeat(review.rating)}
              </p>

              <p className="mt-4 text-gray-600">
                {review.review}
              </p>

              <textarea
                rows="3"
                placeholder="Write a response..."
                value={review.response}
                onChange={(e) =>
                  handleResponse(
                    review.id,
                    e.target.value
                  )
                }
                className="
                w-full
                border
                rounded-xl
                p-3
                mt-5
                "
              />

              <button
                className="
                mt-4
                bg-[#800020]
                text-white
                px-6
                py-2
                rounded-full
                "
              >
                Save Response
              </button>

            </div>

          ))}

        </div>

      </div>

    </div>
  );
}