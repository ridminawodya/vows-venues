"use client";

import { useState } from "react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";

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
    <div className="p-6">
      <h1 className="text-2xl font-bold" style={{ color: "var(--text-primary)" }}>
        Availability Date
      </h1>
      <p className="mt-2" style={{ color: "var(--text-muted)" }}>
        Select the dates you are available for your wedding.
      </p>

      {/* Calendar */}
      <div className="flex justify-center mt-8">
        <div className="w-fit rounded-3xl border border-white/10 shadow-lg p-8" style={{ background: "var(--bg-card)" }}>
          <h2 className="text-2xl font-bold text-center mb-8" style={{ color: "var(--text-primary)" }}>
            Select Wedding Dates
          </h2>

          <div className="flex justify-center vv-calendar">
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
        <h2 className="text-xl font-bold mb-5" style={{ color: "var(--text-primary)" }}>
          Selected Dates ({selectedDates.length})
        </h2>

        {selectedDates.length === 0 ? (
          <p style={{ color: "var(--text-muted)" }}>No dates selected.</p>
        ) : (
          <div className="space-y-3">
            {sortedDates.map((date) => (
              <div
                key={date.toISOString()}
                className="flex justify-between items-center rounded-xl p-4 shadow-sm"
                style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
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
                  className="text-xl transition-colors"
                  style={{ color: "var(--danger)" }}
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
          className="px-10 py-4 rounded-xl text-white font-semibold shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ background: "var(--purple)" }}
        >
          Save Availability
        </button>
      </div>
    </div>
  );
}
