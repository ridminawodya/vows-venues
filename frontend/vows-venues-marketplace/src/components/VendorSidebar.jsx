"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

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
      {/* Logo */}

      <div>
        <div className="p-8 border-b border-[#C5A059]/30">
          <h1 className="text-3xl font-bold">
            Vows<span className="text-[#C5A059]">&</span>Venues
          </h1>

          <p className="text-sm text-gray-300 mt-2">
            Vendor Portal
          </p>
        </div>

        {/* Navigation */}

        <div className="mt-8 px-4 space-y-3">

          {/* Overview */}

          <Link href="/vendor-dashboard">
            <div
              className="
              flex
              items-center
              gap-3
              p-4
              rounded-2xl
              hover:bg-[#C5A059]
              hover:text-black
              transition-all
              duration-300
            "
            >
              <LayoutDashboard size={22} />
              <span>Overview</span>
            </div>
          </Link>

          {/* Profile */}

          <Link href="/vendor-dashboard/profile">
            <div
              className="
              flex
              items-center
              gap-3
              p-4
              rounded-2xl
              hover:bg-[#C5A059]
              hover:text-black
              transition-all
              duration-300
            "
            >
              👤
              <span>Profile</span>
            </div>
          </Link>

          {/* Packages */}

          <Link href="/vendor-dashboard/packages">
            <div
              className="
              flex
              items-center
              gap-3
              p-4
              rounded-2xl
              hover:bg-[#C5A059]
              hover:text-black
              transition-all
              duration-300
            "
            >
              <Package size={22} />
              <span>Packages</span>
            </div>
          </Link>

          {/* Availability */}

          <Link href="/vendor-dashboard/availability">
            <div
              className="
              flex
              items-center
              gap-3
              p-4
              rounded-2xl
              hover:bg-[#C5A059]
              hover:text-black
              transition-all
              duration-300
            "
            >
              <CalendarDays size={22} />
              <span>Availability</span>
            </div>
          </Link>

          {/* Portfolio */}

          <Link href="/vendor-dashboard/portfolio">
            <div
              className="
              flex
              items-center
              gap-3
              p-4
              rounded-2xl
              hover:bg-[#C5A059]
              hover:text-black
              transition-all
              duration-300
            "
            >
              <Images size={22} />
              <span>Portfolio</span>
            </div>
          </Link>

          {/* Notifications */}

          <Link href="/vendor-dashboard/notifications">
            <div
              className="
              flex
              items-center
              gap-3
              p-4
              rounded-2xl
              hover:bg-[#C5A059]
              hover:text-black
              transition-all
              duration-300
            "
            >
              <Bell size={22} />

              <span>Notifications</span>

              <span
                className="
                ml-auto
                w-6
                h-6
                rounded-full
                bg-red-500
                text-white
                text-xs
                font-bold
                flex
                items-center
                justify-center
                "
              >
                3
              </span>
            </div>
          </Link>

          {/* Reviews */}

          <Link href="/vendor-dashboard/reviews">
            <div
              className="
              flex
              items-center
              gap-3
              p-4
              rounded-2xl
              hover:bg-[#C5A059]
              hover:text-black
              transition-all
              duration-300
            "
            >
              ⭐
              <span>Reviews</span>
            </div>
          </Link>

        </div>
      </div>

      {/* Bottom Section */}

      <div className="p-5">

        <div
          className="
          bg-white/10
          rounded-2xl
          p-4
          mb-4
        "
        >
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
              V
            </div>

            <div>
              <h3 className="font-semibold">
                Vendor Name
              </h3>

              <p className="text-sm text-gray-300">
                Verified Vendor
              </p>
            </div>

          </div>
        </div>

        {/* Logout Button */}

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