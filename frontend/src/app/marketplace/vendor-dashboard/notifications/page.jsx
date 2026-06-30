"use client";

import { useEffect, useState } from "react";
import VendorSidebar from "../../VendorSidebar";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch notifications from backend
  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/notifications/"
      );

      if (!response.ok) {
        throw new Error("Failed to fetch notifications");
      }

      const data = await response.json();

      console.log("Notifications:", data);

      setNotifications(data.results??data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // UI only
  const markAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, is_read: true }
          : item
      )
    );
  };

  // UI only
  const deleteNotification = (id) => {
    setNotifications((prev) =>
      prev.filter((item) => item.id !== id)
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
        <h1 className="text-4xl font-bold text-[#800020]">
          Notifications
        </h1>

        <p className="text-gray-500 mt-2">
          View all your latest notifications
        </p>

        {/* Loading */}

        {loading && (
          <div className="mt-10 text-center text-xl text-[#800020]">
            Loading...
          </div>
        )}

        {!loading && (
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

                    <h2 className="text-xl font-bold text-[#800020]">
                      {item.title}
                    </h2>

                    <p className="mt-2 text-gray-700">
                      {item.message}
                    </p>

                    {item.created_at && (
                      <p className="mt-3 text-sm text-gray-500">
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-3">
                    {!item.is_read && (
                      <button
                        onClick={() => markAsRead(item.id)}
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
                      onClick={() => deleteNotification(item.id)}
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
        )}
      </div>
    </div>
  );
}