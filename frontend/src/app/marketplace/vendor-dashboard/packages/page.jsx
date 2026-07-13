"use client";

import { useEffect, useState } from "react";
import VendorSidebar from "../../VendorSidebar";

const STATUS_BADGE = {
  pending: { label: "Pending Approval", className: "vv-badge-pending" },
  approved: { label: "Approved", className: "vv-badge-approved" },
  rejected: { label: "Rejected", className: "vv-badge-rejected" },
};

export default function PackagesPage() {

  const vendorId = 1;

  const [vendorCategories, setVendorCategories] = useState([]);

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

  // --- Inner "Category" table state (matches the sketch) ---
  // Lets the vendor add multiple category + description rows before
  // submitting the package. Each row shows in the inner table with a
  // delete action.
  const [tempCategory, setTempCategory] = useState("");
  const [tempDescription, setTempDescription] = useState("");
  const [categoryEntries, setCategoryEntries] = useState([]);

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

  // Load vendor's approved categories
  const fetchVendorCategories = async () => {
    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/vendors/${vendorId}/`
      );

      if (!response.ok) {
        throw new Error("Vendor not found");
      }

      const data = await response.json();

      if (data.category) {
        setVendorCategories(
          data.category
            .split(",")
            .map((item) => item.trim())
        );
      } else {
        setVendorCategories([]);
      }
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchPackages();
    fetchVendorCategories();
  }, []);

  const handleChange = (e) => {
    setNewPackage({
      ...newPackage,
      [e.target.name]: e.target.value,
    });
  };

  // Handle image file selection (png/jpg only). Reads the file and
  // converts it to a base64 data URL so it can be sent as a plain
  // string inside the existing JSON payload, and used directly for
  // the <img src="..."> preview.
  const handleImageChange = (e) => {
    const file = e.target.files && e.target.files[0];

    if (!file) return;

    const allowedTypes = ["image/png", "image/jpeg", "image/jpg"];

    if (!allowedTypes.includes(file.type)) {
      alert("Please select a PNG or JPG image");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setNewPackage((prev) => ({
        ...prev,
        image: reader.result,
      }));
    };

    reader.onerror = () => {
      alert("Failed to read the selected image");
    };

    reader.readAsDataURL(file);
  };

  // --- Inner table handlers ---

  const addCategoryEntry = () => {
    if (!tempCategory || !tempDescription) {
      alert("Please select a category and add a description");
      return;
    }

    const entry = {
      id: Date.now(),
      category: tempCategory,
      description: tempDescription,
    };

    setCategoryEntries([...categoryEntries, entry]);

    setTempCategory("");
    setTempDescription("");
  };

  const removeCategoryEntry = (id) => {
    setCategoryEntries(categoryEntries.filter((entry) => entry.id !== id));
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

    // Rebuild the inner table rows from the saved category_details
    // (if the backend returns them) so the vendor can keep editing.
    if (pkg.category_details) {
      try {
        const parsed = JSON.parse(pkg.category_details);
        setCategoryEntries(Array.isArray(parsed) ? parsed : []);
      } catch (error) {
        setCategoryEntries([]);
      }
    } else {
      setCategoryEntries([]);
    }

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
      categoryEntries.length === 0
    ) {
      alert("Please fill required fields and add at least one category");
      return;
    }

    try {

      let response;

      // Combine the categories added in the inner table into a single
      // comma-separated string for the main "category" field, and build
      // the description/inclusions text straight from those rows since
      // the standalone description/inclusions fields were removed.
      const combinedCategories = categoryEntries
        .map((entry) => entry.category)
        .join(", ");

      const combinedDescription = categoryEntries
        .map((entry) => `${entry.category}: ${entry.description}`)
        .join("\n");

      const payload = {
        agent: 1,
        name: newPackage.name,
        category: combinedCategories,
        category_details: JSON.stringify(categoryEntries),
        price: newPackage.price,
        image: newPackage.image,
        description: combinedDescription,
        inclusions: combinedDescription,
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

        setCategoryEntries([]);
        setTempCategory("");
        setTempDescription("");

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

      <div className="w-full min-h-screen p-10 ml-72 vv-page">

        <h1 className="text-4xl font-bold text-white">
          Manage Packages
        </h1>

        {/* Approval workflow notice */}
        <div
          className="p-4 mt-4 text-sm rounded-2xl"
          style={{ background: "var(--gold-soft)", border: "1px solid var(--border-gold)", color: "var(--gold-light)" }}
        >
          ℹ️ Every new or edited package is sent to the admin team for
          review. It will only appear to customers on the public site
          once it has been <strong>approved</strong>.
        </div>

        {/* Form */}

        <div className="p-8 mt-8 vv-card">

          <h2 className="mb-6 text-2xl font-semibold text-white">
            {editingId
              ? "Edit Package"
              : "Add New Package"}
          </h2>

          <div className="grid gap-5 md:grid-cols-2">

            <input
              type="text"
              name="name"
              placeholder="Package Name"
              value={newPackage.name}
              onChange={handleChange}
              className="vv-input"
            />

            <fieldset className="p-5 border rounded-2xl md:col-span-2" style={{ borderColor: "var(--border-gold)" }}>
              <legend className="px-2 text-lg font-semibold text-white">
                Category
              </legend>

              {/* Row: category select + description + add button */}
              <div className="grid items-start gap-4 md:grid-cols-[1fr_2fr_auto]">

                {/* Category select */}
                <select
                  name="tempCategory"
                  value={tempCategory}
                  onChange={(e) => setTempCategory(e.target.value)}
                  className="vv-input"
                >
                  <option value="">Select Category</option>

                  {vendorCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <textarea
                  name="tempDescription"
                  placeholder="Description"
                  value={tempDescription}
                  onChange={(e) => setTempDescription(e.target.value)}
                  rows="1"
                  className="vv-input"
                />

                <button
                  type="button"
                  onClick={addCategoryEntry}
                  className="vv-btn-gold !py-2 whitespace-nowrap"
                >
                  ADD
                </button>

              </div>

              {/* Inner table listing added category/description rows */}
              <table className="w-full mt-5 border border-collapse" style={{ borderColor: "var(--border-gold)" }}>
                <thead>
                  <tr>
                    <th className="p-2 text-left border" style={{ borderColor: "var(--border-gold)" }}>
                      Category
                    </th>
                    <th className="p-2 text-left border" style={{ borderColor: "var(--border-gold)" }}>
                      Description
                    </th>
                    <th className="p-2 text-left border" style={{ borderColor: "var(--border-gold)" }}>
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {categoryEntries.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="p-3 text-center border vv-text-muted"
                        style={{ borderColor: "var(--border-gold)" }}
                      >
                        No categories added yet
                      </td>
                    </tr>
                  ) : (
                    categoryEntries.map((entry) => (
                      <tr key={entry.id}>
                        <td className="p-2 align-top border" style={{ borderColor: "var(--border-gold)" }}>
                          {entry.category}
                        </td>
                        <td className="p-2 align-top border" style={{ borderColor: "var(--border-gold)" }}>
                          {entry.description}
                        </td>
                        <td className="p-2 align-top border" style={{ borderColor: "var(--border-gold)" }}>
                          <button
                            type="button"
                            onClick={() => removeCategoryEntry(entry.id)}
                            className="vv-btn-danger text-xs !py-1"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

            </fieldset>

            <input
              type="number"
              name="price"
              placeholder="Price"
              value={newPackage.price}
              onChange={handleChange}
              className="vv-input"
            />

            <div>
              <input
                type="file"
                name="image"
                accept="image/png, image/jpeg"
                onChange={handleImageChange}
                className="vv-input"
              />

              {newPackage.image && (
                <img
                  src={newPackage.image}
                  alt="Package preview"
                  className="object-cover w-16 h-16 mt-3 rounded-lg"
                />
              )}
            </div>

            <input
              type="text"
              name="deliveryTime"
              placeholder="Delivery Time"
              value={newPackage.deliveryTime}
              onChange={handleChange}
              className="vv-input"
            />

          </div>

          <button onClick={savePackage} className="mt-6 vv-btn-gold">
            {editingId
              ? "Update Package"
              : "Submit for Approval"}
          </button>

        </div>

        {/* Package List */}

        <div className="grid gap-8 mt-10 md:grid-cols-2 xl:grid-cols-3">

          {packages.map((pkg) => {
            const status = pkg.status || "pending";
            const badge = STATUS_BADGE[status] || STATUS_BADGE.pending;

            return (
              <div key={pkg.id} className="overflow-hidden vv-card">

                {pkg.image && (
                  <img
                    src={pkg.image}
                    alt={pkg.name}
                    className="object-cover w-full h-36"
                  />
                )}

                <div className="p-6">

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-2xl font-bold text-white">
                      {pkg.name}
                    </h2>

                    <span className={`vv-badge ${badge.className}`}>
                      {badge.label}
                    </span>
                  </div>

                  <p className="mt-2 text-xl font-bold" style={{ color: "var(--gold)" }}>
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
                      className="p-3 mt-4 text-sm rounded-xl"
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