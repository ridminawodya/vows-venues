"use client";

import { useEffect, useState } from "react";
import VendorSidebar from "../../VendorSidebar";

const CATEGORY_OPTIONS = [
  "Photography",
  "Catering",
  "Decoration",
  "Music",
  "Makeup",
  "Venue",
  "Transport",
  "Cake",
  "Dress",
  "Jewellery",
  "Planning",
];

const STATUS_BADGE = {
  pending: { label: "Pending Approval", className: "vv-badge-pending" },
  approved: { label: "Approved", className: "vv-badge-approved" },
  rejected: { label: "Rejected", className: "vv-badge-rejected" },
};

export default function PackagesPage() {

  const vendorId = 1;

  const [packages, setPackages] = useState([]);

  const [editingId, setEditingId] = useState(null);

  const [newPackage, setNewPackage] = useState({
    name: "",
    category: "",
    price: "",
    image: "",
    description: "",
    inclusions: "",
    deliveryTime: "",
  });

  // Load packages
  const fetchPackages = async () => {
    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/packages/"
      );

      const data = await response.json();

      setPackages(data.results??data);

    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchPackages();
  }, []);

  const handleChange = (e) => {
    setNewPackage({
      ...newPackage,
      [e.target.name]: e.target.value,
    });
  };

  // Edit Package
  const editPackage = (pkg) => {

    setEditingId(pkg.id);

    setNewPackage({
      name: pkg.name,
      category: pkg.category || "",
      price: pkg.price,
      image: pkg.image || "",
      description: pkg.description,
      inclusions: pkg.inclusions || "",
      deliveryTime: pkg.delivery_time || "",
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Notify admin whenever a vendor submits/updates a package for approval
  const notifyAdmin = async (packageName, isEdit) => {
    try {
      await fetch("http://127.0.0.1:8000/api/notifications/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          audience: "admin",
          vendor: vendorId,
          title: isEdit ? "Package Updated — Approval Needed" : "New Package Submitted",
          message: `Vendor #${vendorId} ${isEdit ? "updated" : "submitted"} the package "${packageName}". Please review and approve or reject it.`,
          is_read: false,
        }),
      });
    } catch (error) {
      // Non-blocking: package save should still succeed even if the
      // notification call fails (e.g. backend endpoint not ready yet).
      console.error("Failed to notify admin:", error);
    }
  };

  // Add or Update Package
  const savePackage = async () => {

    if (
      !newPackage.name ||
      !newPackage.price ||
      !newPackage.description
    ) {
      alert("Please fill required fields");
      return;
    }

    try {

      let response;

      const payload = {
        agent: 1,
        name: newPackage.name,
        category: newPackage.category,
        price: newPackage.price,
        image: newPackage.image,
        description: newPackage.description,
        inclusions: newPackage.inclusions,
        delivery_time: newPackage.deliveryTime,
        // Every new/edited package goes back to "pending" and must be
        // reviewed by an admin before it appears on the public site.
        status: "pending",
      };

      const isEdit = Boolean(editingId);

      if (isEdit) {

        response = await fetch(
          `http://127.0.0.1:8000/api/packages/${editingId}/`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          }
        );

      } else {

        response = await fetch(
          "http://127.0.0.1:8000/api/packages/",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          }
        );
      }

      if (response.ok) {

        alert(
          isEdit
            ? "Package updated and sent for admin re-approval."
            : "Package submitted! It will go live once an admin approves it."
        );

        // Let the admin know a package is waiting for review
        notifyAdmin(newPackage.name, isEdit);

        setEditingId(null);

        setNewPackage({
          name: "",
          category: "",
          price: "",
          image: "",
          description: "",
          inclusions: "",
          deliveryTime: "",
        });

        fetchPackages();

      } else {
        alert("Something went wrong");
      }

    } catch (error) {
      console.error(error);
    }
  };

  // Delete Package
  const deletePackage = async (id) => {

    const confirmDelete = confirm(
      "Are you sure you want to delete this package?"
    );

    if (!confirmDelete) return;

    try {

      const response = await fetch(
        `http://127.0.0.1:8000/api/packages/${id}/`,
        {
          method: "DELETE",
        }
      );

      if (response.ok) {
        fetchPackages();
      }

    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="flex">

      <VendorSidebar />

      <div className="ml-72 p-10 min-h-screen w-full vv-page">

        <h1 className="text-4xl font-bold text-white">
          Manage Packages
        </h1>

        {/* Approval workflow notice */}
        <div
          className="mt-4 rounded-2xl p-4 text-sm"
          style={{ background: "var(--gold-soft)", border: "1px solid var(--border-gold)", color: "var(--gold-light)" }}
        >
          ℹ️ Every new or edited package is sent to the admin team for
          review. It will only appear to customers on the public site
          once it has been <strong>approved</strong>.
        </div>

        {/* Form */}

        <div className="vv-card p-8 mt-8">

          <h2 className="text-2xl font-semibold text-white mb-6">
            {editingId
              ? "Edit Package"
              : "Add New Package"}
          </h2>

          <div className="grid md:grid-cols-2 gap-5">

            <input
              type="text"
              name="name"
              placeholder="Package Name"
              value={newPackage.name}
              onChange={handleChange}
              className="vv-input"
            />

            {/* Category select */}
            <select
              name="category"
              value={newPackage.category}
              onChange={handleChange}
              className="vv-input"
            >
              <option value="">Select Category</option>
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <input
              type="number"
              name="price"
              placeholder="Price"
              value={newPackage.price}
              onChange={handleChange}
              className="vv-input"
            />

            <input
              type="text"
              name="image"
              placeholder="Image URL"
              value={newPackage.image}
              onChange={handleChange}
              className="vv-input"
            />

            <input
              type="text"
              name="deliveryTime"
              placeholder="Delivery Time"
              value={newPackage.deliveryTime}
              onChange={handleChange}
              className="vv-input"
            />

          </div>

          <textarea
            name="description"
            placeholder="Description"
            value={newPackage.description}
            onChange={handleChange}
            rows="3"
            className="vv-input mt-5"
          />

          <textarea
            name="inclusions"
            placeholder="Inclusions"
            value={newPackage.inclusions}
            onChange={handleChange}
            rows="3"
            className="vv-input mt-5"
          />

          <button onClick={savePackage} className="vv-btn-gold mt-6">
            {editingId
              ? "Update Package"
              : "Submit for Approval"}
          </button>

        </div>

        {/* Package List */}

        <div className="mt-10 grid md:grid-cols-2 xl:grid-cols-3 gap-8">

          {packages.map((pkg) => {
            const status = pkg.status || "pending";
            const badge = STATUS_BADGE[status] || STATUS_BADGE.pending;

            return (
              <div key={pkg.id} className="vv-card overflow-hidden">

                {pkg.image && (
                  <img
                    src={pkg.image}
                    alt={pkg.name}
                    className="w-full h-56 object-cover"
                  />
                )}

                <div className="p-6">

                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <h2 className="text-2xl font-bold text-white">
                      {pkg.name}
                    </h2>

                    <span className={`vv-badge ${badge.className}`}>
                      {badge.label}
                    </span>
                  </div>

                  <p className="font-bold text-xl mt-2" style={{ color: "var(--gold)" }}>
                    LKR {pkg.price}
                  </p>

                  <p className="mt-4 vv-text-muted">
                    {pkg.description}
                  </p>

                  <div className="mt-4">
                    <strong className="text-white">Includes:</strong>
                    <p className="vv-text-muted">{pkg.inclusions}</p>
                  </div>

                  <div className="mt-3 text-sm font-semibold" style={{ color: "var(--gold-light)" }}>
                    Delivery: {pkg.delivery_time}
                  </div>

                  {status === "rejected" && pkg.rejection_reason && (
                    <div
                      className="mt-4 rounded-xl p-3 text-sm"
                      style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#F87171" }}
                    >
                      Admin feedback: {pkg.rejection_reason}
                    </div>
                  )}

                  <div className="flex gap-3 mt-6">

                    <button
                      onClick={() => editPackage(pkg)}
                      className="vv-btn-outline text-sm !py-2"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => deletePackage(pkg.id)}
                      className="vv-btn-danger"
                    >
                      Delete
                    </button>

                  </div>

                </div>

              </div>
            );
          })}

        </div>

      </div>

    </div>
  );
}
