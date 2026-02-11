"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { Category, MenuItem } from "@/types/database";

interface MenuItemForm {
  name: string;
  description: string;
  price: string;
  category_id: string;
  available: boolean;
}

const emptyForm: MenuItemForm = {
  name: "",
  description: "",
  price: "",
  category_id: "",
  available: true,
};

export default function KitchenMenuPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [form, setForm] = useState<MenuItemForm>(emptyForm);
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);

  // Category management
  const [newCategoryName, setNewCategoryName] = useState("");
  const [showAddCategory, setShowAddCategory] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("kitchenAuth")) {
      router.push("/kitchen");
      return;
    }
  }, [router]);

  useEffect(() => {
    async function fetchData() {
      const [catRes, itemRes] = await Promise.all([
        getSupabase().from("categories").select("*").order("sort_order"),
        getSupabase().from("menu_items").select("*").order("sort_order"),
      ]);
      if (catRes.data) setCategories(catRes.data);
      if (itemRes.data) setMenuItems(itemRes.data);
      setLoading(false);
    }
    fetchData();
  }, []);

  const handleAddItem = async () => {
    if (!form.name || !form.price || !form.category_id) return;
    setSaving(true);

    const { data, error } = await getSupabase()
      .from("menu_items")
      .insert({
        name: form.name,
        description: form.description,
        price: parseFloat(form.price),
        category_id: form.category_id,
        available: form.available,
        sort_order: menuItems.length,
      })
      .select()
      .single();

    if (data) {
      setMenuItems((prev) => [...prev, data]);
      setForm(emptyForm);
      setShowAddForm(false);
    }
    setSaving(false);
  };

  const handleUpdateItem = async (id: string) => {
    if (!form.name || !form.price || !form.category_id) return;
    setSaving(true);

    const { data, error } = await getSupabase()
      .from("menu_items")
      .update({
        name: form.name,
        description: form.description,
        price: parseFloat(form.price),
        category_id: form.category_id,
        available: form.available,
      })
      .eq("id", id)
      .select()
      .single();

    if (data) {
      setMenuItems((prev) => prev.map((i) => (i.id === id ? data : i)));
      setEditingItem(null);
      setForm(emptyForm);
    }
    setSaving(false);
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm("Delete this item? This cannot be undone.")) return;

    await getSupabase().from("menu_items").delete().eq("id", id);
    setMenuItems((prev) => prev.filter((i) => i.id !== id));
  };

  const toggleAvailability = async (item: MenuItem) => {
    const { data } = await getSupabase()
      .from("menu_items")
      .update({ available: !item.available })
      .eq("id", item.id)
      .select()
      .single();

    if (data) {
      setMenuItems((prev) => prev.map((i) => (i.id === item.id ? data : i)));
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    const { data } = await getSupabase()
      .from("categories")
      .insert({
        name: newCategoryName.trim(),
        sort_order: categories.length,
      })
      .select()
      .single();

    if (data) {
      setCategories((prev) => [...prev, data]);
      setNewCategoryName("");
      setShowAddCategory(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    const hasItems = menuItems.some((i) => i.category_id === id);
    if (hasItems) {
      alert("Cannot delete a category that has menu items. Remove the items first.");
      return;
    }
    if (!confirm("Delete this category?")) return;

    await getSupabase().from("categories").delete().eq("id", id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
  };

  const startEditing = (item: MenuItem) => {
    setEditingItem(item.id);
    setShowAddForm(false);
    setForm({
      name: item.name,
      description: item.description,
      price: item.price.toString(),
      category_id: item.category_id,
      available: item.available,
    });
  };

  const getCategoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name || "Unknown";

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-gray-400">Loading menu...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <header className="bg-gray-800 border-b border-gray-700 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-bold text-kitchen-400">
            Menu Management
          </h1>
          <div className="flex items-center gap-3">
            <Link
              href="/kitchen/orders"
              className="text-sm text-kitchen-400 hover:text-kitchen-300"
            >
              Orders
            </Link>
            <button
              onClick={() => {
                localStorage.removeItem("kitchenAuth");
                router.push("/kitchen");
              }}
              className="text-sm text-gray-500 hover:text-gray-300"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* Categories section */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Categories</h2>
            <button
              onClick={() => setShowAddCategory(!showAddCategory)}
              className="text-sm text-kitchen-400 hover:text-kitchen-300"
            >
              {showAddCategory ? "Cancel" : "+ Add Category"}
            </button>
          </div>

          {showAddCategory && (
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Category name"
                className="flex-1 px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white text-sm outline-none focus:border-kitchen-400"
              />
              <button onClick={handleAddCategory} className="btn-kitchen text-sm">
                Add
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center gap-1.5 bg-gray-800 px-3 py-1.5 rounded-lg text-sm"
              >
                <span>{cat.name}</span>
                <button
                  onClick={() => handleDeleteCategory(cat.id)}
                  className="text-gray-500 hover:text-red-400 ml-1"
                  title="Delete category"
                >
                  x
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Add item button */}
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold">Menu Items</h2>
          <button
            onClick={() => {
              setShowAddForm(!showAddForm);
              setEditingItem(null);
              setForm({
                ...emptyForm,
                category_id: categories[0]?.id || "",
              });
            }}
            className="btn-kitchen text-sm"
          >
            {showAddForm ? "Cancel" : "+ Add Item"}
          </button>
        </div>

        {/* Add/Edit form */}
        {(showAddForm || editingItem) && (
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 space-y-3">
            <h3 className="font-semibold">
              {editingItem ? "Edit Item" : "New Item"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Item name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm outline-none focus:border-kitchen-400"
              />
              <input
                type="number"
                placeholder="Price"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm outline-none focus:border-kitchen-400"
              />
              <select
                value={form.category_id}
                onChange={(e) =>
                  setForm({ ...form, category_id: e.target.value })
                }
                className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm outline-none focus:border-kitchen-400"
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.available}
                  onChange={(e) =>
                    setForm({ ...form, available: e.target.checked })
                  }
                  className="rounded"
                />
                Available
              </label>
            </div>
            <textarea
              placeholder="Description"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              rows={2}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm outline-none focus:border-kitchen-400"
            />
            <div className="flex gap-2">
              <button
                onClick={() =>
                  editingItem
                    ? handleUpdateItem(editingItem)
                    : handleAddItem()
                }
                disabled={saving}
                className="btn-kitchen text-sm"
              >
                {saving
                  ? "Saving..."
                  : editingItem
                  ? "Update Item"
                  : "Add Item"}
              </button>
              <button
                onClick={() => {
                  setEditingItem(null);
                  setShowAddForm(false);
                  setForm(emptyForm);
                }}
                className="btn-secondary text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Menu items list */}
        <div className="space-y-2">
          {categories.map((cat) => {
            const catItems = menuItems.filter(
              (i) => i.category_id === cat.id
            );
            if (catItems.length === 0) return null;
            return (
              <div key={cat.id}>
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-2 mt-4">
                  {cat.name}
                </h3>
                {catItems.map((item) => (
                  <div
                    key={item.id}
                    className={`bg-gray-800 rounded-lg border p-3 flex items-center justify-between mb-2 ${
                      item.available
                        ? "border-gray-700"
                        : "border-red-900/50 opacity-60"
                    }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{item.name}</span>
                        <span className="text-kitchen-400 text-sm">
                          ${item.price.toFixed(2)}
                        </span>
                        {!item.available && (
                          <span className="text-xs text-red-400 bg-red-900/30 px-2 py-0.5 rounded">
                            Unavailable
                          </span>
                        )}
                      </div>
                      {item.description && (
                        <p className="text-xs text-gray-500 mt-0.5">
                          {item.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 ml-3">
                      <button
                        onClick={() => toggleAvailability(item)}
                        className={`text-xs px-2 py-1 rounded transition-colors ${
                          item.available
                            ? "bg-green-900/30 text-green-400 hover:bg-green-900/50"
                            : "bg-gray-700 text-gray-400 hover:bg-gray-600"
                        }`}
                      >
                        {item.available ? "Available" : "Enable"}
                      </button>
                      <button
                        onClick={() => startEditing(item)}
                        className="text-xs text-kitchen-400 hover:text-kitchen-300"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        className="text-xs text-red-400 hover:text-red-300"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
