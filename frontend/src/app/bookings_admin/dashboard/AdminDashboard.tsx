'use client';
// Change this to match your backend's "api/" prefix
const API_BASE = "http://127.0.0.1:8000/api";
import { useState } from "react";
import {
  CheckCircle,
  Store,
  BarChart3,
  Clock,
  Star,
  Eye,
  Trash2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Heart,
  Users,
  DollarSign,
} from "lucide-react";
import { ViewType } from "../NavigationMenu";

// ─── Dummy Data ───────────────────────────────────────────────────────────────

const DUMMY_STATS = {
  pending_bookings: 7,
  total_bookings: 42,
  confirmed_bookings: 31,
  revenue: 2_840_000,
  customer_requests: 12,
};

interface VendorPackage {
  id: number;
  vendorName: string;
  packageName: string;
  price: number;
  capacity: number;
  location: string;
  venue: boolean;
  catering: boolean;
  photography: boolean;
  decoration: boolean;
  music: boolean;
  makeup: boolean;
  transport: boolean;
  cake: boolean;
  dress: boolean;
  jewellery: boolean;
  planner: boolean;
  hall: boolean;
  status: "Pending" | "Approved" | "Rejected";
  submittedDate: string;
  rating: number;
  contact: string;
  description: string;
}

const DUMMY_PACKAGES: VendorPackage[] = [
  {
    id: 1,
    vendorName: "Elegant Events Co.",
    packageName: "Royal Gold Package",
    price: 850000,
    capacity: 300,
    location: "Colombo",
    venue: true, catering: true, photography: true, decoration: true,
    music: true, makeup: true, transport: true, cake: true,
    dress: false, jewellery: false, planner: true, hall: true,
    status: "Pending",
    submittedDate: "2026-06-20",
    rating: 4.8,
    contact: "info@elegantevents.lk",
    description: "Full luxury wedding experience with premium catering, 5-star venue, and complete coordination.",
  },
  {
    id: 2,
    vendorName: "Dream Day Planners",
    packageName: "Classic Bloom Package",
    price: 480000,
    capacity: 150,
    location: "Kandy",
    venue: true, catering: true, photography: true, decoration: true,
    music: false, makeup: true, transport: false, cake: true,
    dress: true, jewellery: false, planner: false, hall: false,
    status: "Approved",
    submittedDate: "2026-06-15",
    rating: 4.5,
    contact: "contact@dreamday.lk",
    description: "Traditional Kandyan wedding package with floral arrangements and photography.",
  },
  {
    id: 3,
    vendorName: "Sunrise Weddings",
    packageName: "Garden Romance",
    price: 320000,
    capacity: 100,
    location: "Galle",
    venue: true, catering: false, photography: true, decoration: true,
    music: true, makeup: false, transport: false, cake: false,
    dress: false, jewellery: false, planner: false, hall: false,
    status: "Pending",
    submittedDate: "2026-06-22",
    rating: 4.2,
    contact: "hello@sunrisewed.lk",
    description: "Outdoor beachside garden ceremony package with photography and sound.",
  },
  {
    id: 4,
    vendorName: "Grand Celebrations",
    packageName: "Diamond Elite",
    price: 1_200_000,
    capacity: 500,
    location: "Colombo",
    venue: true, catering: true, photography: true, decoration: true,
    music: true, makeup: true, transport: true, cake: true,
    dress: true, jewellery: true, planner: true, hall: true,
    status: "Approved",
    submittedDate: "2026-06-10",
    rating: 4.9,
    contact: "vip@grandcelebrations.lk",
    description: "All-inclusive ultra-premium package with every service covered end-to-end.",
  },
  {
    id: 5,
    vendorName: "Simple Vows",
    packageName: "Budget Bliss",
    price: 180000,
    capacity: 80,
    location: "Negombo",
    venue: false, catering: true, photography: true, decoration: false,
    music: false, makeup: false, transport: false, cake: true,
    dress: false, jewellery: false, planner: false, hall: false,
    status: "Rejected",
    submittedDate: "2026-06-05",
    rating: 3.1,
    contact: "info@simplevows.lk",
    description: "Entry-level catering and photography package for small ceremonies.",
  },
];

interface CustomerReq {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  weddingDate: string;
  location: string;
  guestCount: number;
  budget: number;
  venue: boolean;
  catering: boolean;
  photography: boolean;
  decoration: boolean;
  music: boolean;
  makeup: boolean;
  transport: boolean;
  cake: boolean;
  dress: boolean;
  jewellery: boolean;
  planner: boolean;
  hall: boolean;
  notes: string;
  submittedAt: string;
  status: "Pending" | "Matched" | "Assigned";
  assignedPackage?: string;
}

const DUMMY_CUSTOMERS: CustomerReq[] = [
  {
    id: 101,
    fullName: "Nimasha Perera",
    email: "nimasha@gmail.com",
    phone: "0771234567",
    weddingDate: "2026-09-14",
    location: "Colombo",
    guestCount: 250,
    budget: 900000,
    venue: true, catering: true, photography: true, decoration: true,
    music: true, makeup: true, transport: true, cake: true,
    dress: false, jewellery: false, planner: true, hall: true,
    notes: "Prefer indoor grand hall.",
    submittedAt: "2026-06-25",
    status: "Pending",
  },
  {
    id: 102,
    fullName: "Kasun Silva",
    email: "kasun@gmail.com",
    phone: "0772345678",
    weddingDate: "2026-08-20",
    location: "Kandy",
    guestCount: 120,
    budget: 500000,
    venue: true, catering: true, photography: true, decoration: true,
    music: false, makeup: true, transport: false, cake: true,
    dress: true, jewellery: false, planner: false, hall: false,
    notes: "Traditional ceremony preferred.",
    submittedAt: "2026-06-24",
    status: "Matched",
    assignedPackage: "Classic Bloom Package",
  },
];

// ─── Scoring Algorithm ───────────────────────────────────────────────────────

function calculateScore(customer: CustomerReq, pkg: VendorPackage): number {
  let score = 0;
  if (customer.venue && pkg.venue) score += 25;
  if (customer.catering && pkg.catering) score += 20;
  if (customer.photography && pkg.photography) score += 15;
  if (customer.decoration && pkg.decoration) score += 15;
  if (customer.music && pkg.music) score += 10;
  if (customer.makeup && pkg.makeup) score += 10;
  if (customer.transport && pkg.transport) score += 5;
  if (customer.cake && pkg.cake) score += 5;
  if (customer.dress && pkg.dress) score += 3;
  if (customer.jewellery && pkg.jewellery) score += 3;
  if (customer.planner && pkg.planner) score += 3;
  if (customer.hall && pkg.hall) score += 3;
  if (pkg.price <= customer.budget) score += 5;
  if (pkg.capacity >= customer.guestCount) score += 3;
  return score;
}

function recommendPackages(customer: CustomerReq, packages: VendorPackage[]) {
  const approved = packages.filter((p) => p.status === "Approved");
  const scored = approved.map((pkg) => ({
    package: pkg,
    score: calculateScore(customer, pkg),
    match: Math.min(100, Math.round((calculateScore(customer, pkg) / 125) * 100)),
  }));
  return scored.sort((a, b) => b.score - a.score).slice(0, 3);
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    Approved: "bg-green-100 text-green-700",
    Pending: "bg-yellow-100 text-yellow-700",
    Rejected: "bg-red-100 text-red-700",
    Matched: "bg-blue-100 text-blue-700",
    Assigned: "bg-purple-100 text-purple-700",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${colors[status] ?? "bg-gray-100 text-gray-600"}`}>
      {status}
    </span>
  );
}

function ServiceTag({ active, label }: { active: boolean; label: string }) {
  return active ? (
    <span className="bg-[#6B21A8]/10 text-[#6B21A8] px-2 py-0.5 rounded-full text-[10px] font-semibold">
      {label}
    </span>
  ) : null;
}

// ─── Vendor Packages Panel ───────────────────────────────────────────────────

function VendorPackagesPanel() {
  const [packages, setPackages] = useState<VendorPackage[]>(DUMMY_PACKAGES);
  const [selectedVendor, setSelectedVendor] = useState<VendorPackage | null>(null);
  const [filter, setFilter] = useState<"All" | "Pending" | "Approved" | "Rejected">("All");

  const filtered = filter === "All" ? packages : packages.filter((p) => p.status === filter);

  const updateStatus = (id: number, status: "Approved" | "Rejected") => {
    setPackages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status } : p))
    );
    if (selectedVendor?.id === id) setSelectedVendor((v) => v && { ...v, status });
  };

  const removePackage = (id: number) => {
    setPackages((prev) => prev.filter((p) => p.id !== id));
    if (selectedVendor?.id === id) setSelectedVendor(null);
  };

  const serviceLabels: (keyof VendorPackage)[] = [
    "venue", "catering", "photography", "decoration", "music",
    "makeup", "transport", "cake", "dress", "jewellery", "planner", "hall",
  ];

  return (
    <div>
      {/* Filter tabs */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {(["All", "Pending", "Approved", "Rejected"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
              filter === f
                ? "bg-gradient-to-r from-[#8b5cf6] to-[#D4AF37] text-[#0F051A] border-transparent"
                : "bg-[#170a2e]/60 text-white/60 border-white/10 hover:bg-[#170a2e]"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((pkg) => (
          <div key={pkg.id} className="border border-[#C5A059]/15 rounded-2xl p-4 bg-[#FDFBF7]">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-[#3B0764] truncate">{pkg.packageName}</p>
                  <StatusBadge status={pkg.status} />
                </div>
                <p className="text-xs text-gray-500 mt-0.5">{pkg.vendorName} · {pkg.location}</p>
                <div className="flex items-center gap-3 mt-1 text-xs text-gray-600">
                  <span className="flex items-center gap-1">
                    <DollarSign size={11} />
                    LKR {pkg.price.toLocaleString()}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users size={11} />
                    Up to {pkg.capacity}
                  </span>
                  <span className="flex items-center gap-1 text-yellow-600">
                    <Star size={11} fill="currentColor" />
                    {pkg.rating}
                  </span>
                </div>
              </div>

              <div className="flex gap-1 shrink-0">
                <button
                  onClick={() => setSelectedVendor(selectedVendor?.id === pkg.id ? null : pkg)}
                  className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600"
                  title="View details"
                >
                  <Eye size={15} />
                </button>
                {pkg.status !== "Approved" && (
                  <button
                    onClick={() => updateStatus(pkg.id, "Approved")}
                    className="p-1.5 rounded-lg hover:bg-green-50 text-green-600"
                    title="Approve"
                  >
                    <CheckCircle size={15} />
                  </button>
                )}
                {pkg.status !== "Rejected" && (
                  <button
                    onClick={() => updateStatus(pkg.id, "Rejected")}
                    className="p-1.5 rounded-lg hover:bg-yellow-50 text-yellow-600"
                    title="Reject"
                  >
                    <XCircle size={15} />
                  </button>
                )}
                <button
                  onClick={() => removePackage(pkg.id)}
                  className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                  title="Remove"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            {/* Expanded vendor detail */}
            {selectedVendor?.id === pkg.id && (
              <div className="mt-3 pt-3 border-t border-gray-200">
                <p className="text-xs text-gray-600 mb-2">{pkg.description}</p>
                <p className="text-xs text-gray-500 mb-2">
                  📧 {pkg.contact} · Submitted: {pkg.submittedDate}
                </p>
                <div className="flex flex-wrap gap-1">
                  {serviceLabels.map((s) => (
                    <ServiceTag key={s} active={!!pkg[s]} label={s.charAt(0).toUpperCase() + s.slice(1)} />
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}

        {filtered.length === 0 && (
          <p className="text-center text-sm text-white/40 py-6">No packages in this category.</p>
        )}
      </div>
    </div>
  );
}

// ─── Customer Requirements + Matching Panel ───────────────────────────────────

function PackageMatchingPanel() {
  const [customers, setCustomers] = useState<CustomerReq[]>(DUMMY_CUSTOMERS);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [recommendations, setRecommendations] = useState<
    Record<number, { package: VendorPackage; score: number; match: number }[]>
  >({});

  const findBestPackages = (customer: CustomerReq) => {
    const recs = recommendPackages(customer, DUMMY_PACKAGES);
    setRecommendations((prev) => ({ ...prev, [customer.id]: recs }));
    setExpanded(customer.id);
  };

  const assignPackage = (customerId: number, packageName: string) => {
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customerId ? { ...c, status: "Assigned", assignedPackage: packageName } : c
      )
    );
    setRecommendations((prev) => {
      const copy = { ...prev };
      delete copy[customerId];
      return copy;
    });
    setExpanded(null);
  };

  return (
    <div className="space-y-4">
      {customers.map((customer) => (
        <div key={customer.id} className="border border-[#C5A059]/15 rounded-2xl bg-[#FDFBF7] overflow-hidden">
          <div className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-[#3B0764]">{customer.fullName}</p>
                  <StatusBadge status={customer.status} />
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  {customer.email} · {customer.phone}
                </p>
                <div className="flex gap-3 mt-1 text-xs text-gray-600 flex-wrap">
                  <span>📅 {customer.weddingDate}</span>
                  <span>📍 {customer.location}</span>
                  <span>👥 {customer.guestCount} guests</span>
                  <span>💰 LKR {customer.budget.toLocaleString()}</span>
                </div>
                {customer.assignedPackage && (
                  <p className="text-xs text-purple-700 font-semibold mt-1">
                    ✅ Assigned: {customer.assignedPackage}
                  </p>
                )}
              </div>
              <button
                onClick={() =>
                  expanded === customer.id
                    ? setExpanded(null)
                    : setExpanded(customer.id)
                }
                className="text-gray-400 hover:text-gray-600"
              >
                {expanded === customer.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
            </div>

            {expanded === customer.id && (
              <div className="mt-3 pt-3 border-t border-gray-200">
                {customer.notes && (
                  <p className="text-xs text-gray-600 mb-2 italic">"{customer.notes}"</p>
                )}

                {customer.status !== "Assigned" && (
                  <button
                    onClick={() => findBestPackages(customer)}
                    className="mb-3 bg-gradient-to-r from-[#8b5cf6] to-[#D4AF37] text-[#0F051A] text-xs px-4 py-2 rounded-xl font-semibold hover:brightness-110 transition-all"
                  >
                    🔍 Find Best Packages
                  </button>
                )}

                {recommendations[customer.id] && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                      Top Matching Packages
                    </p>
                    {recommendations[customer.id].map(({ package: pkg, score, match }, idx) => (
                      <div
                        key={pkg.id}
                        className="bg-white border rounded-xl p-3 flex items-center justify-between gap-2"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#6B21A8]">#{idx + 1}</span>
                            <p className="text-sm font-semibold text-[#3B0764] truncate">
                              {pkg.packageName}
                            </p>
                          </div>
                          <p className="text-xs text-gray-500">{pkg.vendorName}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="flex-1 bg-gray-200 rounded-full h-1.5">
                              <div
                                className="bg-[#6B21A8] h-1.5 rounded-full"
                                style={{ width: `${match}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold text-[#6B21A8]">{match}%</span>
                          </div>
                          <p className="text-xs text-gray-600 mt-0.5">
                            LKR {pkg.price.toLocaleString()} · Score: {score}
                          </p>
                        </div>
                        <button
                          onClick={() => assignPackage(customer.id, pkg.packageName)}
                          className="shrink-0 bg-[#3B0764] text-white text-xs px-3 py-1.5 rounded-lg font-semibold hover:bg-[#6B21A8] transition-colors"
                        >
                          Assign
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ))}

      {customers.length === 0 && (
        <p className="text-center text-sm text-white/40 py-6">No customer requests yet.</p>
      )}
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function AdminDashboard({
  onNavigate,
}: {
  onNavigate: (view: ViewType) => void;
}) {
  const stats = DUMMY_STATS;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f0620] via-[#170a2e] to-[#1e0f38] p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-[#ceb8df]">Admin Command Center</h1>
          <p className="text-white/50 mt-2">Manage vendor packages, customer requests, and analytics</p>
        </div>

        {/* Stats */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Pending Bookings", value: stats.pending_bookings, icon: <Clock className="text-[#D4AF37]" size={28} /> },
            { label: "Total Bookings", value: stats.total_bookings, icon: <BarChart3 className="text-[#D4AF37]" size={28} /> },
            { label: "Customer Requests", value: stats.customer_requests, icon: <Heart className="text-[#D4AF37]" size={28} /> },
            { label: "Revenue (LKR)", value: `${(stats.revenue / 1_000_000).toFixed(1)}M`, icon: <DollarSign className="text-[#D4AF37]" size={28} /> },
          ].map(({ label, value, icon }) => (
            <div key={label} className="bg-[#1e0f38]/70 backdrop-blur-md p-5 rounded-3xl border border-[#C5A059]/20 shadow-sm">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-white/50 text-sm">{label}</p>
                  <h2 className="text-2xl font-bold text-[#f2e9d8]">{value}</h2>
                </div>
                {icon}
              </div>
            </div>
          ))}
        </section>

        {/* Main panels */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Vendor Packages */}
          <div className="bg-[#1e0f38]/70 backdrop-blur-md p-6 rounded-3xl border border-[#C5A059]/20 shadow-sm">
            <h2 className="text-[#dfc07a] text-xl font-bold flex items-center gap-2 mb-5">
              <Store className="text-[#D4AF37]" />
              Vendor Package Review
            </h2>
            <VendorPackagesPanel />
          </div>

          {/* Customer Requirements + Matching */}
          <div className="bg-[#1e0f38]/70 backdrop-blur-md p-6 rounded-3xl border border-[#C5A059]/20 shadow-sm">
            <h2 className="text-[#dfc07a] text-xl font-bold flex items-center gap-2 mb-5">
              <CheckCircle className="text-[#D4AF37]" />
              Customer Requirements & Matching
            </h2>
            <PackageMatchingPanel />
          </div>
        </section>

        {/* Reports CTA */}
        <div className="mt-8 flex justify-end">
          <button
            onClick={() => onNavigate("reports")}
            className="bg-gradient-to-r from-[#8b5cf6] to-[#D4AF37] text-[#0F051A] px-8 py-3 rounded-2xl font-semibold hover:brightness-110 transition-all"
          >
            View Analytics Reports →
          </button>
        </div>
      </div>
    </div>
  );
}