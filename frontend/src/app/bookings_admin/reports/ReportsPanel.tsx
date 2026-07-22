'use client';

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  DollarSign,
  Download,
  Calendar,
  Users,
  Store,
  ClipboardList,
  FileText,
  History,
} from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Bar,
  Line,
  PieChart,
  Pie,
  Cell,
  BarChart,
} from "recharts";

import jsPDF from "jspdf";

import api from "@/lib/api";

import { ViewType } from "../NavigationMenu";
import {
  BookingRecord,
  VendorRecord,
  CustomerRecord,
  MonthlyRevenue,
} from "../reportsData";

type ReportTab = "overview" | "revenue" | "bookings" | "vendors" | "customers";

const TABS: { key: ReportTab; label: string; icon: ReactNode }[] = [
  { key: "overview", label: "Overview", icon: <FileText size={15} /> },
  { key: "revenue", label: "Revenue", icon: <DollarSign size={15} /> },
  { key: "bookings", label: "Bookings", icon: <Calendar size={15} /> },
  { key: "vendors", label: "Vendors", icon: <Store size={15} /> },
  { key: "customers", label: "Customers", icon: <Users size={15} /> },
];

interface GeneratedReportLogEntry {
  id: number;
  type: ReportTab;
  label: string;
  fileName: string;
  generatedAt: string;
  generatedBy: string;
}

const HISTORY_KEY = "vv_admin_generated_reports";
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

export default function ReportsPanel({
  onNavigate,
}: {
  onNavigate: (view: ViewType) => void;
}) {
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [bookingsData, setBookingsData] = useState<BookingRecord[]>([]);
  const [vendorsData, setVendorsData] = useState<VendorRecord[]>([]);
  const [customersData, setCustomersData] = useState<CustomerRecord[]>([]);
  const [monthlyRevenueData, setMonthlyRevenueData] = useState<MonthlyRevenue[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ReportTab>("overview");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [history, setHistory] = useState<GeneratedReportLogEntry[]>([]);

  // ── Load platform datasets from connected DB endpoints ──
  useEffect(() => {
    const loadReport = async () => {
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

        const mappedCustomers: CustomerRecord[] = mappedBookings.map((b) => ({
          id: b.id,
          fullName: b.customerName,
          email: String(customerRows.find((c: any) => Number(c.id) === b.id)?.email || "—"),
          phone: String(customerRows.find((c: any) => Number(c.id) === b.id)?.phone || "—"),
          location: b.location,
          requestsSubmitted: 1,
          totalSpend: b.amount,
          joinedDate: b.createdAt || "—",
        }));

        const vendorMap = new Map<string, VendorRecord>();
        mappedBookings.forEach((b) => {
          if (b.vendorName === "Unassigned") return;
          const existing = vendorMap.get(b.vendorName);
          if (!existing) {
            const pkg = packageByName.get(String(b.packageName || "").trim().toLowerCase());
            vendorMap.set(b.vendorName, {
              id: vendorMap.size + 1,
              vendorName: b.vendorName,
              category: "Wedding Services",
              location: String(pkg?.location || b.location || "Sri Lanka"),
              totalBookings: 1,
              totalRevenue: b.amount,
              rating: Number(pkg?.rating || 0),
              joinedDate: b.createdAt || "—",
            });
            return;
          }
          existing.totalBookings += 1;
          existing.totalRevenue += b.amount;
        });
        const mappedVendors = Array.from(vendorMap.values()).sort((a, b) => b.totalRevenue - a.totalRevenue);

        const monthBucket = new Map<string, { month: string; revenue: number; bookings: number; sort: number }>();
        mappedBookings.forEach((b) => {
          if (!b.createdAt || b.vendorName === "Unassigned") return;
          const d = new Date(b.createdAt);
          if (Number.isNaN(d.getTime())) return;
          const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
          const label = d.toLocaleString("en-US", { month: "short", year: "numeric" });
          const sort = d.getFullYear() * 100 + (d.getMonth() + 1);
          const prev = monthBucket.get(key) || { month: label, revenue: 0, bookings: 0, sort };
          prev.revenue += b.amount;
          prev.bookings += 1;
          monthBucket.set(key, prev);
        });
        const mappedMonthly: MonthlyRevenue[] = Array.from(monthBucket.values())
          .sort((a, b) => a.sort - b.sort)
          .map(({ month, revenue, bookings }) => ({ month, revenue, bookings }));

        const pending = mappedBookings.filter((b) => b.status === "Pending").length;
        const confirmed = mappedBookings.filter((b) => b.status === "Confirmed").length;
        const completed = mappedBookings.filter((b) => b.status === "Completed").length;
        const cancelled = mappedBookings.filter((b) => b.status === "Cancelled").length;
        const revenue = mappedBookings
          .filter((b) => b.status === "Confirmed" || b.status === "Completed")
          .reduce((sum, b) => sum + b.amount, 0);

        setBookingsData(mappedBookings);
        setCustomersData(mappedCustomers);
        setVendorsData(mappedVendors);
        setMonthlyRevenueData(mappedMonthly);
        setSummary({
          total_users: Number(dashboardData?.total_users ?? userRows.length),
          total_bookings: Number(dashboardData?.total_bookings ?? mappedBookings.length),
          pending_bookings: Number(dashboardData?.pending_bookings ?? pending),
          confirmed_bookings: Number(dashboardData?.confirmed_bookings ?? confirmed),
          completed_bookings: completed,
          cancelled_bookings: cancelled,
          revenue,
          customer_requests: mappedCustomers.length,
          total_vendors: mappedVendors.length,
        });
      } catch (error) {
        console.log("Failed to load live report datasets:", error);
      } finally {
        setLoading(false);
      }
    };
    loadReport();
  }, []);

  // ── Load report generation history (documentation trail) ──
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem(HISTORY_KEY);
      if (stored) setHistory(JSON.parse(stored));
    } catch {
      setHistory([]);
    }
  }, []);

  const persistHistory = (entries: GeneratedReportLogEntry[]) => {
    setHistory(entries);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
    }
  };

  // ── Date-filtered bookings (used by Bookings / Revenue tabs) ──
  const filteredBookings: BookingRecord[] = useMemo(() => {
    return bookingsData.filter((b) => {
      if (dateFrom && b.createdAt < dateFrom) return false;
      if (dateTo && b.createdAt > dateTo) return false;
      return true;
    });
  }, [bookingsData, dateFrom, dateTo]);

  // ─────────────────────────── PDF generation ───────────────────────────

  const addReportHeader = (doc: jsPDF, title: string) => {
    doc.setFontSize(20);
    doc.text("Vows & Venues", 20, 20);
    doc.setFontSize(14);
    doc.text(title, 20, 30);
    doc.setFontSize(10);
    doc.setTextColor(120);
    doc.text(`Generated: ${new Date().toLocaleString()} · By: Admin`, 20, 37);
    if (dateFrom || dateTo) {
      doc.text(`Date range: ${dateFrom || "—"} to ${dateTo || "—"}`, 20, 43);
    }
    doc.setTextColor(0);
    doc.setLineWidth(0.5);
    doc.line(20, 47, 190, 47);
  };

  const addTable = (doc: jsPDF, startY: number, headers: string[], rows: (string | number)[][]) => {
    const colWidth = 170 / headers.length;
    let y = startY;

    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    headers.forEach((h, i) => doc.text(String(h), 20 + i * colWidth, y));
    y += 5;
    doc.setLineWidth(0.2);
    doc.line(20, y - 3, 190, y - 3);
    doc.setFont("helvetica", "normal");

    rows.forEach((row) => {
      if (y > 280) {
        doc.addPage();
        y = 20;
      }
      row.forEach((cell, i) => {
        const text = String(cell);
        doc.text(text.length > 22 ? text.slice(0, 20) + "…" : text, 20 + i * colWidth, y);
      });
      y += 7;
    });

    return y;
  };

  const logGeneratedReport = (type: ReportTab, label: string, fileName: string) => {
    const entry: GeneratedReportLogEntry = {
      id: Date.now(),
      type,
      label,
      fileName,
      generatedAt: new Date().toLocaleString(),
      generatedBy: "Admin",
    };
    persistHistory([entry, ...history].slice(0, 25));
  };

  const generateOverviewPDF = () => {
    const doc = new jsPDF();
    addReportHeader(doc, "Performance Overview Report");

    let y = 60;
    doc.setFontSize(12);
    const lines = [
      `Total Revenue: LKR ${summary.revenue.toLocaleString()}`,
      `Total Users: ${summary.total_users}`,
      `Total Vendors: ${summary.total_vendors}`,
      `Total Bookings: ${summary.total_bookings}`,
      `Pending Bookings: ${summary.pending_bookings}`,
      `Confirmed Bookings: ${summary.confirmed_bookings}`,
      `Completed Bookings: ${summary.completed_bookings}`,
      `Cancelled Bookings: ${summary.cancelled_bookings}`,
      `Customer Requests: ${summary.customer_requests}`,
    ];
    lines.forEach((line) => {
      doc.text(line, 20, y);
      y += 10;
    });

    y += 5;
    doc.setFontSize(13);
    doc.text("Monthly Revenue Trend", 20, y);
    y += 8;
    y = addTable(
      doc,
      y,
      ["Month", "Revenue (LKR)", "Bookings"],
      monthlyRevenueData.map((m) => [m.month, m.revenue.toLocaleString(), m.bookings])
    );

    const fileName = `VowsVenues_Overview_Report_${Date.now()}.pdf`;
    doc.save(fileName);
    logGeneratedReport("overview", "Performance Overview", fileName);
  };

  const generateRevenuePDF = () => {
    const doc = new jsPDF();
    addReportHeader(doc, "Revenue Report");
    let y = 60;
    doc.setFontSize(12);
    doc.text(`Total Revenue: LKR ${summary.revenue.toLocaleString()}`, 20, y);
    y += 12;
    y = addTable(
      doc,
      y,
      ["Month", "Revenue (LKR)", "Bookings"],
      monthlyRevenueData.map((m) => [m.month, m.revenue.toLocaleString(), m.bookings])
    );

    const fileName = `VowsVenues_Revenue_Report_${Date.now()}.pdf`;
    doc.save(fileName);
    logGeneratedReport("revenue", "Revenue Report", fileName);
  };

  const generateBookingsPDF = () => {
    const doc = new jsPDF();
    addReportHeader(doc, "Bookings Report");
    let y = 60;
    y = addTable(
      doc,
      y,
      ["Customer", "Vendor", "Location", "Date", "Amount", "Status"],
      filteredBookings.map((b) => [b.customerName, b.vendorName, b.location, b.weddingDate, b.amount.toLocaleString(), b.status])
    );

    const fileName = `VowsVenues_Bookings_Report_${Date.now()}.pdf`;
    doc.save(fileName);
    logGeneratedReport("bookings", "Bookings Report", fileName);
  };

  const generateVendorsPDF = () => {
    const doc = new jsPDF();
    addReportHeader(doc, "Vendor Performance Report");
    let y = 60;
    y = addTable(
      doc,
      y,
      ["Vendor", "Category", "Location", "Bookings", "Revenue", "Rating"],
      vendorsData.map((v) => [v.vendorName, v.category, v.location, v.totalBookings, v.totalRevenue.toLocaleString(), v.rating])
    );

    const fileName = `VowsVenues_Vendor_Report_${Date.now()}.pdf`;
    doc.save(fileName);
    logGeneratedReport("vendors", "Vendor Performance Report", fileName);
  };

  const generateCustomersPDF = () => {
    const doc = new jsPDF();
    addReportHeader(doc, "Customer Requests Report");
    let y = 60;
    y = addTable(
      doc,
      y,
      ["Name", "Email", "Location", "Requests", "Total Spend"],
      customersData.map((c) => [c.fullName, c.email, c.location, c.requestsSubmitted, c.totalSpend.toLocaleString()])
    );

    const fileName = `VowsVenues_Customer_Report_${Date.now()}.pdf`;
    doc.save(fileName);
    logGeneratedReport("customers", "Customer Requests Report", fileName);
  };

  const generateActiveReport = () => {
    switch (activeTab) {
      case "overview": return generateOverviewPDF();
      case "revenue": return generateRevenuePDF();
      case "bookings": return generateBookingsPDF();
      case "vendors": return generateVendorsPDF();
      case "customers": return generateCustomersPDF();
    }
  };

  const monthlyTrendData = useMemo(
    () => monthlyRevenueData.map((m) => ({
      ...m,
      revenueLkr: Number((m.revenue / 1_000_000).toFixed(2)),
    })),
    [monthlyRevenueData]
  );

  const bookingStatusData = useMemo(
    () => [
      { name: "Confirmed", value: summary.confirmed_bookings, color: "#651D32" },
      { name: "Pending", value: summary.pending_bookings, color: "#f59e0b" },
      { name: "Completed", value: summary.completed_bookings, color: "#10b981" },
      { name: "Cancelled", value: summary.cancelled_bookings, color: "#5C554D" },
    ],
    [
      summary.confirmed_bookings,
      summary.pending_bookings,
      summary.completed_bookings,
      summary.cancelled_bookings,
    ]
  );

  const vendorRevenueData = useMemo(
    () => vendorsData
      .map((v) => ({
        name: v.vendorName.length > 18 ? `${v.vendorName.slice(0, 16)}…` : v.vendorName,
        revenueM: Number((v.totalRevenue / 1_000_000).toFixed(2)),
      }))
      .sort((a, b) => b.revenueM - a.revenueM),
    [vendorsData]
  );

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-4xl font-bold text-[#4E1626]">Reports Center</h1>
          <p className="text-gray-500 mt-1">
            All report generation and documentation for the platform — generate, review, and download.
          </p>
        </div>
        <button
          onClick={() => onNavigate("admin")}
          className="text-gray-500 hover:text-red-900 text-sm font-semibold"
        >
          ← Back to Dashboard
        </button>
      </div>

      {/* KPI summary */}
      <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Revenue", value: `LKR ${summary.revenue.toLocaleString()}`, icon: <DollarSign className="text-[#991B1B]" /> },
          { label: "Users", value: summary.total_users, icon: <Users className="text-[#991B1B]" /> },
          { label: "Bookings", value: summary.total_bookings, icon: <Calendar className="text-[#991B1B]" /> },
          { label: "Vendors", value: summary.total_vendors, icon: <Store className="text-[#991B1B]" /> },
        ].map(({ label, value, icon }) => (
          <div key={label} className="bg-white p-5 rounded-3xl border shadow-sm">
            <div className="flex items-center gap-3">
              {icon}
              <div>
                <p className="text-gray-500 text-sm">{label}</p>
                <h2 className="text-xl font-bold">{loading ? "…" : value}</h2>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Tabs */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition-all ${
              activeTab === tab.key
                ? "bg-gradient-to-r from-[#8A4258] to-[#C6A15B] text-[#2E2B2B] border-transparent"
                : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Date filter — applies to Bookings & Revenue tabs */}
      {(activeTab === "bookings" || activeTab === "revenue") && (
        <div className="flex flex-wrap items-end gap-3 mb-4 bg-white border rounded-2xl p-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="border rounded-lg px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="border rounded-lg px-3 py-1.5 text-sm"
            />
          </div>
          {(dateFrom || dateTo) && (
            <button
              onClick={() => { setDateFrom(""); setDateTo(""); }}
              className="text-xs font-semibold text-gray-600 hover:text-gray-600"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* Report content */}
      <div className="bg-white border rounded-3xl p-6 shadow-sm mb-6">
        {activeTab === "overview" && (
          <div>
            <h3 className="text-lg font-bold text-[#4E1626] mb-4 flex items-center gap-2">
              <ClipboardList size={18} /> Monthly Revenue Trend
            </h3>
            <div className="grid grid-cols-1 xl:grid-cols-5 gap-5 mb-2">
              <div className="xl:col-span-3 h-[260px] rounded-2xl border border-[#F4F1EA] bg-[#FCFBF7] p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={monthlyTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F4F1EA" />
                    <XAxis dataKey="month" tick={{ fill: "#5C554D", fontSize: 11 }} />
                    <YAxis yAxisId="left" tick={{ fill: "#5C554D", fontSize: 11 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fill: "#5C554D", fontSize: 11 }} />
                    <Tooltip
                      formatter={(value: number, name: string) =>
                        name === "Revenue (LKR)"
                          ? [`LKR ${(value * 1_000_000).toLocaleString()}`, name]
                          : [value, name]
                      }
                      contentStyle={{ borderRadius: 12, borderColor: "#F4F1EA" }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar yAxisId="left" dataKey="revenueLkr" name="Revenue (LKR)" fill="#651D32" radius={[8, 8, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="bookings" name="Bookings" stroke="#651D32" strokeWidth={2.5} dot={{ r: 3 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div className="xl:col-span-2 h-[260px] rounded-2xl border border-[#F4F1EA] bg-[#FCFBF7] p-3">
                <p className="text-sm font-semibold text-[#4E1626] mb-2">Booking Status Split</p>
                <ResponsiveContainer width="100%" height="92%">
                  <PieChart>
                    <Tooltip formatter={(value: number) => value.toLocaleString()} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Pie
                      data={bookingStatusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="46%"
                      outerRadius={78}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {bookingStatusData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <p className="text-xs text-gray-600 mt-2">
              Revenue bars and booking line are shown together. Full breakdown remains in Revenue and Bookings tabs.
            </p>
          </div>
        )}

        {activeTab === "revenue" && (
          <div className="overflow-x-auto">
            <h3 className="text-lg font-bold text-[#4E1626] mb-4">Revenue by Month</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-600 text-xs uppercase border-b">
                  <th className="pb-2">Month</th>
                  <th className="pb-2">Revenue (LKR)</th>
                  <th className="pb-2">Bookings</th>
                </tr>
              </thead>
              <tbody>
                {monthlyRevenueData.map((m) => (
                  <tr key={m.month} className="border-b last:border-0">
                    <td className="py-2 font-semibold text-[#4E1626]">{m.month}</td>
                    <td className="py-2">LKR {m.revenue.toLocaleString()}</td>
                    <td className="py-2">{m.bookings}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "bookings" && (
          <div className="overflow-x-auto">
            <h3 className="text-lg font-bold text-[#4E1626] mb-4">
              Bookings {(dateFrom || dateTo) && <span className="text-xs text-gray-600 font-normal">(filtered)</span>}
            </h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-600 text-xs uppercase border-b">
                  <th className="pb-2">Customer</th>
                  <th className="pb-2">Vendor</th>
                  <th className="pb-2">Location</th>
                  <th className="pb-2">Date</th>
                  <th className="pb-2">Amount</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((b) => (
                  <tr key={b.id} className="border-b last:border-0">
                    <td className="py-2 font-semibold text-[#4E1626]">{b.customerName}</td>
                    <td className="py-2">{b.vendorName}</td>
                    <td className="py-2">{b.location}</td>
                    <td className="py-2">{b.weddingDate}</td>
                    <td className="py-2">LKR {b.amount.toLocaleString()}</td>
                    <td className="py-2">{b.status}</td>
                  </tr>
                ))}
                {filteredBookings.length === 0 && (
                  <tr><td colSpan={6} className="py-6 text-center text-gray-600">No bookings in this range.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "vendors" && (
          <div className="space-y-5">
            <div>
              <h3 className="text-lg font-bold text-[#4E1626] mb-3">Top Vendors by Revenue</h3>
              <div className="h-[250px] rounded-2xl border border-[#F4F1EA] bg-[#FCFBF7] p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={vendorRevenueData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F4F1EA" />
                    <XAxis dataKey="name" tick={{ fill: "#5C554D", fontSize: 11 }} />
                    <YAxis tick={{ fill: "#5C554D", fontSize: 11 }} />
                    <Tooltip formatter={(value: number) => `LKR ${(value * 1_000_000).toLocaleString()}`} />
                    <Bar dataKey="revenueM" name="Revenue (LKR)" fill="#4E1626" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="overflow-x-auto">
              <h3 className="text-lg font-bold text-[#4E1626] mb-4">Vendor Performance</h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-600 text-xs uppercase border-b">
                    <th className="pb-2">Vendor</th>
                    <th className="pb-2">Category</th>
                    <th className="pb-2">Location</th>
                    <th className="pb-2">Bookings</th>
                    <th className="pb-2">Revenue</th>
                    <th className="pb-2">Rating</th>
                  </tr>
                </thead>
                <tbody>
                  {vendorsData.map((v) => (
                    <tr key={v.id} className="border-b last:border-0">
                      <td className="py-2 font-semibold text-[#4E1626]">{v.vendorName}</td>
                      <td className="py-2">{v.category}</td>
                      <td className="py-2">{v.location}</td>
                      <td className="py-2">{v.totalBookings}</td>
                      <td className="py-2">LKR {v.totalRevenue.toLocaleString()}</td>
                      <td className="py-2">⭐ {v.rating}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "customers" && (
          <div className="overflow-x-auto">
            <h3 className="text-lg font-bold text-[#4E1626] mb-4">Customer Requests</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-600 text-xs uppercase border-b">
                  <th className="pb-2">Name</th>
                  <th className="pb-2">Contact</th>
                  <th className="pb-2">Location</th>
                  <th className="pb-2">Requests</th>
                  <th className="pb-2">Total Spend</th>
                </tr>
              </thead>
              <tbody>
                {customersData.map((c) => (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="py-2 font-semibold text-[#4E1626]">{c.fullName}</td>
                    <td className="py-2">{c.email} · {c.phone}</td>
                    <td className="py-2">{c.location}</td>
                    <td className="py-2">{c.requestsSubmitted}</td>
                    <td className="py-2">LKR {c.totalSpend.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <button
        onClick={generateActiveReport}
        className="flex items-center gap-2 bg-red-900 text-white px-6 py-3 rounded-xl font-semibold hover:bg-red-800 transition-colors mb-8"
      >
        <Download size={20} />
        Generate &amp; Download {TABS.find((t) => t.key === activeTab)?.label} PDF
      </button>

      {/* Documentation trail — every generated report is logged here */}
      <section className="bg-white border rounded-3xl p-6 shadow-sm">
        <h3 className="text-lg font-bold text-[#4E1626] mb-4 flex items-center gap-2">
          <History size={18} /> Report Generation History
        </h3>
        {history.length === 0 ? (
          <p className="text-sm text-gray-600">No reports generated yet this session. Generated PDFs are logged here for documentation purposes.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-600 text-xs uppercase border-b">
                  <th className="pb-2">Report</th>
                  <th className="pb-2">File</th>
                  <th className="pb-2">Generated At</th>
                  <th className="pb-2">By</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} className="border-b last:border-0">
                    <td className="py-2 font-semibold text-[#4E1626]">{h.label}</td>
                    <td className="py-2 text-gray-500">{h.fileName}</td>
                    <td className="py-2">{h.generatedAt}</td>
                    <td className="py-2">{h.generatedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
