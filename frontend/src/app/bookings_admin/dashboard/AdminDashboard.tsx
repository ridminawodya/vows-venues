'use client';
// Change this to match your backend's "api/" prefix
const API_BASE = "http://127.0.0.1:8000/api";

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
  DUMMY_SUMMARY,
  DUMMY_BOOKINGS,
  BookingRecord,
} from "../reportsData";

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

function RecentBookingsPanel() {
  const bookings: BookingRecord[] = [...DUMMY_BOOKINGS]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, 6);

  return (
    <div className="space-y-3">
      {bookings.map((b) => (
        <div key={b.id} className="border border-[#C5A059]/15 rounded-2xl p-4 bg-[#FDFBF7]">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-bold text-[#3B0764] truncate">{b.customerName}</p>
                <StatusBadge status={b.status} />
              </div>
              <p className="text-xs text-gray-500 mt-0.5">{b.vendorName} · {b.packageName}</p>
              <div className="flex gap-3 mt-1 text-xs text-gray-600 flex-wrap">
                <span>📅 {b.weddingDate}</span>
                <span>📍 {b.location}</span>
                <span>👥 {b.guestCount} guests</span>
              </div>
            </div>
            <p className="text-sm font-bold text-[#6B21A8] shrink-0">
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
  const [stats, setStats] = useState(DUMMY_SUMMARY);
  const [loading, setLoading] = useState(true);

  // Try the real backend first; fall back to the seeded dummy summary
  // (reportsData.ts) so the dashboard is always fully populated.
  useEffect(() => {
    const loadStats = async () => {
      try {
        const res = await fetch(`${API_BASE}/dashboard/`);
        if (!res.ok) throw new Error("Request failed");
        const data = await res.json();
        setStats((prev) => ({ ...prev, ...data }));
      } catch (error) {
        console.log("Falling back to dummy dashboard stats:", error);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f0620] via-[#170a2e] to-[#1e0f38] p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold text-[#ceb8df]">Admin Command Center</h1>
            <p className="text-white/50 mt-2">
              Platform overview — all report generation and documentation lives in the Reports Center.
            </p>
          </div>
          <button
            onClick={() => onNavigate("reports")}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-[#8b5cf6] to-[#D4AF37] text-[#0F051A] px-6 py-3 rounded-2xl font-semibold hover:brightness-110 transition-all shrink-0"
          >
            <FileText size={18} />
            Open Reports Center
            <ArrowRight size={16} />
          </button>
        </div>

        {/* Stats */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Pending Bookings", value: stats.pending_bookings, icon: <Clock className="text-[#D4AF37]" size={28} /> },
            { label: "Total Bookings", value: stats.total_bookings, icon: <BarChart3 className="text-[#D4AF37]" size={28} /> },
            { label: "Customer Requests", value: stats.customer_requests, icon: <Heart className="text-[#D4AF37]" size={28} /> },
            { label: "Revenue (LKR)", value: `${(stats.revenue / 1_000_000).toFixed(1)}M`, icon: <DollarSign className="text-[#D4AF37]" size={28} /> },
          ].map(({ label, value, icon }) => (
            <div key={label} className="bg-[#1e0f38]/70 backdrop-blur-md p-5 rounded-3xl border border-[#C5A059]/20 shadow-sm">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-white/50 text-sm">{label}</p>
                  <h2 className="text-2xl font-bold text-[#f2e9d8]">{loading ? "…" : value}</h2>
                </div>
                {icon}
              </div>
            </div>
          ))}
        </section>

        {/* Secondary stats row */}
        <section className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
          {[
            { label: "Registered Vendors", value: stats.total_vendors, icon: <Store className="text-[#D4AF37]" size={22} /> },
            { label: "Registered Users", value: stats.total_users, icon: <Users className="text-[#D4AF37]" size={22} /> },
            { label: "Confirmed Bookings", value: stats.confirmed_bookings, icon: <BarChart3 className="text-[#D4AF37]" size={22} /> },
          ].map(({ label, value, icon }) => (
            <div key={label} className="bg-[#1e0f38]/50 backdrop-blur-md p-4 rounded-2xl border border-[#C5A059]/10 flex items-center justify-between">
              <div>
                <p className="text-white/50 text-xs">{label}</p>
                <h3 className="text-lg font-bold text-[#f2e9d8]">{loading ? "…" : value}</h3>
              </div>
              {icon}
            </div>
          ))}
        </section>

        {/* Recent activity — read only */}
        <section className="bg-[#1e0f38]/70 backdrop-blur-md p-6 rounded-3xl border border-[#C5A059]/20 shadow-sm">
          <h2 className="text-[#dfc07a] text-xl font-bold flex items-center gap-2 mb-5">
            <BarChart3 className="text-[#D4AF37]" />
            Recent Booking Activity
          </h2>
          <RecentBookingsPanel />
          <p className="text-xs text-white/30 mt-4">
            This is a read-only summary. For detailed breakdowns, filters, and downloadable
            documentation, use the Reports Center.
          </p>
        </section>

        {/* Reports CTA */}
        <div className="mt-8 flex justify-end">
          <button
            onClick={() => onNavigate("reports")}
            className="bg-gradient-to-r from-[#8b5cf6] to-[#D4AF37] text-[#0F051A] px-8 py-3 rounded-2xl font-semibold hover:brightness-110 transition-all"
          >
            View Analytics Reports →
          </button>
        </div>
      </div>
    </div>
  );
}
