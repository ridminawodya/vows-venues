"use client";
import Link from "next/link";

const stats = [
  {
    label: "Total Bookings",
    value: "24",
    icon: "📅",
    color: "#df5234",
    bg: "rgba(223, 82, 52, 0.08)",
    change: "+3 this month",
  },
  {
    label: "Pending Requests",
    value: "7",
    icon: "⏳",
    color: "#d97706",
    bg: "rgba(217, 119, 6, 0.08)",
    change: "Needs attention",
  },
  {
    label: "Total Revenue",
    value: "$42,500",
    icon: "💰",
    color: "#059669",
    bg: "rgba(5, 150, 105, 0.08)",
    change: "+$3,500 this week",
  },
];

const activity = [
  {
    icon: "📬",
    title: "New booking request from Sarah Johnson",
    sub: "Premium Package · June 15, 2026",
    time: "2 hours ago",
    type: "booking",
  },
  {
    icon: "💳",
    title: "Payment received from Michael Chen",
    sub: "$3,500",
    time: "5 hours ago",
    type: "payment",
  },
  {
    icon: "⭐",
    title: "New review from Emily Rodriguez",
    sub: '5 stars · "Amazing service!"',
    time: "1 day ago",
    type: "review",
  },
];

const typeColors = {
  booking: { bg: "rgba(223, 82, 52, 0.08)", color: "#df5234" },
  payment: { bg: "rgba(5, 150, 105, 0.08)", color: "#059669" },
  review: { bg: "rgba(217, 119, 6, 0.08)", color: "#d97706" },
};

export default function VendorOverview() {
  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-10">
        <h1
          className="font-serif text-4xl font-bold mb-2"
          style={{ color: "#2d1f1a" }}
        >
          Dashboard Overview
        </h1>
        <p style={{ color: "#6b4c3b" }}>
          Welcome back! Here's what's happening with your business.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
        {stats.map((s, i) => (
          <div
            key={i}
            className="rounded-2xl p-6 transition-all hover:-translate-y-1 duration-200"
            style={{
              background: "white",
              border: "1px solid rgba(223, 82, 52, 0.1)",
              boxShadow: "0 2px 16px rgba(0,0,0,0.04)",
            }}
          >
            <div className="flex items-start justify-between mb-4">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                style={{ background: s.bg }}
              >
                {s.icon}
              </div>
              <span
                className="text-xs font-medium px-2.5 py-1 rounded-full"
                style={{ background: s.bg, color: s.color }}
              >
                {s.change}
              </span>
            </div>
            <div
              className="font-serif text-3xl font-bold mb-1"
              style={{ color: "#2d1f1a" }}
            >
              {s.value}
            </div>
            <div className="text-sm" style={{ color: "#a07060" }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10">
        {[
          { label: "Add Package", icon: "➕", href: "/vendor/packages" },
          { label: "Block Dates", icon: "🚫", href: "/vendor/availability" },
          { label: "Upload Photos", icon: "📷", href: "/vendor/portfolio" },
          { label: "View Bookings", icon: "📋", href: "/vendor" },
        ].map((a, i) => (
          <Link
            key={i}
            href={a.href}
            className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all hover:shadow-md hover:-translate-y-0.5 duration-200"
            style={{
              background: "white",
              border: "1px solid rgba(223, 82, 52, 0.12)",
              color: "#6b4c3b",
            }}
          >
            <span>{a.icon}</span>
            {a.label}
          </Link>
        ))}
      </div>

      {/* Recent Activity */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{
          background: "white",
          border: "1px solid rgba(223, 82, 52, 0.1)",
          boxShadow: "0 2px 16px rgba(0,0,0,0.04)",
        }}
      >
        <div
          className="px-6 py-5 border-b flex items-center justify-between"
          style={{ borderColor: "rgba(223, 82, 52, 0.08)" }}
        >
          <h2 className="font-serif font-semibold text-xl" style={{ color: "#2d1f1a" }}>
            Recent Activity
          </h2>
          <button
            className="text-sm font-medium"
            style={{ color: "#df5234" }}
          >
            View all →
          </button>
        </div>
        <div className="divide-y" style={{ borderColor: "rgba(223, 82, 52, 0.06)" }}>
          {activity.map((item, i) => (
            <div
              key={i}
              className="flex items-start gap-4 px-6 py-5 hover:bg-rose-50/30 transition-colors cursor-pointer"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0 mt-0.5"
                style={{ background: typeColors[item.type].bg }}
              >
                {item.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm" style={{ color: "#2d1f1a" }}>
                  {item.title}
                </p>
                <p className="text-xs mt-0.5" style={{ color: "#a07060" }}>
                  {item.sub}
                </p>
              </div>
              <span className="text-xs flex-shrink-0 mt-1" style={{ color: "#a07060" }}>
                {item.time}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
