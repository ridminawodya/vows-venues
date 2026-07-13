// ─────────────────────────────────────────────────────────────────────────────
// Simulated database records for the Admin Reports module.
//
// The real backend endpoints (e.g. GET /api/dashboard/) are still called
// first wherever available — this file only supplies the rich, realistic
// dummy data so every report renders fully populated tables/charts even
// before those endpoints exist or while working offline/in dev.
// ─────────────────────────────────────────────────────────────────────────────

export interface BookingRecord {
  id: number;
  customerName: string;
  vendorName: string;
  packageName: string;
  location: string;
  weddingDate: string;
  guestCount: number;
  amount: number;
  status: "Pending" | "Confirmed" | "Completed" | "Cancelled";
  createdAt: string;
}

export interface VendorRecord {
  id: number;
  vendorName: string;
  category: string;
  location: string;
  totalBookings: number;
  totalRevenue: number;
  rating: number;
  joinedDate: string;
}

export interface CustomerRecord {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  requestsSubmitted: number;
  totalSpend: number;
  joinedDate: string;
}

export interface MonthlyRevenue {
  month: string;
  revenue: number;
  bookings: number;
}

// ─── Bookings ────────────────────────────────────────────────────────────────

export const DUMMY_BOOKINGS: BookingRecord[] = [
  { id: 1001, customerName: "Nimasha Perera", vendorName: "Elegant Events Co.", packageName: "Royal Gold Package", location: "Colombo", weddingDate: "2026-09-14", guestCount: 250, amount: 850000, status: "Confirmed", createdAt: "2026-06-25" },
  { id: 1002, customerName: "Kasun Silva", vendorName: "Dream Day Planners", packageName: "Classic Bloom Package", location: "Kandy", weddingDate: "2026-08-20", guestCount: 120, amount: 480000, status: "Confirmed", createdAt: "2026-06-24" },
  { id: 1003, customerName: "Ishara Fernando", vendorName: "Sunrise Weddings", packageName: "Garden Romance", location: "Galle", weddingDate: "2026-10-02", guestCount: 100, amount: 320000, status: "Pending", createdAt: "2026-06-22" },
  { id: 1004, customerName: "Dulani Jayasinghe", vendorName: "Grand Celebrations", packageName: "Diamond Elite", location: "Colombo", weddingDate: "2026-11-18", guestCount: 500, amount: 1200000, status: "Confirmed", createdAt: "2026-06-20" },
  { id: 1005, customerName: "Chamara Wickramasinghe", vendorName: "Simple Vows", packageName: "Budget Bliss", location: "Negombo", weddingDate: "2026-07-30", guestCount: 80, amount: 180000, status: "Completed", createdAt: "2026-06-05" },
  { id: 1006, customerName: "Tharushi Bandara", vendorName: "Elegant Events Co.", packageName: "Royal Gold Package", location: "Colombo", weddingDate: "2026-12-05", guestCount: 220, amount: 820000, status: "Pending", createdAt: "2026-07-01" },
  { id: 1007, customerName: "Ruwan Gunasekara", vendorName: "Dream Day Planners", packageName: "Classic Bloom Package", location: "Kandy", weddingDate: "2026-09-28", guestCount: 140, amount: 495000, status: "Confirmed", createdAt: "2026-07-02" },
  { id: 1008, customerName: "Sanduni Rathnayake", vendorName: "Grand Celebrations", packageName: "Diamond Elite", location: "Colombo", weddingDate: "2027-01-16", guestCount: 480, amount: 1180000, status: "Cancelled", createdAt: "2026-07-04" },
  { id: 1009, customerName: "Lahiru Wijesekara", vendorName: "Sunrise Weddings", packageName: "Garden Romance", location: "Galle", weddingDate: "2026-10-25", guestCount: 90, amount: 310000, status: "Confirmed", createdAt: "2026-07-05" },
  { id: 1010, customerName: "Anjali Fonseka", vendorName: "Simple Vows", packageName: "Budget Bliss", location: "Negombo", weddingDate: "2026-08-09", guestCount: 75, amount: 175000, status: "Completed", createdAt: "2026-07-07" },
];

// ─── Vendors ─────────────────────────────────────────────────────────────────

export const DUMMY_VENDORS: VendorRecord[] = [
  { id: 1, vendorName: "Elegant Events Co.", category: "Full Service", location: "Colombo", totalBookings: 14, totalRevenue: 8_450_000, rating: 4.8, joinedDate: "2025-11-02" },
  { id: 2, vendorName: "Dream Day Planners", category: "Traditional", location: "Kandy", totalBookings: 9, totalRevenue: 3_920_000, rating: 4.5, joinedDate: "2025-12-14" },
  { id: 3, vendorName: "Sunrise Weddings", category: "Outdoor / Garden", location: "Galle", totalBookings: 7, totalRevenue: 2_050_000, rating: 4.2, joinedDate: "2026-01-20" },
  { id: 4, vendorName: "Grand Celebrations", category: "Luxury", location: "Colombo", totalBookings: 5, totalRevenue: 5_600_000, rating: 4.9, joinedDate: "2025-10-08" },
  { id: 5, vendorName: "Simple Vows", category: "Budget", location: "Negombo", totalBookings: 11, totalRevenue: 1_850_000, rating: 3.9, joinedDate: "2026-02-11" },
];

// ─── Customers ───────────────────────────────────────────────────────────────

export const DUMMY_CUSTOMERS: CustomerRecord[] = [
  { id: 101, fullName: "Nimasha Perera", email: "nimasha@gmail.com", phone: "0771234567", location: "Colombo", requestsSubmitted: 2, totalSpend: 850000, joinedDate: "2026-05-30" },
  { id: 102, fullName: "Kasun Silva", email: "kasun@gmail.com", phone: "0772345678", location: "Kandy", requestsSubmitted: 1, totalSpend: 480000, joinedDate: "2026-06-02" },
  { id: 103, fullName: "Ishara Fernando", email: "ishara@gmail.com", phone: "0773456789", location: "Galle", requestsSubmitted: 3, totalSpend: 320000, joinedDate: "2026-04-18" },
  { id: 104, fullName: "Dulani Jayasinghe", email: "dulani@gmail.com", phone: "0774567890", location: "Colombo", requestsSubmitted: 1, totalSpend: 1200000, joinedDate: "2026-06-10" },
  { id: 105, fullName: "Chamara Wickramasinghe", email: "chamara@gmail.com", phone: "0775678901", location: "Negombo", requestsSubmitted: 2, totalSpend: 180000, joinedDate: "2026-03-22" },
];

// ─── Monthly revenue trend (last 6 months) ─────────────────────────────────────

export const DUMMY_MONTHLY_REVENUE: MonthlyRevenue[] = [
  { month: "Feb 2026", revenue: 1_240_000, bookings: 5 },
  { month: "Mar 2026", revenue: 1_680_000, bookings: 7 },
  { month: "Apr 2026", revenue: 2_010_000, bookings: 8 },
  { month: "May 2026", revenue: 2_350_000, bookings: 9 },
  { month: "Jun 2026", revenue: 2_620_000, bookings: 10 },
  { month: "Jul 2026", revenue: 2_840_000, bookings: 11 },
];

// ─── Top-level summary (used as a fallback if the backend call fails) ────────

export const DUMMY_SUMMARY = {
  total_users: DUMMY_CUSTOMERS.length + 48, // seeded customers + baseline platform users
  total_bookings: DUMMY_BOOKINGS.length + 32,
  pending_bookings: DUMMY_BOOKINGS.filter((b) => b.status === "Pending").length + 5,
  confirmed_bookings: DUMMY_BOOKINGS.filter((b) => b.status === "Confirmed").length + 26,
  completed_bookings: DUMMY_BOOKINGS.filter((b) => b.status === "Completed").length + 14,
  cancelled_bookings: DUMMY_BOOKINGS.filter((b) => b.status === "Cancelled").length + 2,
  revenue: DUMMY_MONTHLY_REVENUE.reduce((sum, m) => sum + m.revenue, 0),
  customer_requests: 12,
  total_vendors: DUMMY_VENDORS.length + 9,
};
