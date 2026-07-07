"use client";

import { useEffect, useState } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import "./calendar.css";

import VendorSidebar from "../../VendorSidebar";

export default function Availability() {
  const [date, setDate] = useState(new Date());

  const [blockedDates, setBlockedDates] = useState([]);
  const [availabilityData, setAvailabilityData] = useState([]);

  // New states
  const [bookingReason, setBookingReason] = useState("");
  const [cancelReasons, setCancelReasons] = useState({});

  // Format date as YYYY-MM-DD
  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Dashboard summary
  const totalBlockedDates = availabilityData.length;

  const selectedDate = formatDate(date);

  const isBlocked = blockedDates.includes(selectedDate);

  // Load availability data
  const fetchAvailability = async () => {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/availability/");
      const data = await response.json();

      setAvailabilityData(data.results ?? data);

      setBlockedDates(
        (data.results ?? data).filter((item) => item.is_blocked).map((item) => item.date)
      );
    } catch (error) {
      console.error("Failed to fetch availability:", error);
    }
  };

  useEffect(() => {
    fetchAvailability();
  }, []);

  // Block selected date
  const blockDate = async () => {
    const formattedDate = formatDate(date);

    if (blockedDates.includes(formattedDate)) {
      alert("This date is already blocked.");
      return;
    }

    if (bookingReason.trim() === "") {
      alert("Please enter a booking reason.");
      return;
    }

    try {
      const response = await fetch("http://127.0.0.1:8000/api/availability/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          agent: 1,
          date: formattedDate,
          is_blocked: true,
          booking_reason: bookingReason,
          cancel_reason: "",
        }),
      });

      if (response.ok) {
        alert("Date blocked successfully.");
        setBookingReason("");
        fetchAvailability();
      } else {
        alert("Failed to block date.");
      }
    } catch (error) {
      console.error(error);
      alert("Something went wrong.");
    }
  };

  // Cancel blocked date
  const deleteBlockedDate = async (item) => {
    const reason = cancelReasons[item.id] || "";

    if (reason.trim() === "") {
      alert("Please enter a cancel reason.");
      return;
    }

    try {
      // Save cancel reason first
      await fetch(`http://127.0.0.1:8000/api/availability/${item.id}/`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...item,
          is_blocked: false,
          cancel_reason: reason,
        }),
      });

      alert("Booking cancelled successfully.");
      setCancelReasons((prev) => {
        const updated = { ...prev };
        delete updated[item.id];
        return updated;
      });
      fetchAvailability();
    } catch (error) {
      console.error(error);
      alert("Failed to cancel booking.");
    }
  };

  return (
    <div className="flex">
      <div className="w-[280px] shrink-0 fixed top-0 left-0 h-screen">
        <VendorSidebar />
      </div>

      <div className="flex-1 ml-[280px] p-8 vv-page min-h-screen">
        {/* Dashboard Summary */}
        <div className="mb-6">
          <h2 className="text-4xl font-bold text-white">
            Availability Management
          </h2>
          <p className="vv-text-muted mt-2 text-xl">
            Total Blocked Dates:{" "}
            <span className="font-semibold" style={{ color: "var(--gold)" }}>
              {totalBlockedDates}
            </span>
          </p>
        </div>

        {/* Main Card */}
        <div className="vv-card p-8">
          {/* Booking Reason */}
          <div className="mb-6">
            <label className="vv-label text-lg">
              Booking Reason
            </label>

            <textarea
              rows={3}
              value={bookingReason}
              onChange={(e) => setBookingReason(e.target.value)}
              placeholder="Example: Wedding Booking, Private Event, Family Function..."
              className="vv-input resize-none"
            />
          </div>

          <Calendar
            onChange={setDate}
            value={date}
            // Disable past dates
            tileDisabled={({ date }) => {
              const today = new Date();
              today.setHours(0, 0, 0, 0);

              return date < today;
            }}
            tileClassName={({ date }) => {
              const formatted = formatDate(date);

              if (blockedDates.includes(formatted)) {
                return "blocked-date";
              }

              const today = new Date();
              today.setHours(0, 0, 0, 0);

              const current = new Date(date);
              current.setHours(0, 0, 0, 0);

              if (today.getTime() === current.getTime()) {
                return "today-date";
              }

              return "available-date";
            }}
          />

          {/* Action Button */}
          <div className="flex justify-center mt-8">
            <button onClick={blockDate} className="vv-btn-gold">
              📅 Block Date
            </button>
          </div>

          {/* Legend */}
          <div className="flex justify-center gap-10 mt-8 flex-wrap vv-text-muted">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full" style={{ background: "var(--gold)" }}></div>
              <span>Blocked</span>
            </div>

            <div className="flex items-center gap-2">
              <div
                className="w-5 h-5 rounded-full"
                style={{ background: "var(--purple-light)" }}
              ></div>
              <span>Today</span>
            </div>

            <div className="flex items-center gap-2">
              <div
                className="w-5 h-5 rounded-full border"
                style={{ background: "rgba(255,255,255,0.06)", borderColor: "var(--border-gold)" }}
              ></div>
              <span>Available</span>
            </div>
          </div>

          {/* Selected Date */}
          <div className="mt-8 rounded-2xl p-5" style={{ background: "var(--bg-input)", border: "1px solid var(--border-gold)" }}>
            <h3 className="font-semibold text-white">Selected Date</h3>

            <p className="mt-2 text-lg font-medium text-white">{date.toDateString()}</p>

            <p className="text-sm vv-text-muted mt-2">
              Status :
              <span
                className={`font-bold ml-2 ${
                  isBlocked ? "text-red-400" : "text-green-400"
                }`}
              >
                {isBlocked ? "Blocked" : "Available"}
              </span>
            </p>
          </div>

          {/* Blocked Dates List + Cancel */}
          <div className="mt-8">
            <h3 className="font-semibold text-white mb-3">
              Blocked Dates
            </h3>

            {availabilityData.filter((item) => item.is_blocked).length === 0 ? (
              <p className="vv-text-muted text-sm">No blocked dates yet.</p>
            ) : (
              <div className="space-y-3">
                {availabilityData
                  .filter((item) => item.is_blocked)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col md:flex-row md:items-center md:justify-between rounded-2xl p-4 gap-3"
                      style={{ background: "var(--bg-input)", border: "1px solid var(--border-gold)" }}
                    >
                      <div>
                        <p className="font-medium text-white">
                          {item.date}
                        </p>
                        <p className="text-sm vv-text-muted">
                          Reason: {item.booking_reason || "—"}
                        </p>
                      </div>

                      <div className="flex flex-col md:flex-row gap-2 md:items-center">
                        <input
                          type="text"
                          placeholder="Cancel reason"
                          value={cancelReasons[item.id] || ""}
                          onChange={(e) =>
                            setCancelReasons((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          className="vv-input text-sm !py-2"
                        />

                        <button
                          onClick={() => deleteBlockedDate(item)}
                          className="vv-btn-danger text-sm"
                        >
                          Cancel Booking
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
