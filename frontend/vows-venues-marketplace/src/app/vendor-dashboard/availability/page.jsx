"use client";

import { useEffect, useState } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import "./calendar.css";

import VendorSidebar from "@/components/VendorSidebar";

export default function Availability() {
  const [date, setDate] = useState(new Date());
  const [blockedDates, setBlockedDates] = useState([]);
  const [availabilityData, setAvailabilityData] = useState([]);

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
      const response = await fetch(
        "http://127.0.0.1:8000/api/availability/"
      );

      const data = await response.json();

      setAvailabilityData(data);
      setBlockedDates(data.map((item) => item.date));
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

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/availability/",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            agent: 1,
            date: formattedDate,
            is_blocked: true,
          }),
        }
      );

      if (response.ok) {
        alert("Date blocked successfully.");
        fetchAvailability();
      } else {
        alert("Failed to block date.");
      }
    } catch (error) {
      console.error(error);
      alert("Something went wrong.");
    }
  };

  // Delete blocked date
  const deleteBlockedDate = async (id) => {
    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/availability/${id}/`,
        {
          method: "DELETE",
        }
      );

      if (response.ok) {
        fetchAvailability();
      }
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="flex">
  <VendorSidebar />

  <div className="ml-64 p-10 bg-[#e0c2c4] min-h-screen w-full">

    {/* Page Title */}
    <h1 className="text-4xl font-bold text-[#800020] mb-8">
      Manage Availability
    </h1>

    {/* Dashboard Summary Cards */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">

      {/* Total Blocked Dates */}
      <div className="bg-white rounded-3xl shadow-lg p-6">
        <p className="text-gray-500 text-sm">
          Total Blocked Dates
        </p>

        <h2 className="text-5xl font-bold text-[#800020] mt-3">
          {totalBlockedDates}
        </h2>
      </div>

      {/* Selected Date */}
      <div className="bg-white rounded-3xl shadow-lg p-6">
        <p className="text-gray-500 text-sm">
          Selected Date
        </p>

        <h2 className="text-2xl font-bold text-[#800020] mt-3">
          {selectedDate}
        </h2>
      </div>

      {/* Availability Status */}
      <div className="bg-white rounded-3xl shadow-lg p-6">
        <p className="text-gray-500 text-sm">
          Status
        </p>

        <h2
          className={`text-2xl font-bold mt-3 ${
            isBlocked ? "text-red-600" : "text-green-600"
          }`}
        >
          {isBlocked ? "Blocked" : "Available"}
        </h2>
      </div>

    </div>

    {/* Main Card */}
    <div className="bg-white rounded-[30px] shadow-xl p-8">

      <Calendar
        onChange={setDate}
        value={date}

        // Disable past dates
        tileDisabled={({ date }) => {
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          return date < today;
        }}

        // Apply custom classes
        tileClassName={({ date }) => {

          const formatted = formatDate(date);

          // Blocked dates
          if (blockedDates.includes(formatted)) {
            return "blocked-date";
          }

          // Today
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          const current = new Date(date);
          current.setHours(0, 0, 0, 0);

          if (current.getTime() === today.getTime()) {
            return "today-date";
          }

          return "available-date";
        }}
      />

      {/* Action Button */}
      <div className="flex justify-center mt-8">

        <button
          onClick={blockDate}
          className="
          bg-[#800020]
          hover:bg-[#5E0017]
          transition-all
          duration-300
          text-white
          font-semibold
          px-8
          py-3
          rounded-full
          shadow-lg
          hover:shadow-xl
          "
        >
          📅 Block Date
        </button>

      </div>

      {/* Calendar Legend */}
      <div className="flex justify-center gap-10 mt-8 flex-wrap">

        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-full bg-[#800020]"></div>
          <span>Blocked</span>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="w-5 h-5 rounded-full"
            style={{ background: "#C5A059" }}
          ></div>
          <span>Today</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-full bg-[#FFF9F5] border"></div>
          <span>Available</span>
        </div>

      </div>

      {/* Selected Date Card */}
      <div className="mt-8 bg-[#F8ECE8] rounded-2xl p-5">

        <h3 className="font-semibold text-[#800020]">
          Selected Dates
        </h3>

        <p className="mt-2 text-lg font-medium">
          {date.toDateString()}
        </p>

      </div>
            {/* Booking Dates */}
      <div className="mt-10">

        <h2 className="text-2xl font-bold text-[#800020] mb-4">
          Booking Dates ({totalBlockedDates})
        </h2>

        <div className="space-y-3">

          {availabilityData.length === 0 ? (

            <div className="bg-[#F8ECE8] p-6 rounded-2xl text-center text-gray-500 shadow">
              No blocked dates available.
            </div>

          ) : (

            availabilityData.map((item) => (

              <div
                key={item.id}
                className="
                bg-[#F8ECE8]
                hover:bg-[#F3DDDA]
                transition-all
                duration-300
                p-5
                rounded-2xl
                flex
                justify-between
                items-center
                shadow-md
                "
              >

                <div>

                  <p className="font-semibold text-[#800020]">
                    {item.date}
                  </p>

                  <p className="text-sm text-gray-500">
                    Status: Blocked
                  </p>

                </div>

                <button
                  onClick={() => deleteBlockedDate(item.id)}
                  className="
                  bg-red-500
                  hover:bg-red-600
                  transition-all
                  duration-300
                  text-white
                  font-medium
                  px-5
                  py-2
                  rounded-full
                  shadow
                  "
                >
                  Cancel
                </button>

              </div>

            ))

          )}

        </div>

      </div>

    </div>

  </div>

</div>
  );
}