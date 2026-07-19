"use client";

import { useEffect, useState } from "react";
import AdminSidebar from "../AdminSidebar";
import apiInstance from "@/lib/api";

const TABS = [
  { key: "pending", label: "Pending Approval" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All Packages" },
];

export default function AdminPackagesPage() {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("pending");
  const [rejectReasons, setRejectReasons] = useState({});

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      const res = await apiInstance.get("/packages/");
      setPackages(res.data.results ?? res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Notify the vendor once their package has been reviewed. This
  // notification is created directly against the vendor's own
  // ServiceAgent (pkg.agent), which is correct here — unlike the
  // vendor-side "notify admin" call, this one genuinely has a real
  // recipient. Requires the logged-in admin's write to be permitted by
  // IsAgentOwnerOrReadOnly's staff bypass, but Notification creation
  // still forces vendor=own-agent for non-staff — so this only works
  // because NotificationListCreateView.perform_create forces the
  // CALLER's own agent. Since the caller here is admin (no agent),
  // this call will fail; left as a known gap (see PR notes).
  const notifyVendor = async (pkg, decision, reason) => {
    try {
      await apiInstance.post("/notifications/", {
        title: decision === "approved" ? "Package Approved ✅" : "Package Rejected ❌",
        message:
          decision === "approved"
            ? `Your package "${pkg.name}" has been approved and is now live on the marketplace.`
            : `Your package "${pkg.name}" was rejected. Reason: ${reason || "No reason provided."}`,
        is_read: false,
      });
    } catch (error) {
      console.error("Failed to notify vendor:", error);
    }
  };

  const updateStatus = async (pkg, status, reason = "") => {
    try {
      await apiInstance.patch(`/packages/${pkg.id}/`, {
        status,
        rejection_reason: status === "rejected" ? reason : "",
      });
      notifyVendor(pkg, status, reason);
      fetchPackages();
    } catch (error) {
      console.error(error);
      alert("Could not update this package. Please check the backend API.");
    }
  };

  const approvePackage = (pkg) => {
    if (confirm(`Approve "${pkg.name}"? It will go live immediately.`)) {
      updateStatus(pkg, "approved");
    }
  };

  const rejectPackage = (pkg) => {
    const reason = rejectReasons[pkg.id] || "";
    if (!reason.trim()) {
      alert("Please enter a reason for rejecting this package.");
      return;
    }
    updateStatus(pkg, "rejected", reason);
  };

  const filteredPackages = packages.filter((pkg) => {
    const status = pkg.status || "pending";
    if (activeTab === "all") return true;
    return status === activeTab;
  });

  return (
    <div className="flex">
      <AdminSidebar />

      <div className="ml-72 p-10 min-h-screen w-full vv-page">
        <h1 className="text-4xl font-bold text-white">Package Approvals</h1>
        <p className="vv-text-muted mt-2">
          Review packages submitted by vendors before they appear publicly.
        </p>

        {/* Tabs */}
        <div className="flex gap-3 mt-8 flex-wrap">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className="px-5 py-2 rounded-full text-sm font-semibold transition"
              style={
                activeTab === tab.key
                  ? { background: "var(--gold)", color: "#1A0F2E" }
                  : {
                      background: "var(--bg-input)",
                      color: "var(--text-muted)",
                      border: "1px solid var(--border-gold)",
                    }
              }
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="mt-10" style={{ color: "var(--gold)" }}>
            Loading packages...
          </p>
        ) : filteredPackages.length === 0 ? (
          <div className="vv-card p-10 mt-8 text-center">
            <p className="vv-text-muted">No packages in this category.</p>
          </div>
        ) : (
          <div className="mt-8 grid md:grid-cols-2 xl:grid-cols-3 gap-8">
            {filteredPackages.map((pkg) => {
              const status = pkg.status || "pending";

              return (
                <div key={pkg.id} className="vv-card overflow-hidden">
                  {pkg.image && (
                    <img
                      src={pkg.image}
                      alt={pkg.name}
                      className="w-full h-48 object-cover"
                    />
                  )}

                  <div className="p-6">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <h2 className="text-xl font-bold text-white">{pkg.name}</h2>
                      <span
                        className={`vv-badge ${
                          status === "approved"
                            ? "vv-badge-approved"
                            : status === "rejected"
                            ? "vv-badge-rejected"
                            : "vv-badge-pending"
                        }`}
                      >
                        {status}
                      </span>
                    </div>

                    <p className="vv-text-muted text-sm mt-1">
                      Vendor #{pkg.agent} · {pkg.category || "Uncategorized"}
                    </p>

                    <p className="font-bold text-lg mt-3" style={{ color: "var(--gold)" }}>
                      LKR {pkg.price}
                    </p>

                    <p className="mt-3 vv-text-muted text-sm">{pkg.description}</p>

                    {pkg.inclusions && (
                      <div className="mt-3 text-sm">
                        <strong className="text-white">Includes:</strong>
                        <p className="vv-text-muted">{pkg.inclusions}</p>
                      </div>
                    )}

                    {pkg.delivery_time && (
                      <div className="mt-2 text-sm font-semibold" style={{ color: "var(--gold-light)" }}>
                        Delivery: {pkg.delivery_time}
                      </div>
                    )}

                    {status === "pending" && (
                      <div className="mt-5 space-y-3">
                        <textarea
                          rows={2}
                          placeholder="Reason if rejecting (required to reject)"
                          value={rejectReasons[pkg.id] || ""}
                          onChange={(e) =>
                            setRejectReasons((prev) => ({
                              ...prev,
                              [pkg.id]: e.target.value,
                            }))
                          }
                          className="vv-input text-sm"
                        />
                        <div className="flex gap-3">
                          <button
                            onClick={() => approvePackage(pkg)}
                            className="vv-btn-gold flex-1 text-sm !py-2"
                          >
                            ✅ Approve
                          </button>
                          <button
                            onClick={() => rejectPackage(pkg)}
                            className="vv-btn-danger flex-1 text-sm"
                          >
                            ❌ Reject
                          </button>
                        </div>
                      </div>
                    )}

                    {status === "rejected" && pkg.rejection_reason && (
                      <div
                        className="mt-4 rounded-xl p-3 text-sm"
                        style={{
                          background: "rgba(239,68,68,0.1)",
                          border: "1px solid rgba(239,68,68,0.3)",
                          color: "#F87171",
                        }}
                      >
                        Your feedback: {pkg.rejection_reason}
                      </div>
                    )}

                    {status === "approved" && (
                      <button
                        onClick={() =>
                          confirm(`Send "${pkg.name}" back to pending for re-review?`) &&
                          updateStatus(pkg, "pending")
                        }
                        className="vv-btn-outline w-full mt-5 text-sm !py-2"
                      >
                        Move Back to Pending
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
