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

  // Load blocked dates from database
  const fetchAvailability = async () => {

    const response = await fetch(
      "http://127.0.0.1:8000/api/availability/"
    );

    const data = await response.json();

    setAvailabilityData(data);

    setBlockedDates(
      data.map((item) => item.date)
    );
  };

  useEffect(() => {
    fetchAvailability();
  }, []);

  // Block selected date
  const blockDate = async () => {

    const formattedDate =
      date.toISOString().split("T")[0];

    const response = await fetch(
      "http://127.0.0.1:8000/api/availability/",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          agent: 3,
          date: formattedDate,
          is_blocked: true,
        }),
      }
    );

    if (response.ok) {
      alert("Date blocked successfully");
      fetchAvailability();
    }
  };

  // Delete blocked date
  const deleteBlockedDate = async (id) => {

    const response = await fetch(
      `http://127.0.0.1:8000/api/availability/${id}/`,
      {
        method: "DELETE",
      }
    );

    if (response.ok) {
      fetchAvailability();
    }
  };

  return (
    <div className="flex">

      <VendorSidebar />

      <div className="ml-64 p-10 bg-[#e0c2c4] min-h-screen w-full">

        <h1 className="text-4xl font-bold text-[#800020] mb-8">
          Manage Availability
        </h1>

        <div className="bg-white rounded-[30px] shadow-xl p-8">

          <Calendar
            onChange={setDate}
            value={date}
            tileClassName={({ date }) => {

              const formatted =
                date.toISOString().split("T")[0];

              if (
                blockedDates.includes(formatted)
              ) {
                return "blocked-date";
              }

              return "available-date";
            }}
          />

          {/* Buttons */}

          <div className="flex gap-4 mt-6">

            <button
              onClick={blockDate}
              className="
              bg-[#800020]
              text-white
              px-6
              py-3
              rounded-full
              "
            >
              Block Date
            </button>

          </div>

          {/* Legend */}

          <div className="flex gap-8 mt-8 flex-wrap">

            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-[#800020]"></div>
              <span>Blocked</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-[#C5A059]"></div>
              <span>Today</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-[#FFF9F5] border"></div>
              <span>Available</span>
            </div>

          </div>

          {/* Selected Date */}

          <div className="mt-8 bg-[#F8ECE8] rounded-2xl p-5">

            <h3 className="font-semibold text-[#800020]">
              Selected Date
            </h3>

            <p className="mt-2 text-lg">
              {date.toDateString()}
            </p>

          </div>

          {/* Blocked Dates List */}

          <div className="mt-10">

            <h2 className="text-2xl font-bold text-[#800020] mb-4">
              Blocked Dates
            </h2>

            <div className="space-y-3">

              {availabilityData.map((item) => (

                <div
                  key={item.id}
                  className="
                  bg-[#F8ECE8]
                  p-4
                  rounded-xl
                  flex
                  justify-between
                  items-center
                  "
                >

                  <span>
                    {item.date}
                  </span>

                  <button
                    onClick={() =>
                      deleteBlockedDate(item.id)
                    }
                    className="
                    bg-red-500
                    text-white
                    px-4
                    py-2
                    rounded-full
                    "
                  >
                    Delete
                  </button>

                </div>

              ))}

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}