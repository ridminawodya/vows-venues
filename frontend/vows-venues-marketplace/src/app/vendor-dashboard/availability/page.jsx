"use client";

import { useState } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import "./calendar.css";

import VendorSidebar from "@/components/VendorSidebar";

export default function Availability() {
  const [date, setDate] = useState(new Date());

  const blockedDates = [
    "2026-06-06",
    "2026-06-15",
    "2026-06-22",
  ];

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
              const formatted = date
                .toISOString()
                .split("T")[0];

              if (blockedDates.includes(formatted)) {
                return "blocked-date";
              }

              return "available-date";
            }}
          />

          {/* Legend */}

          <div className="flex gap-8 mt-8 flex-wrap">

            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-[#800020]"></div>
              <span className="font-medium">
                Blocked
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-[#C5A059]"></div>
              <span className="font-medium">
                Today
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-[#FFF9F5] border"></div>
              <span className="font-medium">
                Available
              </span>
            </div>

          </div>

          {/* Selected Date Card */}

          <div className="mt-8 bg-[#F8ECE8] rounded-2xl p-5">

            <h3 className="font-semibold text-[#800020]">
              Selected Date
            </h3>

            <p className="mt-2 text-lg">
              {date.toDateString()}
            </p>

          </div>

        </div>
      </div>
    </div>
  );
}