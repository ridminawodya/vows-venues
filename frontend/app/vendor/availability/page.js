"use client";
import { useState } from "react";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay();
}

export default function AvailabilityPage() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [blocked, setBlocked] = useState(new Set(["2026-06-06"]));

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const key = (d) => `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const toggleDay = (d) => {
    const k = key(d);
    const next = new Set(blocked);
    next.has(k) ? next.delete(k) : next.add(k);
    setBlocked(next);
  };

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  };

  const blockedCount = [...blocked].filter(k => k.startsWith(`${year}-${String(month + 1).padStart(2, "0")}`)).length;

  return (
    <div className="max-w-3xl">
      {/* Header */}
      <div className="mb-10">
        <h1 className="font-serif text-4xl font-bold mb-2" style={{ color: "#2d1f1a" }}>
          Manage Availability
        </h1>
        <p style={{ color: "#6b4c3b" }}>
          Click on dates to block or unblock them. Blocked dates won't be available for booking.
        </p>
      </div>

      {/* Legend + count */}
      <div className="flex items-center gap-6 mb-6">
        <div className="flex items-center gap-2 text-sm" style={{ color: "#6b4c3b" }}>
          <div className="w-4 h-4 rounded" style={{ background: "rgba(223,82,52,0.85)" }} />
          Blocked
        </div>
        <div className="flex items-center gap-2 text-sm" style={{ color: "#6b4c3b" }}>
          <div className="w-4 h-4 rounded border-2" style={{ borderColor: "#df5234" }} />
          Today
        </div>
        <div className="flex items-center gap-2 text-sm" style={{ color: "#6b4c3b" }}>
          <div className="w-4 h-4 rounded" style={{ background: "white", border: "1px solid rgba(223,82,52,0.15)" }} />
          Available
        </div>
        {blockedCount > 0 && (
          <span
            className="ml-auto text-sm font-semibold px-3 py-1 rounded-full"
            style={{ background: "rgba(223,82,52,0.1)", color: "#df5234" }}
          >
            {blockedCount} day{blockedCount !== 1 ? "s" : ""} blocked this month
          </span>
        )}
      </div>

      {/* Calendar card */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{
          background: "white",
          border: "1px solid rgba(223, 82, 52, 0.1)",
          boxShadow: "0 4px 24px rgba(0,0,0,0.06)",
        }}
      >
        {/* Month navigation */}
        <div
          className="flex items-center justify-between px-6 py-5 border-b"
          style={{ borderColor: "rgba(223, 82, 52, 0.08)" }}
        >
          <button
            onClick={prevMonth}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-all hover:shadow-md"
            style={{ background: "rgba(223,82,52,0.08)", color: "#df5234" }}
          >
            ‹
          </button>
          <div className="text-center">
            <h2 className="font-serif font-bold text-xl" style={{ color: "#2d1f1a" }}>
              {MONTHS[month]} {year}
            </h2>
          </div>
          <button
            onClick={nextMonth}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-all hover:shadow-md"
            style={{ background: "rgba(223,82,52,0.08)", color: "#df5234" }}
          >
            ›
          </button>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 px-4 pt-4 pb-2">
          {DAYS.map((d) => (
            <div
              key={d}
              className="text-center text-xs font-bold uppercase tracking-wider py-2"
              style={{ color: "#a07060" }}
            >
              {d}
            </div>
          ))}
        </div>

        {/* Date cells */}
        <div className="grid grid-cols-7 gap-1.5 px-4 pb-6">
          {/* Empty cells */}
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`e-${i}`} />
          ))}

          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
            const k = key(d);
            const isBlocked = blocked.has(k);
            const isToday = k === todayKey;

            return (
              <button
                key={d}
                onClick={() => toggleDay(d)}
                className={`cal-day aspect-square rounded-xl flex items-center justify-center text-sm font-medium transition-all ${isBlocked ? "blocked" : ""} ${isToday ? "today" : ""}`}
                style={{
                  background: isBlocked
                    ? "linear-gradient(135deg, #df5234, #c43d22)"
                    : isToday
                    ? "rgba(223, 82, 52, 0.06)"
                    : "rgba(253, 244, 240, 0.5)",
                  color: isBlocked ? "white" : isToday ? "#df5234" : "#2d1f1a",
                  border: isToday && !isBlocked
                    ? "2px solid #df5234"
                    : "1px solid rgba(223, 82, 52, 0.1)",
                  fontWeight: isToday ? "700" : "400",
                }}
                title={isBlocked ? `Unblock ${MONTHS[month]} ${d}` : `Block ${MONTHS[month]} ${d}`}
              >
                {d}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tip */}
      <p
        className="text-xs mt-4 text-center"
        style={{ color: "#a07060" }}
      >
        💡 Tip: Click any date to toggle it between available and blocked
      </p>
    </div>
  );
}
