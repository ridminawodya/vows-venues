"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  LayoutDashboard,
  Package,
  CalendarDays,
  Images,
  LogOut,
  Bell,
} from "lucide-react";

export default function VendorSidebar() {
  const router = useRouter();

  const vendorId = 1;

  const [notificationCount, setNotificationCount] = useState(0);

  const [vendor, setVendor] = useState({
    name: "Vendor",
    verified: false,
  });

  useEffect(() => {
    fetchVendor();
    fetchNotifications();

    // Auto refresh every 10 seconds
    const interval = setInterval(() => {
      fetchNotifications();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  // Fetch vendor details
  const fetchVendor = async () => {
    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/vendors/${vendorId}/`
      );

      if (!response.ok) return;

      const data = await response.json();

      setVendor(data);
    } catch (error) {
      console.log(error);
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/notifications/"
      );

      if (!response.ok) return;

      const data = await response.json();

      // vendor 1 unread only
      const unread = data.filter(
        (item) =>
          item.vendor === vendorId &&
          item.is_read === false
      );

      setNotificationCount(unread.length);
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div
      className="
      w-72
      h-screen
      bg-[#800020]
      text-white
      fixed
      left-0
      top-0
      flex
      flex-col
      justify-between
      shadow-2xl
    "
    >
      <div>
        {/* Logo */}

        <div className="p-8 border-b border-[#C5A059]/30">
          <h1 className="text-3xl font-bold">
            Vows
            <span className="text-[#C5A059]">&</span>
            Venues
          </h1>

          <p className="text-sm text-gray-300 mt-2">
            Vendor Portal
          </p>
        </div>

        {/* Navigation */}

        <div className="mt-8 px-4 space-y-3">
          <Link href="/marketplace/vendor-dashboard">
            <div className="flex items-center gap-3 p-4 rounded-2xl hover:bg-[#C5A059] hover:text-black transition-all duration-300">
              <LayoutDashboard size={22} />
              <span>Overview</span>
            </div>
          </Link>

          <Link href="/marketplace/vendor-dashboard/profile">
            <div className="flex items-center gap-3 p-4 rounded-2xl hover:bg-[#C5A059] hover:text-black transition-all duration-300">
              👤
              <span>Profile</span>
            </div>
          </Link>

          <Link href="/marketplace/vendor-dashboard/packages">
            <div className="flex items-center gap-3 p-4 rounded-2xl hover:bg-[#C5A059] hover:text-black transition-all duration-300">
              <Package size={22} />
              <span>Packages</span>
            </div>
          </Link>

          <Link href="/marketplace/vendor-dashboard/availability">
            <div className="flex items-center gap-3 p-4 rounded-2xl hover:bg-[#C5A059] hover:text-black transition-all duration-300">
              <CalendarDays size={22} />
              <span>Availability</span>
            </div>
          </Link>

          <Link href="/marketplace/vendor-dashboard/portfolio">
            <div className="flex items-center gap-3 p-4 rounded-2xl hover:bg-[#C5A059] hover:text-black transition-all duration-300">
              <Images size={22} />
              <span>Portfolio</span>
            </div>
          </Link>

          <Link href="/marketplace/vendor-dashboard/notifications">
            <div className="flex items-center gap-3 p-4 rounded-2xl hover:bg-[#C5A059] hover:text-black transition-all duration-300">
              <Bell size={22} />

              <span>Notifications</span>

              {notificationCount > 0 && (
                <span
                  className="
                  ml-auto
                  w-6
                  h-6
                  rounded-full
                  bg-red-600
                  text-white
                  text-xs
                  font-bold
                  flex
                  items-center
                  justify-center
                "
                >
                  {notificationCount}
                </span>
              )}
            </div>
          </Link>

          <Link href="/marketplace/vendor-dashboard/reviews">
            <div className="flex items-center gap-3 p-4 rounded-2xl hover:bg-[#C5A059] hover:text-black transition-all duration-300">
              ⭐
              <span>Reviews</span>
            </div>
          </Link>
        </div>
      </div>

      {/* Bottom */}

      <div className="p-5">
        <div className="bg-white/10 rounded-2xl p-4 mb-4">
          <div className="flex items-center gap-3">
            <div
              className="
              w-12
              h-12
              rounded-full
              bg-[#C5A059]
              flex
              items-center
              justify-center
              text-black
              font-bold
            "
            >
              {vendor.name.charAt(0).toUpperCase()}
            </div>

            <div>
              <h3 className="font-semibold">
                {vendor.name}
              </h3>

              <p className="text-sm text-gray-300">
                {vendor.verified
                  ? "Verified Vendor"
                  : "Vendor"}
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            const confirmLogout = window.confirm(
              "Are you sure you want to logout?"
            );

            if (confirmLogout) {
              router.push("/");
            }
          }}
          className="
          w-full
          flex
          items-center
          justify-center
          gap-2
          bg-[#C5A059]
          text-black
          font-semibold
          py-3
          rounded-2xl
          hover:scale-105
          transition-all
          duration-300
        "
        >
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </div>
  );
}