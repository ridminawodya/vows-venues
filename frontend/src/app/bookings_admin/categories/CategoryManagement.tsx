'use client';

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";

interface VendorCategory {
  id: number;
  name: string;
  slug: string;
  icon: string;
  is_active: boolean;
}

const EMPTY_FORM = { name: "", slug: "", icon: "", is_active: true };

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export default function CategoryManagement() {
  const [categories, setCategories] = useState<VendorCategory[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const loadCategories = async () => {
    try {
      const response = await api.get("/vendors/categories/");
      setCategories(response.data);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const saveCategory = async () => {
    setError("");
    try {
      if (editId) {
        await api.put(`/vendors/categories/${editId}/`, form);
      } else {
        await api.post("/vendors/categories/", form);
      }
      setForm(EMPTY_FORM);
      setEditId(null);
      loadCategories();
    } catch (err) {
      const data = (err as { response?: { data?: { name?: string[]; slug?: string[]; detail?: string } } })
        ?.response?.data;
      setError(
        (data && (data.name?.[0] || data.slug?.[0] || data.detail)) ||
          "Could not save category."
      );
    }
  };

  const deleteCategory = async (id: number) => {
    if (!window.confirm("Delete this category? Existing vendors/packages using it keep their value, but it will no longer be selectable.")) {
      return;
    }
    await api.delete(`/vendors/categories/${id}/`);
    loadCategories();
  };

  const toggleActive = async (category: VendorCategory) => {
    await api.patch(`/vendors/categories/${category.id}/`, {
      is_active: !category.is_active,
    });
    loadCategories();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FCFBF7] via-[#F4F1EA] to-[#EAE4DD] p-6 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-start justify-between gap-4 mb-2">
          <h1 className="text-3xl font-bold text-[#3A0E24]">Vendor Categories</h1>
          <Link href="/bookings_admin/dashboard" className="text-gray-500 hover:text-red-900 text-sm font-semibold shrink-0">
            ← Back to Dashboard
          </Link>
        </div>
        <p className="text-[#8A4258] mb-6">
          Add, edit, or retire the service categories vendors can register and list packages under.
        </p>

        <div className="bg-white/80 backdrop-blur-md p-5 rounded-3xl border border-[#651D32]/20 shadow-sm mb-8">
          <div className="grid gap-3 md:grid-cols-4">
            <input
              placeholder="Name (e.g. Photography)"
              className="border p-2 rounded"
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((f) => ({
                  ...f,
                  name,
                  slug: editId ? f.slug : slugify(name),
                }));
              }}
            />
            <input
              placeholder="Slug (e.g. photography)"
              className="border p-2 rounded"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
            />
            <input
              placeholder="Icon (emoji, e.g. 📸)"
              className="border p-2 rounded"
              value={form.icon}
              onChange={(e) => setForm({ ...form, icon: e.target.value })}
            />
            <button
              onClick={saveCategory}
              className="bg-[#991B1B] text-white p-2 rounded font-semibold"
            >
              {editId ? "Update Category" : "Add Category"}
            </button>
          </div>
          {editId && (
            <button
              className="text-xs text-[#8A4258] mt-2 underline"
              onClick={() => {
                setEditId(null);
                setForm(EMPTY_FORM);
              }}
            >
              Cancel edit
            </button>
          )}
          {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
        </div>

        <table className="w-full border bg-white/80 rounded-2xl overflow-hidden">
          <thead>
            <tr>
              <th className="border p-2">Icon</th>
              <th className="border p-2">Name</th>
              <th className="border p-2">Slug</th>
              <th className="border p-2">Status</th>
              <th className="border p-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <tr key={category.id}>
                <td className="border p-2 text-center text-xl">{category.icon}</td>
                <td className="border p-2">{category.name}</td>
                <td className="border p-2">{category.slug}</td>
                <td className="border p-2">
                  <button
                    onClick={() => toggleActive(category)}
                    className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      category.is_active
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {category.is_active ? "Active" : "Inactive"}
                  </button>
                </td>
                <td className="border p-2">
                  <button
                    className="mr-3 text-blue-600"
                    onClick={() => {
                      setEditId(category.id);
                      setForm({
                        name: category.name,
                        slug: category.slug,
                        icon: category.icon,
                        is_active: category.is_active,
                      });
                    }}
                  >
                    Edit
                  </button>
                  <button
                    className="text-red-600"
                    onClick={() => deleteCategory(category.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
