'use client';

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";

interface Vendor {
  id: number;
  name: string;
  business_id: string;
  category: string;
  contact: string;
  description: string;
  status: string;
  verified: boolean;
}

interface Package {
  id: number;
  name: string;
  category: string;
  price: string;
  status: string;
  delivery_time: string;
}

interface Availability {
  id: number;
  date: string;
  is_blocked: boolean;
  booking_reason: string;
}

// These endpoints are shared with vendor-facing/public pages (marketplace,
// vendor-dashboard) whose own pagination behavior must not change — so
// rather than touching the views, this admin-only panel follows every
// page itself to make sure nothing is silently truncated at PAGE_SIZE.
async function fetchAllPages<T>(url: string): Promise<T[]> {
  const all: T[] = [];
  let next: string | null = url;
  while (next) {
    const res: { data: { results?: T[]; next?: string | null } } = await api.get(next);
    const page = res.data.results ?? (res.data as unknown as T[]);
    all.push(...page);
    next = res.data.next ?? null;
  }
  return all;
}

export default function VendorPortalPanel() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [packageCounts, setPackageCounts] = useState<Record<number, number>>({});
  const [selected, setSelected] = useState<Vendor | null>(null);
  const [packages, setPackages] = useState<Package[]>([]);
  const [availability, setAvailability] = useState<Availability[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadVendors = async () => {
    try {
      const rows = await fetchAllPages<Vendor>("/vendors/");
      setVendors(rows);

      const counts = await Promise.all(
        rows.map((v) =>
          api
            .get(`/packages/?agent=${v.id}`)
            .then((res) => {
              const count = res.data.count ?? (res.data.results ?? res.data).length;
              return [v.id, count] as const;
            })
            .catch(() => [v.id, 0] as const)
        )
      );
      setPackageCounts(Object.fromEntries(counts));
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    loadVendors();
  }, []);

  const openVendor = async (vendor: Vendor) => {
    setSelected(vendor);
    setDetailLoading(true);
    try {
      const [pkgs, slots] = await Promise.all([
        fetchAllPages<Package>(`/packages/?agent=${vendor.id}`),
        fetchAllPages<Availability>(`/availability/?agent=${vendor.id}`),
      ]);
      setPackages(pkgs);
      setAvailability(slots);
    } catch (err) {
      console.log(err);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FCFBF7] via-[#F4F1EA] to-[#EAE4DD] p-6 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-start justify-between gap-4 mb-2">
          <h1 className="text-3xl font-bold text-[#3A0E24]">Vendor Portal</h1>
          <Link href="/bookings_admin/dashboard" className="text-gray-500 hover:text-red-900 text-sm font-semibold shrink-0">
            ← Back to Dashboard
          </Link>
        </div>
        <p className="text-[#8A4258] mb-6">
          Read-only view of every registered vendor — click a row to see their packages and availability.
        </p>

        <table className="w-full border bg-white/80 rounded-2xl overflow-hidden mb-8">
          <thead>
            <tr>
              <th className="border p-2">Business Name</th>
              <th className="border p-2">Category</th>
              <th className="border p-2">Status</th>
              <th className="border p-2">Verified</th>
              <th className="border p-2">Packages</th>
            </tr>
          </thead>
          <tbody>
            {vendors.map((vendor) => (
              <tr
                key={vendor.id}
                className="cursor-pointer hover:bg-[#F4F1EA]"
                onClick={() => openVendor(vendor)}
              >
                <td className="border p-2">{vendor.name}</td>
                <td className="border p-2">{vendor.category || "—"}</td>
                <td className="border p-2">{vendor.status}</td>
                <td className="border p-2">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      vendor.verified
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {vendor.verified ? "Verified" : "Unverified"}
                  </span>
                </td>
                <td className="border p-2">{packageCounts[vendor.id] ?? "…"}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {selected && (
          <div className="bg-white/80 backdrop-blur-md p-6 rounded-3xl border border-[#651D32]/20 shadow-sm">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-[#3A0E24]">{selected.name}</h2>
                <p className="text-[#8A4258] text-sm">
                  {selected.category || "—"} · {selected.contact}
                </p>
              </div>
              <button
                className="text-sm text-[#8A4258] underline"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
            <p className="text-sm text-[#4E1626] mb-6">{selected.description}</p>

            {detailLoading ? (
              <p className="text-[#8A4258]">Loading…</p>
            ) : (
              <>
                <h3 className="font-bold text-[#4E1626] mb-2">Packages</h3>
                <table className="w-full border mb-6">
                  <thead>
                    <tr>
                      <th className="border p-2">Name</th>
                      <th className="border p-2">Category</th>
                      <th className="border p-2">Price</th>
                      <th className="border p-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {packages.length === 0 && (
                      <tr>
                        <td className="border p-2 text-center text-[#8A4258]" colSpan={4}>
                          No packages yet
                        </td>
                      </tr>
                    )}
                    {packages.map((pkg) => (
                      <tr key={pkg.id}>
                        <td className="border p-2">{pkg.name}</td>
                        <td className="border p-2">{pkg.category || "—"}</td>
                        <td className="border p-2">LKR {pkg.price}</td>
                        <td className="border p-2">{pkg.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <h3 className="font-bold text-[#4E1626] mb-2">Blocked / Booked Dates</h3>
                <table className="w-full border">
                  <thead>
                    <tr>
                      <th className="border p-2">Date</th>
                      <th className="border p-2">Blocked</th>
                      <th className="border p-2">Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {availability.length === 0 && (
                      <tr>
                        <td className="border p-2 text-center text-[#8A4258]" colSpan={3}>
                          No blocked dates
                        </td>
                      </tr>
                    )}
                    {availability.map((slot) => (
                      <tr key={slot.id}>
                        <td className="border p-2">{slot.date}</td>
                        <td className="border p-2">{slot.is_blocked ? "Yes" : "No"}</td>
                        <td className="border p-2">{slot.booking_reason || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
