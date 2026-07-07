"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminSidebar from "./AdminSidebar";

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0,
  });
  const [recentPending, setRecentPending] = useState([]);

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/packages/");
      const data = await response.json();
      const list = data.results ?? data;

      const pending = list.filter((p) => (p.status || "pending") === "pending");
      const approved = list.filter((p) => p.status === "approved");
      const rejected = list.filter((p) => p.status === "rejected");

      setStats({
        pending: pending.length,
        approved: approved.length,
        rejected: rejected.length,
        total: list.length,
      });

      setRecentPending(pending.slice(0, 5));
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ label, value, color }) => (
    <div className="vv-card p-8">
      <h3 className="vv-text-muted">{label}</h3>
      <p className="text-5xl font-bold mt-3" style={{ color }}>
        {value}
      </p>
    </div>
  );

  return (
    <div className="flex">
      <AdminSidebar />

      <div className="ml-72 p-10 min-h-screen w-full vv-page">
        <h1 className="text-5xl font-bold text-white">Admin Dashboard</h1>
        <p className="vv-text-muted mt-2">
          Review vendor submissions and keep the marketplace curated.
        </p>

        {loading ? (
          <p className="mt-10" style={{ color: "var(--gold)" }}>
            Loading dashboard...
          </p>
        ) : (
          <>
            <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-8 mt-10">
              <StatCard label="Pending Approval" value={stats.pending} color="var(--gold)" />
              <StatCard label="Approved Packages" value={stats.approved} color="var(--success)" />
              <StatCard label="Rejected Packages" value={stats.rejected} color="var(--danger)" />
              <StatCard label="Total Packages" value={stats.total} color="#FFFFFF" />
            </div>

            {/* Recent submissions awaiting review */}
            <div className="mt-12">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <h2 className="text-3xl font-bold text-white">
                  Awaiting Your Review
                </h2>
                <Link href="/marketplace/admin/packages" className="vv-btn-gold text-sm !py-2 !px-5">
                  Open Approval Queue →
                </Link>
              </div>

              <div className="space-y-5 mt-6">
                {recentPending.length === 0 ? (
                  <div className="vv-card p-8">
                    <p className="vv-text-muted">
                      🎉 Nothing pending right now — every submitted package
                      has been reviewed.
                    </p>
                  </div>
                ) : (
                  recentPending.map((pkg) => (
                    <div
                      key={pkg.id}
                      className="vv-card p-6 flex items-center justify-between flex-wrap gap-4"
                    >
                      <div>
                        <h3 className="text-xl font-bold text-white">{pkg.name}</h3>
                        <p className="vv-text-muted text-sm mt-1">
                          Submitted by Vendor #{pkg.agent} · LKR {pkg.price}
                        </p>
                      </div>
                      <span className="vv-badge vv-badge-pending">Pending Approval</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
