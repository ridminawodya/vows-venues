"use client";

import { useState } from "react";
import VendorSidebar from "@/components/VendorSidebar";

export default function NotificationsPage() {

  const [notifications, setNotifications] = useState([
    {
      id: 1,
      message:
        "Your payment of LKR 25,000 has been approved by the Admin.",
      is_read: false,
    },
    {
      id: 2,
      message:
        "A new booking request has been received.",
      is_read: true,
    },
    {
      id: 3,
      message:
        "Your profile has been verified successfully.",
      is_read: false,
    },
  ]);

  const markAsRead = (id) => {
    setNotifications(
      notifications.map((item) =>
        item.id === id
          ? { ...item, is_read: true }
          : item
      )
    );
  };

  const deleteNotification = (id) => {
    setNotifications(
      notifications.filter(
        (item) => item.id !== id
      )
    );
  };

  return (
    <div className="flex">

      <VendorSidebar />

      <div
        className="
        ml-72
        w-full
        min-h-screen
        p-10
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
          Notifications
        </h1>

        <p className="text-gray-500 mt-2">
          View all your latest notifications
        </p>

        <div className="mt-8 space-y-6">

          {notifications.length === 0 && (

            <div
              className="
              bg-white
              rounded-3xl
              shadow-lg
              p-10
              text-center
            "
            >

              <h2 className="text-2xl text-[#800020]">
                No Notifications
              </h2>

              <p className="text-gray-500 mt-3">
                You don't have any notifications yet.
              </p>

            </div>

          )}

          {notifications.map((item) => (

            <div
              key={item.id}
              className={`
              rounded-3xl
              shadow-lg
              p-6
              border-l-8
              ${
                item.is_read
                  ? "bg-white border-gray-300"
                  : "bg-[#FFF4F4] border-[#800020]"
              }
            `}
            >

              <div className="flex justify-between items-start">

                <div>

                  {!item.is_read && (

                    <span
                      className="
                      inline-block
                      bg-red-600
                      text-white
                      text-xs
                      px-3
                      py-1
                      rounded-full
                      mb-3
                    "
                    >
                      New
                    </span>

                  )}

                  <p className="text-lg text-gray-700">
                    {item.message}
                  </p>

                </div>

                <div className="flex gap-3">

                  {!item.is_read && (

                    <button
                      onClick={() =>
                        markAsRead(item.id)
                      }
                      className="
                      bg-[#C5A059]
                      text-white
                      px-4
                      py-2
                      rounded-xl
                      hover:bg-[#b08c45]
                    "
                    >
                      Mark as Read
                    </button>

                  )}

                  <button
                    onClick={() =>
                      deleteNotification(item.id)
                    }
                    className="
                    bg-red-500
                    text-white
                    px-4
                    py-2
                    rounded-xl
                    hover:bg-red-600
                  "
                  >
                    Delete
                  </button>

                </div>

              </div>

            </div>

          ))}

        </div>

      </div>

    </div>
  );
}