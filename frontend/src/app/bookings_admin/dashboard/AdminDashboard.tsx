'use client';

import { useEffect, useState } from "react";
import {
  BarChart3,
  Clock,
  Heart,
  DollarSign,
  FileText,
  Users,
  Store,
  ArrowRight,
} from "lucide-react";

import { ViewType } from "../NavigationMenu";
import {
  BookingRecord,
} from "../reportsData";
import api from "@/lib/api";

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

const toBookingStatus = (status?: string): BookingRecord["status"] => {
  if (!status) return "Pending";
  const s = status.toLowerCase();
  if (s === "assigned") return "Confirmed";
  if (s === "matched") return "Completed";
  if (s === "cancelled" || s === "rejected") return "Cancelled";
  return "Pending";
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
  const [stats, setStats] = useState(EMPTY_SUMMARY);
  const [recentBookings, setRecentBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const [dashboardRes, customersRes, packagesRes, usersRes] = await Promise.all([
          api.get<any>("/dashboard/"),
          api.get<any>("/customers/"),
          api.get<any>("/packages/"),
          api.get<any>("/auth/all-users/"),
        ]);

        const dashboardData = dashboardRes?.data ?? {};
        const customerPayload = customersRes?.data ?? {};
        const packagePayload = packagesRes?.data ?? {};
        const userPayload = usersRes?.data ?? [];

        const customerRows = Array.isArray(customerPayload?.customers) ? customerPayload.customers : [];
        const packageRows = Array.isArray(packagePayload?.packages) ? packagePayload.packages : [];
        const userRows = Array.isArray(userPayload) ? userPayload : [];

        const packageById = new Map<number, any>();
        const packageByName = new Map<string, any>();
        packageRows.forEach((p: any) => {
          packageById.set(Number(p.id), p);
          packageByName.set(String(p.package_name || "").trim().toLowerCase(), p);
        });

        const mappedBookings: BookingRecord[] = customerRows.map((c: any) => {
          const pkg = (c.assigned_package_id && packageById.get(Number(c.assigned_package_id)))
            || packageByName.get(String(c.assigned_package || "").trim().toLowerCase());
          const amount = Number(pkg?.price ?? c.budget ?? 0);
          return {
            id: Number(c.id),
            customerName: String(c.full_name || "—"),
            vendorName: String(pkg?.vendor_name || "Unassigned"),
            packageName: String(c.assigned_package || pkg?.package_name || "—"),
            location: String(c.location || "—"),
            weddingDate: String(c.wedding_date || "—"),
            guestCount: Number(c.guest_count || 0),
            amount,
            status: toBookingStatus(c.status),
            createdAt: String(c.submitted_at || c.wedding_date || "").slice(0, 10),
          };
        });

        const pending = mappedBookings.filter((b) => b.status === "Pending").length;
        const confirmed = mappedBookings.filter((b) => b.status === "Confirmed").length;
        const completed = mappedBookings.filter((b) => b.status === "Completed").length;
        const cancelled = mappedBookings.filter((b) => b.status === "Cancelled").length;
        const revenue = mappedBookings
          .filter((b) => b.status === "Confirmed" || b.status === "Completed")
          .reduce((sum, b) => sum + b.amount, 0);

        setStats({
          total_users: Number(dashboardData?.total_users ?? userRows.length),
          total_bookings: Number(dashboardData?.total_bookings ?? mappedBookings.length),
          pending_bookings: Number(dashboardData?.pending_bookings ?? pending),
          confirmed_bookings: Number(dashboardData?.confirmed_bookings ?? confirmed),
          completed_bookings: completed,
          cancelled_bookings: cancelled,
          revenue,
          customer_requests: mappedBookings.length,
          total_vendors: Number(dashboardData?.total_vendors ?? packageRows.length),
        });

        const sortedRecent = [...mappedBookings]
          .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
          .slice(0, 6);
        setRecentBookings(sortedRecent);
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
        <div className="mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold text-[#3A0E24]">Admin Command Center</h1>
            <p className="text-[#8A4258] mt-2">
              Platform overview — all report generation and documentation lives in the Reports Center.
            </p>
          </div>
          <button
            onClick={() => onNavigate("reports")}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-[#651D32] to-[#C6A15B] text-[#3A0E24] px-6 py-3 rounded-2xl font-semibold hover:brightness-110 transition-all shrink-0"
          >
            <FileText size={18} />
            Open Reports Center
            <ArrowRight size={16} />
          </button>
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
        <div className="mt-8 flex flex-wrap justify-end gap-3">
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
  );
}
