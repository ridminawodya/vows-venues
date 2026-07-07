"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutDashboard, PackageCheck, Bell, LogOut, ShieldCheck } from "lucide-react";

export default function AdminSidebar() {
  const router = useRouter();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    fetchPendingCount();
    const interval = setInterval(fetchPendingCount, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchPendingCount = async () => {
    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/packages/?status=pending"
      );
      if (!response.ok) return;
      const data = await response.json();
      const list = data.results ?? data;
      const pending = list.filter((p) => (p.status || "pending") === "pending");
      setPendingCount(pending.length);
    } catch (error) {
      console.log(error);
    }
  };

  const linkClass =
    "flex items-center gap-3 p-4 rounded-2xl transition-all duration-300 text-white/85 hover:text-[#1A0F2E]";

  return (
    <div
      className="w-72 h-screen text-white fixed left-0 top-0 flex flex-col justify-between shadow-2xl border-r"
      style={{ background: "var(--bg-primary-2)", borderColor: "var(--border-gold)" }}
    >
      <div>
        <div className="p-8 border-b flex items-center gap-3" style={{ borderColor: "var(--border-gold)" }}>
          <ShieldCheck size={28} style={{ color: "var(--gold)" }} />
          <div>
            <h1 className="text-xl font-bold text-white leading-tight">
              Vows<span style={{ color: "var(--gold)" }}>&amp;</span>Venues
            </h1>
            <p className="text-sm vv-text-muted">Admin Panel</p>
          </div>
        </div>

        <div className="mt-8 px-4 space-y-3">
          <Link href="/marketplace/admin">
            <div className={linkClass} onMouseEnter={(e)=>e.currentTarget.style.background="var(--gold)"} onMouseLeave={(e)=>e.currentTarget.style.background="transparent"}>
              <LayoutDashboard size={22} />
              <span>Dashboard</span>
            </div>
          </Link>

          <Link href="/marketplace/admin/packages">
            <div className={linkClass} onMouseEnter={(e)=>e.currentTarget.style.background="var(--gold)"} onMouseLeave={(e)=>e.currentTarget.style.background="transparent"}>
              <PackageCheck size={22} />
              <span>Package Approvals</span>
              {pendingCount > 0 && (
                <span className="ml-auto w-6 h-6 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center">
                  {pendingCount}
                </span>
              )}
            </div>
          </Link>

          <Link href="/marketplace/admin/notifications">
            <div className={linkClass} onMouseEnter={(e)=>e.currentTarget.style.background="var(--gold)"} onMouseLeave={(e)=>e.currentTarget.style.background="transparent"}>
              <Bell size={22} />
              <span>Notifications</span>
            </div>
          </Link>
        </div>
      </div>

      <div className="p-5">
        <button
          onClick={() => {
            const confirmLogout = window.confirm("Are you sure you want to logout?");
            if (confirmLogout) router.push("/");
          }}
          className="w-full flex items-center justify-center gap-2 font-semibold py-3 rounded-2xl hover:scale-105 transition-all duration-300"
          style={{ background: "var(--gold)", color: "#1A0F2E" }}
        >
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </div>
  );
}
