'use client';

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";

interface ServiceCategory {
  id: number;
  key: string;
  label: string;
  icon: string;
  description: string;
  order: number;
  is_active: boolean;
}

interface PreferenceField {
  id: number;
  category: number;
  key: string;
  label: string;
  options: string[];
  order: number;
}

const EMPTY_FIELD_FORM = { key: "", label: "", optionsText: "", order: 0 };
const EMPTY_CATEGORY_FORM = { key: "", label: "", icon: "", description: "", order: 0, is_active: true };

export default function PreferenceFieldManagement() {
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [categoryId, setCategoryId] = useState<number | null>(null);

  // --- Category CRUD (the cards themselves) ---
  const [categoryForm, setCategoryForm] = useState(EMPTY_CATEGORY_FORM);
  const [editCategoryId, setEditCategoryId] = useState<number | null>(null);
  const [categoryError, setCategoryError] = useState("");

  const loadCategories = async () => {
    try {
      const response = await api.get("/wedding-services/categories-admin/");
      const rows: ServiceCategory[] = response.data.results ?? response.data;
      setCategories(rows);
      setCategoryId((prev) => prev ?? (rows.length > 0 ? rows[0].id : null));
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const saveCategory = async () => {
    setCategoryError("");
    const payload = {
      key: categoryForm.key,
      label: categoryForm.label,
      icon: categoryForm.icon,
      description: categoryForm.description,
      order: Number(categoryForm.order) || 0,
      is_active: categoryForm.is_active,
    };
    try {
      if (editCategoryId) {
        await api.put(`/wedding-services/categories-admin/${editCategoryId}/`, payload);
      } else {
        await api.post("/wedding-services/categories-admin/", payload);
      }
      setCategoryForm(EMPTY_CATEGORY_FORM);
      setEditCategoryId(null);
      loadCategories();
    } catch (err) {
      const data = (err as { response?: { data?: { key?: string[]; detail?: string } } })
        ?.response?.data;
      setCategoryError((data && (data.key?.[0] || data.detail)) || "Could not save category.");
    }
  };

  const deleteCategory = async (id: number) => {
    if (!window.confirm("Delete this category card entirely? This also deletes its preference fields, and any couples' saved choices for it. To just hide it instead, edit it and uncheck \"Active\".")) {
      return;
    }
    await api.delete(`/wedding-services/categories-admin/${id}/`);
    if (categoryId === id) setCategoryId(null);
    loadCategories();
  };

  // --- Preference fields within the selected category ---
  const [fields, setFields] = useState<PreferenceField[]>([]);
  const [fieldForm, setFieldForm] = useState(EMPTY_FIELD_FORM);
  const [editFieldId, setEditFieldId] = useState<number | null>(null);
  const [fieldError, setFieldError] = useState("");

  const loadFields = async () => {
    if (!categoryId) return;
    try {
      const response = await api.get(`/wedding-services/preference-fields/?category=${categoryId}`);
      setFields(response.data.results ?? response.data);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    loadFields();
    setFieldForm(EMPTY_FIELD_FORM);
    setEditFieldId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId]);

  const saveField = async () => {
    if (!categoryId) return;
    setFieldError("");
    const payload = {
      category: categoryId,
      key: fieldForm.key,
      label: fieldForm.label,
      options: fieldForm.optionsText.split(",").map((o) => o.trim()).filter(Boolean),
      order: Number(fieldForm.order) || 0,
    };
    try {
      if (editFieldId) {
        await api.put(`/wedding-services/preference-fields/${editFieldId}/`, payload);
      } else {
        await api.post("/wedding-services/preference-fields/", payload);
      }
      setFieldForm(EMPTY_FIELD_FORM);
      setEditFieldId(null);
      loadFields();
    } catch (err) {
      const data = (err as { response?: { data?: { key?: string[]; detail?: string } } })
        ?.response?.data;
      setFieldError((data && (data.key?.[0] || data.detail)) || "Could not save field.");
    }
  };

  const deleteField = async (id: number) => {
    if (!window.confirm("Delete this preference field? Couples who already chose a value for it keep their saved choice, but the field disappears from the form.")) {
      return;
    }
    await api.delete(`/wedding-services/preference-fields/${id}/`);
    loadFields();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FCFBF7] via-[#F4F1EA] to-[#EAE4DD] p-6 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-start justify-between gap-4 mb-2">
          <h1 className="text-3xl font-bold text-[#3A0E24]">Wedding Service Preferences</h1>
          <Link href="/bookings_admin/dashboard" className="text-gray-500 hover:text-red-900 text-sm font-semibold shrink-0">
            ← Back to Dashboard
          </Link>
        </div>
        <p className="text-[#8A4258] mb-6">
          Add, edit, or remove service category cards, and the preference fields (with dropdown options) couples fill in for each one.
        </p>

        {/* --- Category cards CRUD --- */}
        <h2 className="text-xl font-bold text-[#4E1626] mb-3">Service Categories</h2>
        <div className="bg-white/80 backdrop-blur-md p-5 rounded-3xl border border-[#651D32]/20 shadow-sm mb-6">
          <div className="grid gap-3 md:grid-cols-6">
            <input
              placeholder="Key (e.g. dowry)"
              className="border p-2 rounded"
              value={categoryForm.key}
              onChange={(e) => setCategoryForm({ ...categoryForm, key: e.target.value })}
            />
            <input
              placeholder="Label (e.g. Dowry Planning)"
              className="border p-2 rounded md:col-span-2"
              value={categoryForm.label}
              onChange={(e) => setCategoryForm({ ...categoryForm, label: e.target.value })}
            />
            <input
              placeholder="Icon (emoji)"
              className="border p-2 rounded"
              value={categoryForm.icon}
              onChange={(e) => setCategoryForm({ ...categoryForm, icon: e.target.value })}
            />
            <input
              type="number"
              placeholder="Order"
              className="border p-2 rounded"
              value={categoryForm.order}
              onChange={(e) => setCategoryForm({ ...categoryForm, order: Number(e.target.value) })}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={categoryForm.is_active}
                onChange={(e) => setCategoryForm({ ...categoryForm, is_active: e.target.checked })}
              />
              Active
            </label>
          </div>
          <textarea
            placeholder="Description (shown as the card's subtitle)"
            className="border p-2 rounded w-full mt-3"
            rows={2}
            value={categoryForm.description}
            onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
          />
          <button
            onClick={saveCategory}
            className="mt-3 bg-[#991B1B] text-white px-4 py-2 rounded font-semibold"
          >
            {editCategoryId ? "Update Category" : "Add Category"}
          </button>
          {editCategoryId && (
            <button
              className="ml-3 text-xs text-[#8A4258] underline"
              onClick={() => {
                setEditCategoryId(null);
                setCategoryForm(EMPTY_CATEGORY_FORM);
              }}
            >
              Cancel edit
            </button>
          )}
          {categoryError && <p className="text-red-600 text-sm mt-2">{categoryError}</p>}
        </div>

        <table className="w-full border bg-white/80 rounded-2xl overflow-hidden mb-8">
          <thead>
            <tr>
              <th className="border p-2">Icon</th>
              <th className="border p-2">Label</th>
              <th className="border p-2">Key</th>
              <th className="border p-2">Order</th>
              <th className="border p-2">Status</th>
              <th className="border p-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((cat) => (
              <tr key={cat.id} className={categoryId === cat.id ? "bg-[#F4F1EA]" : ""}>
                <td className="border p-2 text-center text-xl">{cat.icon}</td>
                <td className="border p-2">{cat.label}</td>
                <td className="border p-2">{cat.key}</td>
                <td className="border p-2">{cat.order}</td>
                <td className="border p-2">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      cat.is_active ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {cat.is_active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="border p-2">
                  <button
                    className="mr-3 text-purple-700"
                    onClick={() => setCategoryId(cat.id)}
                  >
                    Manage fields
                  </button>
                  <button
                    className="mr-3 text-blue-600"
                    onClick={() => {
                      setEditCategoryId(cat.id);
                      setCategoryForm({
                        key: cat.key,
                        label: cat.label,
                        icon: cat.icon,
                        description: cat.description,
                        order: cat.order,
                        is_active: cat.is_active,
                      });
                    }}
                  >
                    Edit
                  </button>
                  <button className="text-red-600" onClick={() => deleteCategory(cat.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* --- Preference fields for the selected category --- */}
        {categoryId && (
          <>
            <h2 className="text-xl font-bold text-[#4E1626] mb-3">
              Preference Fields — {categories.find((c) => c.id === categoryId)?.label}
            </h2>

            <div className="bg-white/80 backdrop-blur-md p-5 rounded-3xl border border-[#651D32]/20 shadow-sm mb-8">
              <div className="grid gap-3 md:grid-cols-5">
                <input
                  placeholder="Key (e.g. budget)"
                  className="border p-2 rounded"
                  value={fieldForm.key}
                  onChange={(e) => setFieldForm({ ...fieldForm, key: e.target.value })}
                />
                <input
                  placeholder="Label (e.g. Budget range)"
                  className="border p-2 rounded"
                  value={fieldForm.label}
                  onChange={(e) => setFieldForm({ ...fieldForm, label: e.target.value })}
                />
                <input
                  placeholder="Options, comma separated"
                  className="border p-2 rounded md:col-span-2"
                  value={fieldForm.optionsText}
                  onChange={(e) => setFieldForm({ ...fieldForm, optionsText: e.target.value })}
                />
                <input
                  type="number"
                  placeholder="Order"
                  className="border p-2 rounded"
                  value={fieldForm.order}
                  onChange={(e) => setFieldForm({ ...fieldForm, order: Number(e.target.value) })}
                />
              </div>
              <button
                onClick={saveField}
                className="mt-3 bg-[#991B1B] text-white px-4 py-2 rounded font-semibold"
              >
                {editFieldId ? "Update Field" : "Add Field"}
              </button>
              {editFieldId && (
                <button
                  className="ml-3 text-xs text-[#8A4258] underline"
                  onClick={() => {
                    setEditFieldId(null);
                    setFieldForm(EMPTY_FIELD_FORM);
                  }}
                >
                  Cancel edit
                </button>
              )}
              {fieldError && <p className="text-red-600 text-sm mt-2">{fieldError}</p>}
            </div>

            <table className="w-full border bg-white/80 rounded-2xl overflow-hidden">
              <thead>
                <tr>
                  <th className="border p-2">Key</th>
                  <th className="border p-2">Label</th>
                  <th className="border p-2">Options</th>
                  <th className="border p-2">Order</th>
                  <th className="border p-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {fields.map((field) => (
                  <tr key={field.id}>
                    <td className="border p-2">{field.key}</td>
                    <td className="border p-2">{field.label}</td>
                    <td className="border p-2">{field.options.join(", ")}</td>
                    <td className="border p-2">{field.order}</td>
                    <td className="border p-2">
                      <button
                        className="mr-3 text-blue-600"
                        onClick={() => {
                          setEditFieldId(field.id);
                          setFieldForm({
                            key: field.key,
                            label: field.label,
                            optionsText: field.options.join(", "),
                            order: field.order,
                          });
                        }}
                      >
                        Edit
                      </button>
                      <button className="text-red-600" onClick={() => deleteField(field.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </div>
  );
}
