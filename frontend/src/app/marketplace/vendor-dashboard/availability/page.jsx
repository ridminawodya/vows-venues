"use client";

import { useEffect, useState } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import "./calendar.css";

import VendorSidebar from "../../VendorSidebar";
import apiInstance from "@/lib/api";
import { useMyVendor } from "../../useMyVendor";

const MAX_REASON_LENGTH = 200;

export default function Availability() {
  const { vendorId } = useMyVendor();
  const [date, setDate] = useState(new Date());

  const [blockedDates, setBlockedDates] = useState([]);
  const [availabilityData, setAvailabilityData] = useState([]);

  // --- Cart (per-date bookings) ---
  // The cart only appears once the vendor clicks a date on the
  // calendar. It shows every booking already saved for that date and
  // lets the vendor add more, edit, or remove them — without blocking
  // the date. The date can be fully blocked either by adding bookings
  // to the cart first ("Block This Date (using cart)") or instantly
  // using the red "Quick Block" button below.
  const [cartVisible, setCartVisible] = useState(false);
  const [cartRecord, setCartRecord] = useState(null); // matching availability record, if any
  const [cartBookings, setCartBookings] = useState([]); // [{ id, reason }]
  const [newCartReason, setNewCartReason] = useState("");
  const [editingCartId, setEditingCartId] = useState(null);
  const [editingCartValue, setEditingCartValue] = useState("");
  const [savingCart, setSavingCart] = useState(false);

  // Format date as YYYY-MM-DD
  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Dashboard summary
  const totalBlockedDates = availabilityData.filter((item) => item.is_blocked).length;

  const selectedDate = formatDate(date);

  const isBlocked = blockedDates.includes(selectedDate);

  // Parse the bookings list stored on a record. Falls back to a single
  // legacy entry built from booking_reason if bookings_json isn't set.
  const parseBookings = (record) => {
    if (!record) return [];

    if (record.bookings_json) {
      try {
        const parsed = JSON.parse(record.bookings_json);
        return Array.isArray(parsed) ? parsed : [];
      } catch (error) {
        return [];
      }
    }

    if (record.booking_reason) {
      return record.booking_reason
        .split(";")
        .map((r) => r.trim())
        .filter((r) => r.length > 0)
        .map((reason, index) => ({ id: `legacy-${index}`, reason }));
    }

    return [];
  };

  // Only keep blocked dates that fall within the next 7 days
  // (today included) for the list at the bottom of the page.
  const isWithinNext7Days = (dateStr) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const target = new Date(dateStr);
    target.setHours(0, 0, 0, 0);

    const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));

    return diffDays >= 0 && diffDays <= 6;
  };

  const upcomingBlockedDates = availabilityData.filter(
    (item) => item.is_blocked && isWithinNext7Days(item.date)
  );

  // Load availability data — scoped to this vendor's own calendar
  const fetchAvailability = async () => {
    if (!vendorId) return [];
    try {
      const res = await apiInstance.get(`/availability/?agent=${vendorId}`);
      const list = res.data.results ?? res.data;

      setAvailabilityData(list);

      setBlockedDates(
        list.filter((item) => item.is_blocked).map((item) => item.date)
      );

      return list;
    } catch (error) {
      console.error("Failed to fetch availability:", error);
      return [];
    }
  };

  useEffect(() => {
    fetchAvailability();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vendorId]);

  // Load the cart for whichever date was clicked
  const loadCartForDate = (clickedDate, list = availabilityData) => {
    const formatted = formatDate(clickedDate);

    const record = list.find((item) => item.date === formatted) || null;

    setCartRecord(record);
    setCartBookings(parseBookings(record));
    setCartVisible(true);
    setEditingCartId(null);
    setEditingCartValue("");
    setNewCartReason("");
  };

  // Fired whenever the vendor clicks a day on the calendar
  const handleDayClick = (clickedDate) => {
    setDate(clickedDate);
    loadCartForDate(clickedDate);
  };

  // Save the current cart (add / edit / delete / block) back to the
  // backend. Creates a new availability record if one doesn't exist
  // yet for this date, otherwise updates the existing one.
  const persistCart = async (bookingsArr, blocked) => {
    const formattedDate = formatDate(date);

    const payload = {
      date: formattedDate,
      is_blocked: blocked,
      booking_reason: bookingsArr.map((b) => b.reason).join("; "),
      cancel_reason: cartRecord?.cancel_reason || "",
      bookings_json: JSON.stringify(bookingsArr),
    };

    setSavingCart(true);

    try {
      const res = cartRecord
        ? await apiInstance.put(`/availability/${cartRecord.id}/`, payload)
        : await apiInstance.post("/availability/", payload);

      const savedRecord = res.data;

      // Update the cart directly from what the server just saved,
      // instead of re-fetching the whole list and trying to match it
      // back to the selected date. That match could silently fail
      // (e.g. date formatting/timezone differences between what we
      // send and what the backend stores) and made it look like
      // "Add to Cart" wasn't doing anything even though it saved fine.
      setCartRecord(savedRecord);
      setCartBookings(parseBookings(savedRecord));
      setEditingCartId(null);
      setEditingCartValue("");

      // Still refresh the full list, so the calendar highlighting and
      // the "Blocked Dates — Next 7 Days" section stay in sync.
      await fetchAvailability();
      return true;
    } catch (error) {
      console.error("Save failed:", error);
      alert("Failed to save booking.");
      return false;
    } finally {
      setSavingCart(false);
    }
  };

  // Add a new booking to the cart (date stays unblocked)
  const addCartBooking = async () => {
    if (cartRecord?.is_blocked) {
      alert("This date is already fully blocked — no more bookings can be added.");
      return;
    }

    const reason = newCartReason.trim();
    if (reason === "") {
      alert("Please enter a booking reason.");
      return;
    }
    if (reason.length > MAX_REASON_LENGTH) {
      alert(`Booking reason must be under ${MAX_REASON_LENGTH} characters.`);
      return;
    }

    const updated = [...cartBookings, { id: Date.now(), reason }];

    const ok = await persistCart(updated, false);

    // Only clear the box once the save actually succeeded, and only if
    // the vendor hasn't already started typing the *next* reason while
    // this save was in flight (a plain unconditional clear here would
    // wipe that out from under them).
    if (ok) {
      setNewCartReason((prev) => (prev === reason ? "" : prev));
    }
  };

  const startEditCartBooking = (item) => {
    setEditingCartId(item.id);
    setEditingCartValue(item.reason);
  };

  const saveEditCartBooking = () => {
    const trimmedValue = editingCartValue.trim();
    if (trimmedValue === "") {
      alert("Booking reason can't be empty.");
      return;
    }
    if (trimmedValue.length > MAX_REASON_LENGTH) {
      alert(`Booking reason must be under ${MAX_REASON_LENGTH} characters.`);
      return;
    }

    const updated = cartBookings.map((b) =>
      b.id === editingCartId ? { ...b, reason: trimmedValue } : b
    );

    persistCart(updated, cartRecord?.is_blocked || false);
  };

  const deleteCartBooking = (id) => {
    const updated = cartBookings.filter((b) => b.id !== id);
    persistCart(updated, cartRecord?.is_blocked || false);
  };

  // Fully block the selected date using whatever is already in the cart.
  // Requires at least one booking in the cart.
  const blockDateFromCart = () => {
    if (cartBookings.length === 0) {
      alert("Add at least one booking to the cart first, or use Quick Block below.");
      return;
    }

    persistCart(cartBookings, true);
  };

  // Quick Block — lives inside the cart now. Blocks the selected date
  // immediately. If a reason has been typed into the cart's input it
  // gets added as a booking first; otherwise it just blocks using
  // whatever bookings are already sitting in the cart.
  const quickBlockDate = async () => {
    const formattedDate = formatDate(date);

    if (blockedDates.includes(formattedDate)) {
      alert("This date is already blocked.");
      return;
    }

    const reason = newCartReason.trim();

    if (cartBookings.length === 0 && reason === "") {
      alert("Please enter a booking reason to quick block this date.");
      return;
    }
    if (reason.length > MAX_REASON_LENGTH) {
      alert(`Booking reason must be under ${MAX_REASON_LENGTH} characters.`);
      return;
    }

    const updated = reason
      ? [...cartBookings, { id: Date.now(), reason }]
      : cartBookings;

    const ok = await persistCart(updated, true);

    // Same as addCartBooking — only clear once saved, and only if the
    // vendor hasn't typed something new in the meantime.
    if (ok && reason) {
      setNewCartReason((prev) => (prev === reason ? "" : prev));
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
          <p className="mt-2 text-xl vv-text-muted">
            Total Blocked Dates:{" "}
            <span className="font-semibold" style={{ color: "var(--gold)" }}>
              {totalBlockedDates}
            </span>
          </p>
        </div>

        {/* Main Card */}
        <div className="p-8 vv-card">
          <p className="text-sm vv-text-muted">
            Click a date on the calendar below to open its bookings cart,
            where you can add bookings or block the date instantly.
          </p>

          <Calendar
            onChange={setDate}
            onClickDay={handleDayClick}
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

          {/* Legend */}
          <div className="flex flex-wrap justify-center gap-10 mt-8 vv-text-muted">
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
                className="w-5 h-5 border rounded-full"
                style={{ background: "rgba(255,255,255,0.06)", borderColor: "var(--border-gold)" }}
              ></div>
              <span>Available</span>
            </div>
          </div>

          {/* Selected Date */}
          <div className="p-5 mt-8 rounded-2xl" style={{ background: "var(--bg-input)", border: "1px solid var(--border-gold)" }}>
            <h3 className="font-semibold text-white">Selected Date</h3>

            <p className="mt-2 text-lg font-medium text-white">{date.toDateString()}</p>

            <p className="mt-2 text-sm vv-text-muted">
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

          {/* Bookings Cart for the clicked date */}
          {cartVisible && (
            <div
              className="p-5 mt-8 rounded-2xl"
              style={{ background: "var(--bg-input)", border: "1px solid var(--border-gold)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-semibold text-white">
                  Bookings Cart — {date.toDateString()}
                </h3>

                {cartRecord?.is_blocked && (
                  <span className="text-xs font-bold text-red-400">
                    This date is fully blocked
                  </span>
                )}
              </div>

              {/* Existing bookings for this date */}
              {cartBookings.length === 0 ? (
                <p className="mt-3 text-sm vv-text-muted">
                  No bookings added for this date yet.
                </p>
              ) : (
                <div className="mt-4 space-y-2">
                  {cartBookings.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-2 p-3 md:flex-row md:items-center md:justify-between rounded-xl"
                      style={{ background: "rgba(255,255,255,0.04)" }}
                    >
                      {editingCartId === item.id ? (
                        <input
                          type="text"
                          value={editingCartValue}
                          onChange={(e) => setEditingCartValue(e.target.value)}
                          className="vv-input text-sm !py-2 flex-1"
                        />
                      ) : (
                        <p className="flex-1 text-sm text-white">{item.reason}</p>
                      )}

                      <div className="flex gap-2">
                        {editingCartId === item.id ? (
                          <button
                            onClick={saveEditCartBooking}
                            disabled={savingCart}
                            className="vv-btn-gold text-xs !py-1"
                          >
                            Save
                          </button>
                        ) : (
                          <button
                            onClick={() => startEditCartBooking(item)}
                            disabled={cartRecord?.is_blocked || savingCart}
                            className="vv-btn-outline text-xs !py-1"
                          >
                            Update
                          </button>
                        )}

                        <button
                          onClick={() => deleteCartBooking(item.id)}
                          disabled={cartRecord?.is_blocked || savingCart}
                          className="vv-btn-danger text-xs !py-1"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Add a new booking / quick block reason input */}
              {!cartRecord?.is_blocked && (
                <div className="flex gap-3 mt-4">
                  <input
                    type="text"
                    placeholder="Booking reason"
                    value={newCartReason}
                    onChange={(e) => setNewCartReason(e.target.value)}
                    className="vv-input flex-1 !py-2 text-sm"
                  />

                  <button
                    onClick={addCartBooking}
                    disabled={savingCart}
                    className="vv-btn-outline text-sm !py-2"
                  >
                    Add to Cart
                  </button>
                </div>
              )}

              {/* Block buttons */}
              {!cartRecord?.is_blocked && (
                <div className="flex flex-wrap justify-end gap-3 mt-5">
                  <button
                    onClick={blockDateFromCart}
                    disabled={savingCart || cartBookings.length === 0}
                    className="vv-btn-gold"
                  >
                    🔒 Block This Date (using cart)
                  </button>

                  <button
                    onClick={quickBlockDate}
                    disabled={savingCart}
                    className="font-semibold text-white rounded-xl px-5 py-2.5 transition-colors"
                    style={{ background: "#dc2626" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "#b91c1c")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "#dc2626")}
                  >
                    ⚡ Quick Block
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Blocked Dates List (next 7 days only) */}
          <div className="mt-8">
            <h3 className="mb-3 font-semibold text-white">
              Blocked Dates — Next 7 Days
            </h3>

            {upcomingBlockedDates.length === 0 ? (
              <p className="text-sm vv-text-muted">No blocked dates in the next 7 days.</p>
            ) : (
              <div className="space-y-3">
                {upcomingBlockedDates.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between rounded-2xl"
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