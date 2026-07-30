'use client';

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Clock,
  Heart,
  DollarSign,
  Users,
  Store,
  LogOut,
} from "lucide-react";

import { ViewType } from "../NavigationMenu";
import {
  BookingRecord,
} from "../reportsData";
import api from "@/lib/api";
import { useAuthStore } from "@/lib/auth";

const EMPTY_SUMMARY = {
  total_users: 0,
  total_bookings: 0,
  pending_bookings: 0,
  confirmed_bookings: 0,
  completed_bookings: 0,
  cancelled_bookings: 0,
  revenue: 0,
  customer_requests: 0,
  total_vendors: 0,
};

// ─── Status badge ────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    Confirmed: "bg-green-100 text-green-700",
    Pending: "bg-yellow-100 text-yellow-700",
    Completed: "bg-blue-100 text-blue-700",
    Cancelled: "bg-red-100 text-red-700",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${colors[status] ?? "bg-gray-100 text-gray-600"}`}>
      {status}
    </span>
  );
}

// ─── Recent activity (read-only — admin does not action anything here) ──────

function RecentBookingsPanel({ bookings }: { bookings: BookingRecord[] }) {
  return (
    <div className="space-y-3">
      {bookings.map((b) => (
        <div key={b.id} className="border border-[#651D32]/15 rounded-2xl p-4 bg-[#FCFBF7]">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-bold text-[#4E1626] truncate">{b.customerName}</p>
                <StatusBadge status={b.status} />
              </div>
              <p className="text-xs text-[#8A4258] mt-0.5">{b.vendorName} · {b.packageName}</p>
              <div className="flex gap-3 mt-1 text-xs text-[#8A4258] flex-wrap">
                <span>📅 {b.weddingDate}</span>
                <span>📍 {b.location}</span>
                <span>👥 {b.guestCount} guests</span>
              </div>
            </div>
            <p className="text-sm font-bold text-[#651D32] shrink-0">
              LKR {b.amount.toLocaleString()}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function AdminDashboard({
  onNavigate,
}: {
  onNavigate: (view: ViewType) => void;
}) {
  const router = useRouter();
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const [stats, setStats] = useState(EMPTY_SUMMARY);
  const [recentBookings, setRecentBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const handleLogout = () => {
    clearAuth();
    router.replace("/registration/login");
  };

  useEffect(() => {
    const loadStats = async () => {
      try {
        const [summaryRes, recentRes] = await Promise.all([
          api.get<any>("/engagements/admin/summary/"),
          api.get<any[]>("/engagements/admin/recent/"),
        ]);

        const s = summaryRes?.data ?? {};
        setStats({
          total_users: Number(s.registered_users ?? 0),
          total_bookings: Number(s.total_bookings ?? 0),
          pending_bookings: Number(s.pending_bookings ?? 0),
          confirmed_bookings: Number(s.confirmed_bookings ?? 0),
          completed_bookings: Number(s.completed_bookings ?? 0),
          cancelled_bookings: Number(s.cancelled_bookings ?? 0),
          revenue: Number(s.revenue_lkr ?? 0),
          customer_requests: Number(s.customer_requests ?? 0),
          total_vendors: Number(s.registered_vendors ?? 0),
        });

        // Real marketplace bookings — couples booking and paying for actual
        // vendor packages (see engagements.views._serialize_admin_booking).
        const recentRows = Array.isArray(recentRes?.data) ? recentRes.data : [];
        const mappedRecent: BookingRecord[] = recentRows.map((e: any) => ({
          id: Number(e.id),
          customerName: String(e.customer_name || "—"),
          vendorName: String(e.vendor_name || "Unassigned"),
          packageName: String(e.package_name || "—"),
          location: String(e.location || "—"),
          weddingDate: String(e.wedding_date || "—"),
          guestCount: Number(e.guest_count || 0),
          amount: Number(e.amount || 0),
          status: e.status as BookingRecord["status"],
          createdAt: String(e.updated_at || "").slice(0, 10),
        }));
        setRecentBookings(mappedRecent.slice(0, 6));
      } catch (error) {
        console.log("Failed to load admin dashboard stats:", error);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FCFBF7] via-[#F4F1EA] to-[#EAE4DD] p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-[#3A0E24]">Admin Command Center</h1>
          <p className="text-[#8A4258] mt-2">
            Platform overview — all report generation and documentation lives in the Reports Center.
          </p>
        </div>

        {/* Stats */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Pending Bookings", value: stats.pending_bookings, icon: <Clock className="text-[#C6A15B]" size={28} /> },
            { label: "Total Bookings", value: stats.total_bookings, icon: <BarChart3 className="text-[#C6A15B]" size={28} /> },
            { label: "Customer Requests", value: stats.customer_requests, icon: <Heart className="text-[#C6A15B]" size={28} /> },
            { label: "Revenue (LKR)", value: `${(stats.revenue / 1_000_000).toFixed(1)}M`, icon: <DollarSign className="text-[#C6A15B]" size={28} /> },
          ].map(({ label, value, icon }) => (
            <div key={label} className="bg-white/80 backdrop-blur-md p-5 rounded-3xl border border-[#651D32]/20 shadow-sm">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-[#8A4258] text-sm">{label}</p>
                  <h2 className="text-2xl font-bold text-[#3A0E24]">{loading ? "…" : value}</h2>
                </div>
                {icon}
              </div>
            </div>
          ))}
        </section>

        {/* Secondary stats row */}
        <section className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
          {[
            { label: "Registered Vendors", value: stats.total_vendors, icon: <Store className="text-[#C6A15B]" size={22} /> },
            { label: "Registered Users", value: stats.total_users, icon: <Users className="text-[#C6A15B]" size={22} /> },
            { label: "Confirmed Bookings", value: stats.confirmed_bookings, icon: <BarChart3 className="text-[#C6A15B]" size={22} /> },
          ].map(({ label, value, icon }) => (
            <div key={label} className="bg-white/60 backdrop-blur-md p-4 rounded-2xl border border-[#651D32]/10 flex items-center justify-between">
              <div>
                <p className="text-[#8A4258] text-xs">{label}</p>
                <h3 className="text-lg font-bold text-[#3A0E24]">{loading ? "…" : value}</h3>
              </div>
              {icon}
            </div>
          ))}
        </section>

        {/* Recent activity — read only */}
        <section className="bg-white/80 backdrop-blur-md p-6 rounded-3xl border border-[#651D32]/20 shadow-sm">
          <h2 className="text-[#4E1626] text-xl font-bold flex items-center gap-2 mb-5">
            <BarChart3 className="text-[#C6A15B]" />
            Recent Booking Activity
          </h2>
          <RecentBookingsPanel bookings={recentBookings} />
          <p className="text-xs text-[#8A4258]/70 mt-4">
            This is a read-only summary. For detailed breakdowns, filters, and downloadable
            documentation, use the Reports Center.
          </p>
        </section>

        {/* Reports CTA */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 border border-[#651D32]/30 text-[#651D32] px-5 py-3 rounded-2xl font-semibold hover:bg-white/60 transition-all"
            title="Sign out"
          >
            <LogOut size={16} />
            Log Out
          </button>
          <div className="flex flex-wrap gap-3">
          <button
            onClick={() => onNavigate("categories")}
            className="border border-[#651D32]/30 text-[#651D32] px-6 py-3 rounded-2xl font-semibold hover:bg-white/60 transition-all"
          >
            Manage Vendor Categories
          </button>
          <button
            onClick={() => onNavigate("vendor-portal")}
            className="border border-[#651D32]/30 text-[#651D32] px-6 py-3 rounded-2xl font-semibold hover:bg-white/60 transition-all"
          >
            Open Vendor Portal
          </button>
          <button
            onClick={() => onNavigate("preferences")}
            className="border border-[#651D32]/30 text-[#651D32] px-6 py-3 rounded-2xl font-semibold hover:bg-white/60 transition-all"
          >
            Manage Wedding Preferences
          </button>
          <button
            onClick={() => onNavigate("reports")}
            className="bg-gradient-to-r from-[#651D32] to-[#C6A15B] text-[#3A0E24] px-8 py-3 rounded-2xl font-semibold hover:brightness-110 transition-all"
          >
            View Analytics Reports →
          </button>
          </div>
        </div>
      </div>
    </div>
  );
}
