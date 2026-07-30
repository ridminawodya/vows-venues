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
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Bar,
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

// Compact currency formatting for axis ticks/tooltips (e.g. "LKR 95K",
// "LKR 1.2M") — avoids the old fixed "divide by 1,000,000" approach, which
// produced unreadable ticks like "0.10" while revenue is still small.
const compactLkr = new Intl.NumberFormat("en-LK", { notation: "compact", maximumFractionDigits: 1 });
const formatLkr = (value: number) => `LKR ${compactLkr.format(value)}`;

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
  const [dailyTrend, setDailyTrend] = useState<{ date: string; label: string; revenue: number; bookings: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ReportTab>("overview");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [history, setHistory] = useState<GeneratedReportLogEntry[]>([]);

  // ── Load platform datasets from connected DB endpoints ──
  // Real Engagement data — couples actually booking and paying vendor
  // packages — not the legacy pre-match CustomerRequirement form, which
  // never lines up with a real vendor, price, or payment (see
  // engagements.views.AdminAllBookingsView / AdminSummaryView).
  useEffect(() => {
    const loadReport = async () => {
      try {
        const [summaryRes, bookingsRes, trendRes] = await Promise.all([
          api.get<any>("/engagements/admin/summary/"),
          api.get<any[]>("/engagements/admin/bookings/"),
          api.get<any[]>("/engagements/admin/daily-trend/?days=30"),
        ]);

        const summaryData = summaryRes?.data ?? {};
        const bookingRows = Array.isArray(bookingsRes?.data) ? bookingsRes.data : [];
        setDailyTrend(Array.isArray(trendRes?.data) ? trendRes.data : []);

        const mappedBookings: BookingRecord[] = bookingRows.map((e: any) => ({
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

        const mappedCustomers: CustomerRecord[] = bookingRows.map((e: any) => ({
          id: Number(e.id),
          fullName: String(e.customer_name || "—"),
          email: String(e.customer_email || "—"),
          phone: String(e.customer_phone || "—"),
          location: String(e.location || "—"),
          requestsSubmitted: 1,
          totalSpend: Number(e.amount || 0),
          joinedDate: String(e.updated_at || "").slice(0, 10) || "—",
        }));

        const vendorMap = new Map<string, VendorRecord>();
        bookingRows.forEach((e: any) => {
          const vendorName = String(e.vendor_name || "Unassigned");
          if (vendorName === "Unassigned") return;
          const amount = Number(e.amount || 0);
          const existing = vendorMap.get(vendorName);
          if (!existing) {
            vendorMap.set(vendorName, {
              id: vendorMap.size + 1,
              vendorName,
              category: String(e.vendor_category || "Wedding Services"),
              location: String(e.location || "Sri Lanka"),
              totalBookings: 1,
              totalRevenue: amount,
              rating: 0,
              joinedDate: String(e.updated_at || "").slice(0, 10) || "—",
            });
            return;
          }
          existing.totalBookings += 1;
          existing.totalRevenue += amount;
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

        setBookingsData(mappedBookings);
        setCustomersData(mappedCustomers);
        setVendorsData(mappedVendors);
        setMonthlyRevenueData(mappedMonthly);
        setSummary({
          total_users: Number(summaryData.registered_users ?? 0),
          total_bookings: Number(summaryData.total_bookings ?? mappedBookings.length),
          pending_bookings: Number(summaryData.pending_bookings ?? pending),
          confirmed_bookings: Number(summaryData.confirmed_bookings ?? confirmed),
          completed_bookings: Number(summaryData.completed_bookings ?? completed),
          cancelled_bookings: Number(summaryData.cancelled_bookings ?? cancelled),
          // Real platform revenue (commission on vendor bookings + the full
          // amount of vendor-less payments like profile/photo unlock) — not
          // the gross value of booked packages, which used to be shown here.
          revenue: Number(summaryData.revenue_lkr ?? 0),
          customer_requests: Number(summaryData.customer_requests ?? mappedCustomers.length),
          total_vendors: Number(summaryData.registered_vendors ?? mappedVendors.length),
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

  // Status colors mirror the StatusBadge palette used on the Admin
  // Command Center (green=good, blue=informational, amber=warning,
  // red=critical) so the same status always reads the same color
  // everywhere in the admin UI.
  const bookingStatusData = useMemo(
    () => [
      { name: "Completed", value: summary.completed_bookings, color: "#16a34a" },
      { name: "Confirmed", value: summary.confirmed_bookings, color: "#2563eb" },
      { name: "Pending", value: summary.pending_bookings, color: "#d97706" },
      { name: "Cancelled", value: summary.cancelled_bookings, color: "#dc2626" },
    ],
    [
      summary.completed_bookings,
      summary.confirmed_bookings,
      summary.pending_bookings,
      summary.cancelled_bookings,
    ]
  );
  const bookingStatusTotal = bookingStatusData.reduce((sum, s) => sum + s.value, 0);

  const vendorRevenueData = useMemo(
    () => vendorsData
      .map((v) => ({
        name: v.vendorName.length > 18 ? `${v.vendorName.slice(0, 16)}…` : v.vendorName,
        revenue: v.totalRevenue,
      }))
      .sort((a, b) => b.revenue - a.revenue),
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
          <div className="space-y-8">
            <div>
              <h3 className="text-lg font-bold text-[#4E1626] mb-4 flex items-center gap-2">
                <ClipboardList size={18} /> Revenue — Last 30 Days
              </h3>
              <div className="h-[320px] rounded-2xl border border-[#F4F1EA] bg-[#FCFBF7] p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyTrend} barCategoryGap="20%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#F4F1EA" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "#5C554D", fontSize: 11 }}
                      axisLine={{ stroke: "#F4F1EA" }}
                      tickLine={false}
                      interval={Math.max(0, Math.ceil(dailyTrend.length / 10) - 1)}
                    />
                    <YAxis
                      tick={{ fill: "#5C554D", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) => compactLkr.format(v)}
                      width={56}
                    />
                    <Tooltip
                      formatter={(value: number) => [formatLkr(value), "Revenue"]}
                      cursor={{ fill: "rgba(101,29,50,0.06)" }}
                      contentStyle={{ borderRadius: 12, borderColor: "#F4F1EA" }}
                    />
                    <Bar dataKey="revenue" name="Revenue" fill="#651D32" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold text-[#4E1626] mb-4 flex items-center gap-2">
                <Calendar size={18} /> New Bookings — Last 30 Days
              </h3>
              <div className="h-[260px] rounded-2xl border border-[#F4F1EA] bg-[#FCFBF7] p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyTrend} barCategoryGap="20%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#F4F1EA" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "#5C554D", fontSize: 11 }}
                      axisLine={{ stroke: "#F4F1EA" }}
                      tickLine={false}
                      interval={Math.max(0, Math.ceil(dailyTrend.length / 10) - 1)}
                    />
                    <YAxis tick={{ fill: "#5C554D", fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} width={32} />
                    <Tooltip
                      formatter={(value: number) => [value, "Bookings"]}
                      cursor={{ fill: "rgba(138,66,88,0.06)" }}
                      contentStyle={{ borderRadius: 12, borderColor: "#F4F1EA" }}
                    />
                    <Bar dataKey="bookings" name="Bookings" fill="#8A4258" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold text-[#4E1626] mb-4">Booking Status Split</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center rounded-2xl border border-[#F4F1EA] bg-[#FCFBF7] p-4">
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip formatter={(value: number) => value.toLocaleString()} />
                      <Pie
                        data={bookingStatusData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={56}
                        outerRadius={92}
                        paddingAngle={bookingStatusTotal > 0 ? 2 : 0}
                      >
                        {bookingStatusData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} stroke="#FCFBF7" strokeWidth={2} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {/* Accessible breakdown — same numbers as the pie, as a plain
                    list so nothing depends on reading slice angles/colors alone. */}
                <ul className="space-y-2.5">
                  {bookingStatusData.map((s) => (
                    <li key={s.name} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 font-semibold text-[#4E1626]">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }} />
                        {s.name}
                      </span>
                      <span className="text-gray-500">
                        {s.value.toLocaleString()}
                        {bookingStatusTotal > 0 && (
                          <span className="ml-1.5 text-xs text-gray-400">
                            ({Math.round((s.value / bookingStatusTotal) * 100)}%)
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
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
              <div className="h-[300px] rounded-2xl border border-[#F4F1EA] bg-[#FCFBF7] p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={vendorRevenueData} barCategoryGap="30%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#F4F1EA" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: "#5C554D", fontSize: 11 }} axisLine={{ stroke: "#F4F1EA" }} tickLine={false} />
                    <YAxis tick={{ fill: "#5C554D", fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v: number) => compactLkr.format(v)} width={56} />
                    <Tooltip formatter={(value: number) => [formatLkr(value), "Revenue"]} contentStyle={{ borderRadius: 12, borderColor: "#F4F1EA" }} />
                    <Bar dataKey="revenue" name="Revenue" fill="#4E1626" radius={[6, 6, 0, 0]} maxBarSize={64} />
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
