"use client";

import { useState } from "react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/dist/style.css";

import DashboardShell from "../../DashboardShell";

export default function AvailabilityDatePage() {
  const [selectedDates, setSelectedDates] = useState<Date[]>([]);

  const handleSave = () => {
    // TODO: API call එකක් දාලා selectedDates backend එකට save කරන්න
    console.log("Saving dates:", selectedDates);
  };

  const sortedDates = selectedDates
    .slice()
    .sort((a, b) => a.getTime() - b.getTime());

  return (
    <DashboardShell>
      <div className="p-6">
        <h1 className="text-2xl font-bold text-[#5d1735]">
          Availability Date
        </h1>
        <p className="mt-2 text-gray-600">
          Select the dates you are available for your wedding.
        </p>

        {/* Calendar */}
        <div className="flex justify-center mt-8">
          <div className="w-fit rounded-3xl border border-[#ead8c0] bg-white shadow-lg p-8">
            <h2 className="text-2xl font-bold text-center text-[#6b1536] mb-8">
              Select Wedding Dates
            </h2>

            <div className="flex justify-center">
              <DayPicker
                mode="multiple"
                selected={selectedDates}
                onSelect={(days) => setSelectedDates(days ?? [])}
                disabled={{ before: new Date() }}
              />
            </div>
          </div>
        </div>

        {/* Selected Dates Card */}
        <div className="mt-10">
          <h2 className="text-xl font-bold text-[#6b1536] mb-5">
            Selected Dates ({selectedDates.length})
          </h2>

          {selectedDates.length === 0 ? (
            <p className="text-gray-500">No dates selected.</p>
          ) : (
            <div className="space-y-3">
              {sortedDates.map((date) => (
                <div
                  key={date.toISOString()}
                  className="flex justify-between items-center bg-[#fff6e9] rounded-xl p-4 shadow-sm"
                >
                  <div>
                    📅{" "}
                    {date.toLocaleDateString("en-LK", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </div>

                  <button
                    onClick={() => {
                      setSelectedDates(
                        selectedDates.filter(
                          (d) => d.getTime() !== date.getTime()
                        )
                      );
                    }}
                    className="text-xl text-red-500 hover:text-red-700"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Save Button */}
        <div className="flex justify-center mt-10">
          <button
            onClick={handleSave}
            disabled={selectedDates.length === 0}
            className="px-10 py-4 rounded-xl bg-[#7b1838] hover:bg-[#63122c] text-white font-semibold shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Save Availability
          </button>
        </div>
      </div>
    </DashboardShell>
  );
}