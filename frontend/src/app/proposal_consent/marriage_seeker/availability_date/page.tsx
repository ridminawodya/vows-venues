"use client";

import { useEffect, useState } from "react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/dist/style.css";

import DashboardShell from "../../DashboardShell";
import {
  getAvailabilityDates,
  saveAvailabilityDates,
  deleteAvailabilityDate,
} from "../lib/weddingApi";

// Local YYYY-MM-DD — toISOString() would shift the date across timezones.
function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function fromDateKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export default function AvailabilityDatePage() {
  const [selectedDates, setSelectedDates] = useState<Date[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAvailabilityDates()
      .then((items) => {
        if (cancelled) return;
        setSelectedDates(items.map((item) => fromDateKey(item.date)));
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't load your saved availability dates.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const items = await saveAvailabilityDates(selectedDates.map(toDateKey));
      setSelectedDates(items.map((item) => fromDateKey(item.date)));
    } catch {
      setError("Couldn't save your availability dates. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (date: Date) => {
    const previous = selectedDates;
    setSelectedDates(previous.filter((d) => d.getTime() !== date.getTime()));
    setError(null);
    try {
      await deleteAvailabilityDate(toDateKey(date));
    } catch {
      setSelectedDates(previous);
      setError("Couldn't remove that date. Please try again.");
    }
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

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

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
                  key={toDateKey(date)}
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
                    onClick={() => handleRemove(date)}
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
            disabled={selectedDates.length === 0 || saving || loading}
            className="px-10 py-4 rounded-xl bg-[#7b1838] hover:bg-[#63122c] text-white font-semibold shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? "Saving..." : "Save Availability"}
          </button>
        </div>
      </div>
    </DashboardShell>
  );
}