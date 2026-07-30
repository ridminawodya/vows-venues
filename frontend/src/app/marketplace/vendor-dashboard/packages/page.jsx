"use client";

import { useEffect, useState } from "react";
import VendorSidebar from "../../VendorSidebar";
import apiInstance from "@/lib/api";
import { useMyVendor } from "../../useMyVendor";

const normalize = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// Drop a trailing "s" so "Dancings" (wedding-services label) still lines up
// with "Dancing" (vendor category label) without a hand-maintained entry.
const singularize = (s) => (s.endsWith("s") ? s.slice(0, -1) : s);

// Vendor package categories (VendorCategory, admin-managed) and
// wedding-services categories (ServiceCategory, also admin-managed) are two
// separate models with no shared key — an admin creating "Dancing" as a
// vendor category and "Dancings" as a wedding-services category has no
// database link between the two. This table is only needed as an override
// for the handful of cases where the labels genuinely differ (e.g. vendor
// "Venue" vs wedding-services "Reception Hall"); for every other category —
// including any an admin adds later — fieldsForCategory below matches
// directly on label text so new categories stay in sync without a code
// change here.
const VENDOR_TO_SERVICE_KEY = {
  planning: "planner",      // wedding-services label is "Wedding Planner"
  music: "music",           // wedding-services label is "Music & DJ"
  dress: "dress",           // wedding-services label is "Wedding Dress"
};

// No wedding-services category exists for these vendor categories, so
// there's nothing in the backend to auto-update from — kept as a fixed
// local fallback instead of the generic default.
const LOCAL_FALLBACK_FIELDS = {
  makeup: [
    { key: "style", label: "Style", options: ["Bridal", "Party", "Editorial"] },
    { key: "trial", label: "Trial session", options: ["Included", "Not included"] },
  ],
};

const DEFAULT_FIELDS = [
  { key: "budget", label: "Budget range", options: ["Low", "Medium", "High"] },
  { key: "priority", label: "Priority", options: ["Nice to have", "Important", "Must have"] },
];

export default function PackagesPage() {

  const { vendor: myVendor } = useMyVendor();
  const vendorId = myVendor?.id ?? null;

  const [vendorCategories, setVendorCategories] = useState([]);
  const [serviceCategories, setServiceCategories] = useState([]);

  // Admin-managed preference fields, fetched once — same endpoint/data the
  // booking-admin "Wedding Preferences" panel edits, so changes there show
  // up here automatically without a deploy.
  useEffect(() => {
    apiInstance
      .get("/wedding-services/categories/")
      .then((res) => setServiceCategories(res.data.results ?? res.data))
      .catch((error) => console.error("Failed to load preference fields", error));
  }, []);

  // Resolves a vendor-category label (e.g. "Venue") to its matching
  // wedding-services ServiceCategory object (which carries the stable
  // `.key` used to key ServicePreference.choices / ServicePackage.attributes)
  // — same alias-then-label-match strategy fieldsForCategory used inline
  // before, pulled out so savePackage can resolve the key too.
  const serviceCategoryFor = (vendorCategoryLabel) => {
    if (!vendorCategoryLabel) return null;
    const key = normalize(vendorCategoryLabel);

    // 1) Explicit alias for the handful of categories whose vendor-facing
    //    and wedding-services labels genuinely differ (e.g. "Planning" vs
    //    "Wedding Planner").
    const aliasedKey = VENDOR_TO_SERVICE_KEY[key];
    let match = aliasedKey && serviceCategories.find((c) => c.key === aliasedKey);

    // 2) Otherwise match directly on label text (ignoring case/punctuation
    //    and a trailing "s") so any category an admin adds later — on both
    //    the vendor-categories panel and the wedding-services panel — is
    //    picked up automatically without needing a code change here.
    if (!match) {
      match = serviceCategories.find((c) => singularize(normalize(c.label)) === singularize(key));
    }

    return match || null;
  };

  const fieldsForCategory = (vendorCategoryLabel) => {
    if (!vendorCategoryLabel) return [];
    const match = serviceCategoryFor(vendorCategoryLabel);
    if (match && match.preference_fields.length > 0) return match.preference_fields;
    return LOCAL_FALLBACK_FIELDS[normalize(vendorCategoryLabel)] || DEFAULT_FIELDS;
  };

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

  // Preference answers for the category currently being added — the
  // question set changes per category (see @/lib/servicePreferenceFields)
  // so these reset whenever tempCategory changes.
  const [tempPreferences, setTempPreferences] = useState({});

  const activeFields = tempCategory ? fieldsForCategory(tempCategory) : [];

  const handleCategorySelect = (value) => {
    setTempCategory(value);
    setTempPreferences({});
  };

  const handlePreferenceChange = (key, value) => {
    setTempPreferences((prev) => ({ ...prev, [key]: value }));
  };

  const formatPreferences = (category, preferences) => {
    if (!preferences) return "";
    return fieldsForCategory(category)
      .map((f) => (preferences[f.key] ? `${f.label}: ${preferences[f.key]}` : null))
      .filter(Boolean)
      .join(", ");
  };

  // Load packages — scoped to this vendor's own packages only
  const fetchPackages = async () => {
    if (!vendorId) return;
    try {
      const res = await apiInstance.get(`/packages/?agent=${vendorId}`);
      setPackages(res.data.results ?? res.data);
    } catch (error) {
      console.error(error);
    }
  };

  // Load vendor's approved categories from the resolved profile
  useEffect(() => {
    if (!myVendor) return;
    setVendorCategories(
      myVendor.category ? myVendor.category.split(",").map((item) => item.trim()) : []
    );
  }, [myVendor]);

  useEffect(() => {
    fetchPackages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vendorId]);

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

    const maxSizeBytes = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSizeBytes) {
      alert("Image must be smaller than 5MB");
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

    const missingField = activeFields.find((f) => !tempPreferences[f.key]);
    if (missingField) {
      alert(`Please fill in "${missingField.label}" for this category`);
      return;
    }

    const entry = {
      id: Date.now(),
      category: tempCategory,
      description: tempDescription,
      preferences: tempPreferences,
    };

    setCategoryEntries([...categoryEntries, entry]);

    setTempCategory("");
    setTempDescription("");
    setTempPreferences({});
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

  // Add or Update Package
  const savePackage = async () => {

    if (!newPackage.name.trim()) {
      alert("Please enter a package name");
      return;
    }

    const priceValue = Number(newPackage.price);
    if (!newPackage.price || Number.isNaN(priceValue) || priceValue <= 0) {
      alert("Please enter a valid price greater than 0");
      return;
    }

    if (categoryEntries.length === 0) {
      alert("Please add at least one category");
      return;
    }

    try {

      // Combine the categories added in the inner table into a single
      // comma-separated string for the main "category" field, and build
      // the description/inclusions text straight from those rows since
      // the standalone description/inclusions fields were removed.
      const combinedCategories = categoryEntries
        .map((entry) => entry.category)
        .join(", ");

      const combinedDescription = categoryEntries
        .map((entry) => {
          const prefText = formatPreferences(entry.category, entry.preferences);
          return `${entry.category}: ${entry.description}${prefText ? ` (${prefText})` : ""}`;
        })
        .join("\n");

      // Structured mirror of categoryEntries, keyed by ServiceCategory.key
      // (falls back to skipping any entry whose vendor-category label has
      // no matching wedding-services category, e.g. local-fallback-only
      // categories like "makeup" — those simply won't be structurally
      // matchable, same as today).
      const attributes = {};
      categoryEntries.forEach((entry) => {
        const serviceCategory = serviceCategoryFor(entry.category);
        if (serviceCategory && entry.preferences && Object.keys(entry.preferences).length > 0) {
          attributes[serviceCategory.key] = entry.preferences;
        }
      });

      const payload = {
        name: newPackage.name,
        category: combinedCategories,
        category_details: JSON.stringify(categoryEntries),
        attributes,
        price: newPackage.price,
        image: newPackage.image,
        description: combinedDescription,
        inclusions: combinedDescription,
        delivery_time: newPackage.deliveryTime,
      };

      const isEdit = Boolean(editingId);

      if (isEdit) {
        await apiInstance.put(`/packages/${editingId}/`, payload);
      } else {
        await apiInstance.post("/packages/", payload);
      }

      alert(isEdit ? "Package updated." : "Package added and is now live.");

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
      setTempPreferences({});

      fetchPackages();

    } catch (error) {
      console.error(error);
      alert("Something went wrong");
    }
  };

  // Delete Package
  const deletePackage = async (id) => {

    const confirmDelete = confirm(
      "Are you sure you want to delete this package?"
    );

    if (!confirmDelete) return;

    try {
      await apiInstance.delete(`/packages/${id}/`);
      fetchPackages();
    } catch (error) {
      console.error(error);
      const data = error?.response?.data;
      const message = Array.isArray(data) ? data[0] : data?.detail || "Something went wrong";
      alert(message);
    }
  };

  // Toggle a package's visibility instead of deleting it — used for
  // packages that already have bookings on them (see has_bookings below),
  // since those can't be hard-deleted on the backend.
  const togglePackageActive = async (pkg) => {
    try {
      await apiInstance.patch(`/packages/${pkg.id}/`, { is_active: !pkg.is_active });
      fetchPackages();
    } catch (error) {
      console.error(error);
      alert("Something went wrong");
    }
  };

  return (
    <div className="flex">

      <VendorSidebar />

      <div className="w-full min-h-screen p-6 pt-20 md:p-10 md:ml-72 vv-page">

        <h1 className="text-4xl font-bold text-white">
          Manage Packages
        </h1>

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
                  onChange={(e) => handleCategorySelect(e.target.value)}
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

              {/* Preference questions for the selected category — the
                  question set changes per category (see
                  @/lib/servicePreferenceFields) so seekers on the
                  Wedding Services page can match against these choices. */}
              {tempCategory && (
                <div className="grid gap-4 mt-4 sm:grid-cols-2">
                  {activeFields.map((f) => (
                    <div key={f.key}>
                      <label className="block mb-1 text-xs font-semibold vv-text-muted">
                        {f.label}
                      </label>
                      <select
                        value={tempPreferences[f.key] || ""}
                        onChange={(e) => handlePreferenceChange(f.key, e.target.value)}
                        className="vv-input"
                      >
                        <option value="">Select…</option>
                        {f.options.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}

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
                      Preferences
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
                        colSpan={4}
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
                        <td className="p-2 text-xs align-top border vv-text-muted" style={{ borderColor: "var(--border-gold)" }}>
                          {formatPreferences(entry.category, entry.preferences) || "—"}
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
              min="1"
              step="0.01"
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
              : "Add Package"}
          </button>

        </div>

        {/* Package List */}

        <div className="grid gap-8 mt-10 md:grid-cols-2 xl:grid-cols-3">

          {packages.map((pkg) => {
            return (
              <div key={pkg.id} className="overflow-hidden vv-card" style={!pkg.is_active ? { opacity: 0.6 } : undefined}>

                {pkg.image && (
                  <img
                    src={pkg.image}
                    alt={pkg.name}
                    className="object-cover w-full h-36"
                  />
                )}

                <div className="p-6">

                  <h2 className="text-2xl font-bold text-white">
                    {pkg.name}
                    {!pkg.is_active && (
                      <span className="ml-2 text-xs font-semibold vv-text-muted">
                        (Inactive)
                      </span>
                    )}
                  </h2>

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

                  <div className="flex gap-3 mt-6">

                    <button
                      onClick={() => editPackage(pkg)}
                      className="vv-btn-outline text-sm !py-2"
                    >
                      Edit
                    </button>

                    {pkg.has_bookings ? (
                      <button
                        onClick={() => togglePackageActive(pkg)}
                        className={pkg.is_active ? "vv-btn-danger" : "vv-btn-gold"}
                        title="This package has bookings on it, so it can't be deleted."
                      >
                        {pkg.is_active ? "Deactivate" : "Activate"}
                      </button>
                    ) : (
                      <button
                        onClick={() => deletePackage(pkg.id)}
                        className="vv-btn-danger"
                      >
                        Delete
                      </button>
                    )}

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