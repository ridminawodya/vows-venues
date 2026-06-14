"use client";
import { useState } from "react";

const initialPackages = [
  {
    id: 1,
    name: "Basic Package",
    price: 2000,
    tagline: "Perfect for intimate ceremonies",
    features: ["4 hours coverage", "1 photographer", "200+ photos"],
    popular: false,
    color: "#df5234",
  },
  {
    id: 2,
    name: "Premium Package",
    price: 3500,
    tagline: "Our most popular choice",
    features: ["8 hours coverage", "2 photographers", "500+ photos", "Engagement session"],
    popular: true,
    color: "#c43d22",
  },
];

function PackageModal({ pkg, onClose, onSave }) {
  const [form, setForm] = useState(
    pkg || { name: "", price: "", tagline: "", features: [""], popular: false }
  );

  const updateFeature = (i, val) => {
    const f = [...form.features];
    f[i] = val;
    setForm({ ...form, features: f });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(45,31,26,0.5)" }}>
      <div className="w-full max-w-md rounded-2xl p-8 shadow-xl" style={{ background: "white" }}>
        <h2 className="font-serif text-2xl font-bold mb-6" style={{ color: "#2d1f1a" }}>
          {pkg ? "Edit Package" : "Add Package"}
        </h2>
        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide mb-1 block" style={{ color: "#a07060" }}>Package Name</label>
            <input
              className="w-full px-4 py-3 rounded-xl text-sm outline-none"
              style={{ background: "#fdf4f0", border: "1px solid rgba(223,82,52,0.15)", color: "#2d1f1a" }}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Gold Package"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide mb-1 block" style={{ color: "#a07060" }}>Price (USD)</label>
            <input
              type="number"
              className="w-full px-4 py-3 rounded-xl text-sm outline-none"
              style={{ background: "#fdf4f0", border: "1px solid rgba(223,82,52,0.15)", color: "#2d1f1a" }}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              placeholder="2500"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide mb-1 block" style={{ color: "#a07060" }}>Tagline</label>
            <input
              className="w-full px-4 py-3 rounded-xl text-sm outline-none"
              style={{ background: "#fdf4f0", border: "1px solid rgba(223,82,52,0.15)", color: "#2d1f1a" }}
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              placeholder="Brief description"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide mb-1 block" style={{ color: "#a07060" }}>Features</label>
            {form.features.map((f, i) => (
              <input
                key={i}
                className="w-full px-4 py-2.5 rounded-xl text-sm outline-none mb-2"
                style={{ background: "#fdf4f0", border: "1px solid rgba(223,82,52,0.15)", color: "#2d1f1a" }}
                value={f}
                onChange={(e) => updateFeature(i, e.target.value)}
                placeholder={`Feature ${i + 1}`}
              />
            ))}
            <button
              onClick={() => setForm({ ...form, features: [...form.features, ""] })}
              className="text-sm font-medium"
              style={{ color: "#df5234" }}
            >
              + Add feature
            </button>
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl text-sm font-semibold"
            style={{ background: "#fdf4f0", color: "#6b4c3b" }}
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(form)}
            className="flex-1 py-3 rounded-xl text-sm font-semibold text-white"
            style={{ background: "linear-gradient(135deg, #df5234, #c43d22)" }}
          >
            Save Package
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PackagesPage() {
  const [packages, setPackages] = useState(initialPackages);
  const [modal, setModal] = useState(null);

  const handleSave = (form) => {
    if (form.id) {
      setPackages(packages.map((p) => (p.id === form.id ? { ...form } : p)));
    } else {
      setPackages([...packages, { ...form, id: Date.now(), color: "#df5234" }]);
    }
    setModal(null);
  };

  return (
    <div className="max-w-4xl">
      {modal && (
        <PackageModal
          pkg={modal === "new" ? null : modal}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="font-serif text-4xl font-bold mb-1" style={{ color: "#2d1f1a" }}>
            Manage Packages
          </h1>
          <p style={{ color: "#6b4c3b" }}>Create and update your service packages</p>
        </div>
        <button
          onClick={() => setModal("new")}
          className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all hover:shadow-lg hover:-translate-y-0.5"
          style={{ background: "linear-gradient(135deg, #df5234, #c43d22)" }}
        >
          <span className="text-base">➕</span> Add Package
        </button>
      </div>

      {/* Package cards */}
      <div className="grid md:grid-cols-2 gap-6">
        {packages.map((pkg) => (
          <div
            key={pkg.id}
            className="package-card relative rounded-2xl overflow-hidden"
            style={{
              background: "white",
              border: pkg.popular ? "2px solid #df5234" : "1px solid rgba(223, 82, 52, 0.12)",
              boxShadow: "0 2px 16px rgba(0,0,0,0.04)",
            }}
          >
            {pkg.popular && (
              <div
                className="absolute top-4 right-4 text-xs font-bold px-3 py-1 rounded-full text-white"
                style={{ background: "linear-gradient(135deg, #df5234, #c43d22)" }}
              >
                ✨ Popular
              </div>
            )}

            {/* Top accent bar */}
            <div
              className="h-1.5"
              style={{ background: `linear-gradient(90deg, ${pkg.color}, #e2b476)` }}
            />

            <div className="p-7">
              <h3 className="font-serif text-xl font-bold mb-1" style={{ color: "#2d1f1a" }}>
                {pkg.name}
              </h3>
              <p className="text-sm mb-4" style={{ color: "#a07060" }}>
                {pkg.tagline}
              </p>
              <div className="font-serif text-4xl font-bold mb-5" style={{ color: pkg.color }}>
                ${pkg.price.toLocaleString()}
              </div>

              <ul className="space-y-2.5 mb-6">
                {pkg.features.map((f, i) => (
                  <li key={i} className="flex items-center gap-2.5 text-sm" style={{ color: "#6b4c3b" }}>
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center text-xs flex-shrink-0"
                      style={{ background: "rgba(223, 82, 52, 0.1)", color: "#df5234" }}
                    >
                      ✓
                    </span>
                    {f}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => setModal(pkg)}
                className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all hover:shadow-md"
                style={{
                  background: "rgba(223, 82, 52, 0.08)",
                  color: "#df5234",
                  border: "1px solid rgba(223, 82, 52, 0.2)",
                }}
              >
                ✏️ Edit Package
              </button>
            </div>
          </div>
        ))}

        {/* Empty add card */}
        <button
          onClick={() => setModal("new")}
          className="package-card rounded-2xl border-dashed flex flex-col items-center justify-center gap-3 p-10 transition-all hover:border-rose-400"
          style={{
            border: "2px dashed rgba(223, 82, 52, 0.2)",
            background: "transparent",
            minHeight: "280px",
          }}
        >
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl"
            style={{ background: "rgba(223, 82, 52, 0.08)" }}
          >
            ➕
          </div>
          <span className="text-sm font-medium" style={{ color: "#a07060" }}>
            Add New Package
          </span>
        </button>
      </div>
    </div>
  );
}
