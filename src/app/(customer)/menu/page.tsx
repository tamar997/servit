"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { Category, MenuItem } from "@/types/database";
import MenuItemCard from "@/components/MenuItemCard";
import CartFloatingButton from "@/components/CartFloatingButton";

export default function MenuPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tableNumber, setTableNumber] = useState("");

  useEffect(() => {
    const table = localStorage.getItem("tableNumber");
    if (!table) {
      router.push("/");
      return;
    }
    setTableNumber(table);
  }, [router]);

  useEffect(() => {
    async function fetchMenu() {
      const [catRes, itemRes] = await Promise.all([
        getSupabase().from("categories").select("*").order("sort_order"),
        getSupabase()
          .from("menu_items")
          .select("*")
          .eq("available", true)
          .order("sort_order"),
      ]);

      if (catRes.data) {
        setCategories(catRes.data);
        if (catRes.data.length > 0 && !activeCategory) {
          setActiveCategory(catRes.data[0].id);
        }
      }
      if (itemRes.data) setMenuItems(itemRes.data);
      setLoading(false);
    }

    fetchMenu();

    // Real-time: listen for menu changes from kitchen
    const menuChannel = getSupabase()
      .channel("menu-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "menu_items" },
        (payload: any) => {
          if (payload.eventType === "INSERT") {
            const newItem = payload.new as MenuItem;
            if (newItem.available) {
              setMenuItems((prev) => [...prev, newItem]);
            }
          } else if (payload.eventType === "UPDATE") {
            const updated = payload.new as MenuItem;
            setMenuItems((prev) => {
              if (!updated.available) {
                return prev.filter((i) => i.id !== updated.id);
              }
              const exists = prev.find((i) => i.id === updated.id);
              if (exists) {
                return prev.map((i) => (i.id === updated.id ? updated : i));
              }
              return [...prev, updated];
            });
          } else if (payload.eventType === "DELETE") {
            const old = payload.old as { id: string };
            setMenuItems((prev) => prev.filter((i) => i.id !== old.id));
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "categories" },
        () => {
          // Refetch categories on any change
          getSupabase()
            .from("categories")
            .select("*")
            .order("sort_order")
            .then(({ data }) => {
              if (data) setCategories(data);
            });
        }
      )
      .subscribe();

    return () => {
      getSupabase().removeChannel(menuChannel);
    };
  }, []);

  const filteredItems = activeCategory
    ? menuItems.filter((i) => i.category_id === activeCategory)
    : menuItems;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-gray-400 text-lg">Loading menu...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-primary-600">SerVit</h1>
            <p className="text-xs text-gray-400">Table {tableNumber}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/orders"
              className="text-sm text-primary-500 hover:text-primary-700 font-medium"
            >
              My Orders
            </Link>
            <button
              onClick={() => {
                localStorage.removeItem("tableNumber");
                router.push("/");
              }}
              className="text-sm text-gray-400 hover:text-gray-600"
            >
              Change Table
            </button>
          </div>
        </div>

        {/* Category tabs */}
        <div className="max-w-3xl mx-auto px-4 pb-2 overflow-x-auto">
          <div className="flex gap-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  activeCategory === cat.id
                    ? "bg-primary-500 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Menu items grid */}
      <main className="max-w-3xl mx-auto px-4 py-4">
        {filteredItems.length === 0 ? (
          <p className="text-center text-gray-400 py-12">
            No items available in this category
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredItems.map((item) => (
              <MenuItemCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </main>

      <CartFloatingButton />
    </div>
  );
}
