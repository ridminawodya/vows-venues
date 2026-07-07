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

      <div className="ml-72 w-full min-h-screen p-10 vv-page">
        <h1 className="text-4xl font-bold text-white">
          Notifications
        </h1>

        <p className="vv-text-muted mt-2">
          View all your latest notifications
        </p>

        {/* Loading */}

        {loading && (
          <div className="mt-10 text-center text-xl" style={{ color: "var(--gold)" }}>
            Loading...
          </div>
        )}

        {!loading && (
          <div className="mt-8 space-y-6">
            {notifications.length === 0 && (
              <div className="vv-card p-10 text-center">
                <h2 className="text-2xl text-white">
                  No Notifications
                </h2>

                <p className="vv-text-muted mt-3">
                  You don't have any notifications yet.
                </p>
              </div>
            )}

            {notifications.map((item) => (
              <div
                key={item.id}
                className="rounded-3xl shadow-lg p-6 border-l-8"
                style={{
                  background: item.is_read ? "var(--bg-card)" : "var(--bg-card-hover)",
                  borderColor: item.is_read ? "rgba(255,255,255,0.15)" : "var(--gold)",
                }}
              >
                <div className="flex justify-between items-start flex-wrap gap-4">
                  <div>
                    {!item.is_read && (
                      <span className="inline-block bg-red-600 text-white text-xs px-3 py-1 rounded-full mb-3">
                        New
                      </span>
                    )}

                    <h2 className="text-xl font-bold text-white">
                      {item.title}
                    </h2>

                    <p className="mt-2 vv-text-muted">
                      {item.message}
                    </p>

                    {item.created_at && (
                      <p className="mt-3 text-sm text-white/50">
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-3">
                    {!item.is_read && (
                      <button
                        onClick={() => markAsRead(item.id)}
                        className="px-4 py-2 rounded-xl font-semibold"
                        style={{ background: "var(--gold)", color: "#1A0F2E" }}
                      >
                        Mark as Read
                      </button>
                    )}

                    <button
                      onClick={() => deleteNotification(item.id)}
                      className="vv-btn-danger"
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
