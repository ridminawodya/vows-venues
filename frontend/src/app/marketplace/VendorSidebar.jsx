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
  ClipboardList,
  LifeBuoy,
} from "lucide-react";
import apiInstance from "@/lib/api";
import { useMyVendor } from "./useMyVendor";

export default function VendorSidebar() {
  const router = useRouter();
  const { vendor: myVendor } = useMyVendor();

  const [notificationCount, setNotificationCount] = useState(0);

  const vendor = {
    name: myVendor?.name || "Vendor",
    verified: myVendor?.verified || false,
  };

  useEffect(() => {
    fetchNotifications();

    // Auto refresh every 10 seconds
    const interval = setInterval(() => {
      fetchNotifications();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  // Fetch notifications — the API already scopes this to the logged-in
  // vendor's own account, no client-side filtering needed.
  const fetchNotifications = async () => {
    try {
      const res = await apiInstance.get("/notifications/");
      const data = res.data;
      const unread = (data.results ?? data).filter((item) => item.is_read === false);
      setNotificationCount(unread.length);
    } catch (error) {
      console.log(error);
    }
  };

  const linkClass =
    "flex items-center gap-3 p-4 rounded-2xl transition-all duration-300 text-[#651D32] hover:text-white";

  return (
    <div
      className="w-72 h-screen text-[#2E2B2B] fixed left-0 top-0 flex flex-col shadow-2xl border-r overflow-hidden"
      style={{ background: "var(--bg-sidebar)", borderColor: "var(--border-gold)" }}
    >
      <div className="flex-1 min-h-0 overflow-y-auto">
        {/* Logo */}

        <div className="p-8 border-b" style={{ borderColor: "var(--border-gold)" }}>
          <h1 className="text-3xl font-bold text-[#2E2B2B]">
            Vows
            <span style={{ color: "var(--gold)" }}>&amp;</span>
            Venues
          </h1>

          <p className="text-sm vv-text-muted mt-2">Vendor Portal</p>
        </div>

        {/* Navigation */}

        <div className="mt-8 px-4 space-y-3 pb-4">
          <Link href="/marketplace/vendor-dashboard">
            <div className={linkClass} onMouseEnter={(e)=>{e.currentTarget.style.background="var(--pink-strong)"; e.currentTarget.style.color="#ffffff";}} onMouseLeave={(e)=>{e.currentTarget.style.background="transparent"; e.currentTarget.style.color="#651D32";}}>
              <LayoutDashboard size={22} />
              <span>Overview</span>
            </div>
          </Link>

          <Link href="/marketplace/vendor-dashboard/profile">
            <div className={linkClass} onMouseEnter={(e)=>{e.currentTarget.style.background="var(--pink-strong)"; e.currentTarget.style.color="#ffffff";}} onMouseLeave={(e)=>{e.currentTarget.style.background="transparent"; e.currentTarget.style.color="#651D32";}}>
              👤
              <span>Profile</span>
            </div>
          </Link>

          <Link href="/marketplace/vendor-dashboard/packages">
            <div className={linkClass} onMouseEnter={(e)=>{e.currentTarget.style.background="var(--pink-strong)"; e.currentTarget.style.color="#ffffff";}} onMouseLeave={(e)=>{e.currentTarget.style.background="transparent"; e.currentTarget.style.color="#651D32";}}>
              <Package size={22} />
              <span>Packages</span>
            </div>
          </Link>

          <Link href="/marketplace/vendor-dashboard/engagements">
            <div className={linkClass} onMouseEnter={(e)=>{e.currentTarget.style.background="var(--pink-strong)"; e.currentTarget.style.color="#ffffff";}} onMouseLeave={(e)=>{e.currentTarget.style.background="transparent"; e.currentTarget.style.color="#651D32";}}>
              <ClipboardList size={22} />
              <span>Engagements</span>
            </div>
          </Link>

          <Link href="/marketplace/vendor-dashboard/availability">
            <div className={linkClass} onMouseEnter={(e)=>{e.currentTarget.style.background="var(--pink-strong)"; e.currentTarget.style.color="#ffffff";}} onMouseLeave={(e)=>{e.currentTarget.style.background="transparent"; e.currentTarget.style.color="#651D32";}}>
              <CalendarDays size={22} />
              <span>Availability</span>
            </div>
          </Link>

          <Link href="/marketplace/vendor-dashboard/portfolio">
            <div className={linkClass} onMouseEnter={(e)=>{e.currentTarget.style.background="var(--pink-strong)"; e.currentTarget.style.color="#ffffff";}} onMouseLeave={(e)=>{e.currentTarget.style.background="transparent"; e.currentTarget.style.color="#651D32";}}>
              <Images size={22} />
              <span>Portfolio</span>
            </div>
          </Link>

          <Link href="/marketplace/vendor-dashboard/notifications">
            <div className={linkClass} onMouseEnter={(e)=>{e.currentTarget.style.background="var(--pink-strong)"; e.currentTarget.style.color="#ffffff";}} onMouseLeave={(e)=>{e.currentTarget.style.background="transparent"; e.currentTarget.style.color="#651D32";}}>
              <Bell size={22} />

              <span>Notifications</span>

              {notificationCount > 0 && (
                <span
                  className="ml-auto w-6 h-6 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center"
                >
                  {notificationCount}
                </span>
              )}
            </div>
          </Link>

          <Link href="/marketplace/vendor-dashboard/reviews">
            <div className={linkClass} onMouseEnter={(e)=>{e.currentTarget.style.background="var(--pink-strong)"; e.currentTarget.style.color="#ffffff";}} onMouseLeave={(e)=>{e.currentTarget.style.background="transparent"; e.currentTarget.style.color="#651D32";}}>
              ⭐
              <span>Reviews</span>
            </div>
          </Link>

          <Link href="/marketplace/vendor-dashboard/support">
            <div className={linkClass} onMouseEnter={(e)=>{e.currentTarget.style.background="var(--pink-strong)"; e.currentTarget.style.color="#ffffff";}} onMouseLeave={(e)=>{e.currentTarget.style.background="transparent"; e.currentTarget.style.color="#651D32";}}>
              <LifeBuoy size={22} />
              <span>Help / Support</span>
            </div>
          </Link>
        </div>
      </div>

      {/* Bottom */}

      <div className="p-5">
        <div
          className="rounded-2xl p-4 mb-4"
          style={{ background: "rgba(255,255,255,0.78)", border: "1px solid var(--border-gold)" }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center font-bold"
              style={{ background: "var(--pink-strong)", color: "#ffffff" }}
            >
              {vendor.name.charAt(0).toUpperCase()}
            </div>

            <div>
              <h3 className="font-semibold text-[#2E2B2B]">{vendor.name}</h3>

              <p className="text-sm vv-text-muted">
                {vendor.verified ? "Verified Vendor" : "Vendor"}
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
          className="w-full flex items-center justify-center gap-2 font-semibold py-3 rounded-2xl hover:scale-105 transition-all duration-300"
          style={{ background: "linear-gradient(120deg, #7A2740 0%, #651D32 55%, #4E1626 100%)", color: "#ffffff" }}
        >
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </div>
  );
}
