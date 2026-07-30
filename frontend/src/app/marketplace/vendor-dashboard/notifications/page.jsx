"use client";

import { useEffect, useState } from "react";
import VendorSidebar from "../../VendorSidebar";
import apiInstance from "@/lib/api";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch notifications from backend — already scoped server-side to
  // the logged-in vendor's own account.
  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await apiInstance.get("/notifications/");
      setNotifications(res.data.results ?? res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, is_read: true } : item))
    );
    try {
      await apiInstance.patch(`/notifications/${id}/`, { is_read: true });
    } catch (error) {
      console.error("Failed to mark as read", error);
      fetchNotifications(); // revert the optimistic update on failure
    }
  };

  const deleteNotification = async (id) => {
    const prev = notifications;
    setNotifications((cur) => cur.filter((item) => item.id !== id));
    try {
      await apiInstance.delete(`/notifications/${id}/`);
    } catch (error) {
      console.error("Failed to delete notification", error);
      setNotifications(prev); // revert on failure
    }
  };

  return (
    <div className="flex">
      <VendorSidebar />

      <div className="md:ml-72 w-full min-h-screen p-6 pt-20 md:p-10 vv-page">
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
