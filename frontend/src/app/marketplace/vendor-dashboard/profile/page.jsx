"use client";
import { useEffect, useState } from "react";
import VendorSidebar from "../../VendorSidebar";
import apiInstance from "@/lib/api";
import { useMyVendor } from "../../useMyVendor";
import { isValidPhone } from "@/lib/vendorValidation";

export default function VendorProfile() {
  const { vendor: myVendor, loading: loadingVendor } = useMyVendor();

  const FALLBACK_CATEGORIES = [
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

  const SRI_LANKAN_BANKS = [
    "Bank of Ceylon",
    "People's Bank",
    "Commercial Bank of Ceylon",
    "Hatton National Bank",
    "Sampath Bank",
    "Seylan Bank",
    "National Development Bank (NDB)",
    "DFCC Bank",
    "Nations Trust Bank",
    "Pan Asia Banking Corporation",
    "Union Bank of Colombo",
    "Amana Bank",
    "Cargills Bank",
    "HSBC Sri Lanka",
    "Standard Chartered Bank",
    "Public Bank Colombo",
    "Indian Bank",
    "Indian Overseas Bank",
    "State Bank of India",
    "Bank of China",
    "Habib Bank",
    "MCB Bank",
    "National Savings Bank (NSB)",
    "Regional Development Bank (RDB)",
    "Sanasa Development Bank",
    "SDB Bank",
  ];

  const [allCategories, setAllCategories] = useState(FALLBACK_CATEGORIES);

  useEffect(() => {
    apiInstance
      .get("/vendors/categories/")
      .then((res) => {
        const active = Array.isArray(res.data)
          ? res.data.filter((c) => c.is_active).map((c) => c.name)
          : [];
        if (active.length > 0) setAllCategories(active);
      })
      .catch(() => {
        // Keep the static fallback list if the API call fails.
      });
  }, []);

  // Highlighted (clicked) item in each list
  const [highlightAvailable, setHighlightAvailable] = useState(null);
  const [highlightSelected, setHighlightSelected] = useState(null);

  const [selectedCategories, setSelectedCategories] = useState([]);
  const [isOtherBank, setIsOtherBank] = useState(false);

  const [vendor, setVendor] = useState({
    business_id: "",
    name: "",
    category: "",
    contact: "",
    description: "",
    status: "",
    verified: false,
    // Bank Details
    bank_name: "",
    account_name: "",
    account_number: "",
    branch_name: "",
  });

  useEffect(() => {
    if (!myVendor) return;
    setVendor(myVendor);
    if (myVendor.category) {
      setSelectedCategories(
        myVendor.category.split(",").map((item) => item.trim())
      );
    }
    setIsOtherBank(
      !!myVendor.bank_name && !SRI_LANKAN_BANKS.includes(myVendor.bank_name)
    );
  }, [myVendor]);

  const [fieldErrors, setFieldErrors] = useState({});

  const validate = () => {
    const errors = {};
    if (!vendor.name?.trim()) errors.name = "Business name is required";
    if (!vendor.contact?.trim()) errors.contact = "Contact number is required";
    else if (!isValidPhone(vendor.contact)) errors.contact = "Enter a valid phone number";
    if (!vendor.description?.trim()) errors.description = "Please describe your business";
    if (vendor.account_number && !/^[0-9]{4,20}$/.test(vendor.account_number.trim())) {
      errors.account_number = "Account number should be 4-20 digits";
    }
    return errors;
  };

  const handleSave = async () => {
    if (!myVendor) return;
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      alert("Please fix the highlighted fields before saving");
      return;
    }
    try {
      await apiInstance.put(`/vendors/${myVendor.id}/`, vendor);
      alert("Profile Updated Successfully");
    } catch (error) {
      console.error(error);
      const data = error?.response?.data;
      if (data) {
        const firstError = Object.values(data)[0];
        alert(Array.isArray(firstError) ? firstError[0] : String(firstError));
      } else {
        alert("Update Failed");
      }
    }
  };

  const availableCategories = allCategories.filter(
    (item) => !selectedCategories.includes(item)
  );

  const moveToSelected = (item) => {
    const updated = [...selectedCategories, item];
    setSelectedCategories(updated);
    setVendor({ ...vendor, category: updated.join(", ") });
    setHighlightAvailable(null);
  };

  const moveToAvailable = (item) => {
    const updated = selectedCategories.filter((c) => c !== item);
    setSelectedCategories(updated);
    setVendor({ ...vendor, category: updated.join(", ") });
    setHighlightSelected(null);
  };

  const moveAllToSelected = () => {
    const updated = [...allCategories];
    setSelectedCategories(updated);
    setVendor({ ...vendor, category: updated.join(", ") });
    setHighlightAvailable(null);
  };

  const moveAllToAvailable = () => {
    setSelectedCategories([]);
    setVendor({ ...vendor, category: "" });
    setHighlightSelected(null);
  };

  return (
    <div className="flex">
      <VendorSidebar />
      <div className="w-full min-h-screen p-6 pt-20 md:p-10 md:ml-72 vv-page">
        <h1 className="text-4xl font-bold text-white">Vendor Profile</h1>

        <div className="p-8 mt-8 vv-card">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Business ID */}
            <div>
              <label className="vv-label">Business ID</label>
              <input
                type="text"
                value={vendor.business_id}
                onChange={(e) =>
                  setVendor({
                    ...vendor,
                    business_id: e.target.value,
                  })
                }
                placeholder="BUS-0001"
                className="vv-input"
              />
            </div>

            {/* Business Name */}
            <div>
              <label className="vv-label">Business Name</label>
              <input
                type="text"
                value={vendor.name}
                onChange={(e) =>
                  setVendor({
                    ...vendor,
                    name: e.target.value,
                  })
                }
                className="vv-input"
              />
              {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
            </div>

            {/* ================= CATEGORIES TRANSFER LIST ================= */}
            <div className="md:col-span-2">
              <label className="vv-label">Categories</label>

              <div
                className="grid grid-cols-[1fr_auto_1fr] gap-4 mt-3 items-center"
              >
                {/* Available List */}
                <div
                  className="overflow-hidden border rounded-2xl"
                  style={{ borderColor: "var(--border-gold)" }}
                >
                  <div
                    className="flex items-center justify-between px-4 py-2.5"
                    style={{
                      background:
                        "linear-gradient(120deg,#ff8bb6 0%, #e63f88 55%, #cc2d71 100%)",
                    }}
                  >
                    <span className="text-sm font-semibold tracking-wide text-white">
                      AVAILABLE
                    </span>
                    <span className="px-2 py-0.5 text-xs text-white rounded-full bg-white/20">
                      {availableCategories.length}
                    </span>
                  </div>

                  <div
                    className="overflow-y-auto h-60"
                    style={{ background: "var(--bg-input)" }}
                  >
                    {availableCategories.length === 0 ? (
                      <p className="mt-6 text-sm italic text-center" style={{ color: "var(--text-muted-2)" }}>
                        All categories selected
                      </p>
                    ) : (
                      availableCategories.map((item) => (
                        <div
                          key={item}
                          onClick={() => setHighlightAvailable(item)}
                          onDoubleClick={() => moveToSelected(item)}
                          className="px-4 py-2.5 text-sm cursor-pointer select-none border-b transition-colors"
                          style={{
                            borderColor: "var(--border-light)",
                            background:
                              highlightAvailable === item
                                ? "linear-gradient(120deg,#ff8bb6 0%, #e63f88 55%, #cc2d71 100%)"
                                : "transparent",
                            color:
                              highlightAvailable === item
                                ? "#fff"
                                : "var(--text-primary)",
                          }}
                        >
                          {item}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Buttons */}
                <div className="flex flex-col items-center gap-3">
                  <button
                    type="button"
                    disabled={!highlightAvailable}
                    onClick={() => {
                      moveToSelected(highlightAvailable);
                    }}
                    className="text-lg font-bold text-white transition-all rounded-full shadow-md w-11 h-11 disabled:opacity-30 disabled:cursor-not-allowed"
                    style={{
                      background:
                        "linear-gradient(120deg,#ff8bb6 0%, #e63f88 55%, #cc2d71 100%)",
                    }}
                    title="Move to Selected"
                  >
                    &gt;
                  </button>

                  <button
                    type="button"
                    onClick={moveAllToSelected}
                    disabled={availableCategories.length === 0}
                    className="text-sm font-bold text-white transition-all rounded-full shadow-md w-11 h-11 disabled:opacity-30 disabled:cursor-not-allowed opacity-80"
                    style={{
                      background:
                        "linear-gradient(120deg,#ff8bb6 0%, #e63f88 55%, #cc2d71 100%)",
                    }}
                    title="Move All to Selected"
                  >
                    &raquo;
                  </button>

                  <div
                    className="w-8 my-1 border-t"
                    style={{ borderColor: "var(--border-gold)" }}
                  />

                  <button
                    type="button"
                    onClick={moveAllToAvailable}
                    disabled={selectedCategories.length === 0}
                    className="text-sm font-bold text-white transition-all rounded-full shadow-md w-11 h-11 disabled:opacity-30 disabled:cursor-not-allowed"
                    style={{ background: "var(--danger)" }}
                    title="Move All to Available"
                  >
                    &laquo;
                  </button>

                  <button
                    type="button"
                    disabled={!highlightSelected}
                    onClick={() => {
                      moveToAvailable(highlightSelected);
                    }}
                    className="text-lg font-bold text-white transition-all rounded-full shadow-md w-11 h-11 disabled:opacity-30 disabled:cursor-not-allowed"
                    style={{ background: "var(--danger)" }}
                    title="Move to Available"
                  >
                    &lt;
                  </button>
                </div>

                {/* Selected List */}
                <div
                  className="overflow-hidden border rounded-2xl"
                  style={{ borderColor: "var(--border-gold)" }}
                >
                  <div
                    className="flex items-center justify-between px-4 py-2.5"
                    style={{
                      background:
                        "linear-gradient(120deg,#ff8bb6 0%, #e63f88 55%, #cc2d71 100%)",
                    }}
                  >
                    <span className="text-sm font-semibold tracking-wide text-white">
                      SELECTED
                    </span>
                    <span className="px-2 py-0.5 text-xs text-white rounded-full bg-white/20">
                      {selectedCategories.length}
                    </span>
                  </div>

                  <div
                    className="overflow-y-auto h-60"
                    style={{ background: "var(--bg-input)" }}
                  >
                    {selectedCategories.length === 0 ? (
                      <p className="mt-6 text-sm italic text-center" style={{ color: "var(--text-muted-2)" }}>
                        No categories selected yet
                      </p>
                    ) : (
                      selectedCategories.map((item) => (
                        <div
                          key={item}
                          onClick={() => setHighlightSelected(item)}
                          onDoubleClick={() => moveToAvailable(item)}
                          className="flex items-center justify-between px-4 py-2.5 text-sm cursor-pointer select-none border-b transition-colors"
                          style={{
                            borderColor: "var(--border-light)",
                            background:
                              highlightSelected === item
                                ? "linear-gradient(120deg,#ff8bb6 0%, #e63f88 55%, #cc2d71 100%)"
                                : "transparent",
                            color:
                              highlightSelected === item
                                ? "#fff"
                                : "var(--text-primary)",
                          }}
                        >
                          <span>{item}</span>
                          <span
                            style={{
                              color:
                                highlightSelected === item
                                  ? "#fff"
                                  : "var(--success)",
                            }}
                          >
                            ✓
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <p className="mt-2 text-xs text-gray-400">
                Click an item to select it, then use the arrows — or just
                double-click an item to move it instantly.
              </p>
            </div>

            {/* Contact */}
            <div>
              <label className="vv-label">Contact Number</label>
              <input
                type="text"
                value={vendor.contact}
                onChange={(e) =>
                  setVendor({
                    ...vendor,
                    contact: e.target.value,
                  })
                }
                className="vv-input"
              />
              {fieldErrors.contact && <p className="field-error">{fieldErrors.contact}</p>}
            </div>

            {/* Status */}
            <div>
              <label className="vv-label">Status</label>
              <input
                type="text"
                value={vendor.status}
                onChange={(e) =>
                  setVendor({
                    ...vendor,
                    status: e.target.value,
                  })
                }
                className="vv-input"
              />
            </div>
          </div>

          {/* About Business */}
          <div className="mt-6">
            <label className="vv-label">About Business</label>
            <textarea
              rows={5}
              value={vendor.description}
              onChange={(e) =>
                setVendor({
                  ...vendor,
                  description: e.target.value,
                })
              }
              className="vv-input"
            />
            {fieldErrors.description && <p className="field-error">{fieldErrors.description}</p>}
          </div>

          {/* ================= BANK DETAILS ================= */}
          <div className="pt-8 mt-10 border-t" style={{ borderColor: "var(--border-gold)" }}>
            <h2 className="mb-6 text-2xl font-bold text-white">
              Bank Details
            </h2>
            <div className="grid gap-6 md:grid-cols-2">
              {/* Bank Name */}
              <div>
                <label className="vv-label">Bank Name</label>
                <select
                  value={isOtherBank ? "Other" : vendor.bank_name || ""}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === "Other") {
                      setIsOtherBank(true);
                      setVendor({ ...vendor, bank_name: "" });
                    } else {
                      setIsOtherBank(false);
                      setVendor({ ...vendor, bank_name: value });
                    }
                  }}
                  className="vv-input"
                >
                  <option value="" disabled>
                    Select a bank
                  </option>
                  {SRI_LANKAN_BANKS.map((bank) => (
                    <option key={bank} value={bank}>
                      {bank}
                    </option>
                  ))}
                  <option value="Other">Other</option>
                </select>
                {isOtherBank && (
                  <input
                    type="text"
                    value={vendor.bank_name}
                    onChange={(e) =>
                      setVendor({
                        ...vendor,
                        bank_name: e.target.value,
                      })
                    }
                    placeholder="Enter bank name"
                    className="mt-2 vv-input"
                  />
                )}
              </div>

              {/* Account Name */}
              <div>
                <label className="vv-label">Account Holder Name</label>
                <input
                  type="text"
                  value={vendor.account_name}
                  onChange={(e) =>
                    setVendor({
                      ...vendor,
                      account_name: e.target.value,
                    })
                  }
                  placeholder="Nimal Perera"
                  className="vv-input"
                />
              </div>

              {/* Account Number */}
              <div>
                <label className="vv-label">Account Number</label>
                <input
                  type="text"
                  value={vendor.account_number}
                  onChange={(e) =>
                    setVendor({
                      ...vendor,
                      account_number: e.target.value,
                    })
                  }
                  placeholder="1234567890"
                  className="vv-input"
                />
                {fieldErrors.account_number && <p className="field-error">{fieldErrors.account_number}</p>}
              </div>

              {/* Branch Name */}
              <div>
                <label className="vv-label">Branch Name</label>
                <input
                  type="text"
                  value={vendor.branch_name}
                  onChange={(e) =>
                    setVendor({
                      ...vendor,
                      branch_name: e.target.value,
                    })
                  }
                  placeholder="Kandy Branch"
                  className="vv-input"
                />
              </div>
            </div>
          </div>

          {/* Verified Badge */}
          {vendor.verified && (
            <div className="mt-8">
              <span className="vv-badge vv-badge-approved">
                ✅ Verified Vendor
              </span>
            </div>
          )}

          {/* Save Button */}
          <button onClick={handleSave} className="mt-10 vv-btn-gold">
            Save Profile
          </button>
        </div>
      </div>
    </div>
  );
}