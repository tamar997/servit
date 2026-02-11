"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { OrderWithItems, OrderStatus } from "@/types/database";
import StatusBadge from "@/components/StatusBadge";

const statusFlow: OrderStatus[] = ["pending", "preparing", "ready", "served"];

function getNextStatus(current: OrderStatus): OrderStatus | null {
  const idx = statusFlow.indexOf(current);
  if (idx === -1 || idx >= statusFlow.length - 1) return null;
  return statusFlow[idx + 1];
}

function getNextStatusLabel(current: OrderStatus): string {
  const next = getNextStatus(current);
  if (!next) return "";
  const labels: Record<string, string> = {
    preparing: "Start Preparing",
    ready: "Mark Ready",
    served: "Mark Served",
  };
  return labels[next] || next;
}

export default function KitchenOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"active" | "all">("active");

  useEffect(() => {
    if (!localStorage.getItem("kitchenAuth")) {
      router.push("/kitchen");
      return;
    }
  }, [router]);

  useEffect(() => {
    async function fetchOrders() {
      const query = getSupabase()
        .from("orders")
        .select("*, order_items(*, menu_items(*))")
        .order("created_at", { ascending: false });

      const { data } = await query;
      if (data) setOrders(data as OrderWithItems[]);
      setLoading(false);
    }

    fetchOrders();

    // Real-time: listen for new and updated orders
    const channel = getSupabase()
      .channel("kitchen-orders")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "orders" },
        async (payload: any) => {
          // Fetch full order with items
          const { data } = await getSupabase()
            .from("orders")
            .select("*, order_items(*, menu_items(*))")
            .eq("id", payload.new.id)
            .single();
          if (data) {
            setOrders((prev) => [data as OrderWithItems, ...prev]);
            // Play notification sound
            try {
              const audio = new Audio("/notification.mp3");
              audio.play().catch(() => {});
            } catch {}
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders" },
        (payload: any) => {
          setOrders((prev) =>
            prev.map((o) =>
              o.id === payload.new.id
                ? { ...o, ...(payload.new as Partial<OrderWithItems>) }
                : o
            )
          );
        }
      )
      .subscribe();

    return () => {
      getSupabase().removeChannel(channel);
    };
  }, []);

  const updateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    await getSupabase()
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);
  };

  const cancelOrder = async (orderId: string) => {
    await getSupabase()
      .from("orders")
      .update({ status: "cancelled" })
      .eq("id", orderId);
  };

  const filteredOrders =
    filter === "active"
      ? orders.filter((o) => !["served", "cancelled"].includes(o.status))
      : orders;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-gray-400 text-lg">Loading orders...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-kitchen-400">
              Kitchen Orders
            </h1>
            <span className="text-xs bg-kitchen-600 text-white px-2 py-0.5 rounded-full">
              {orders.filter((o) => o.status === "pending").length} pending
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex bg-gray-700 rounded-lg p-0.5">
              <button
                onClick={() => setFilter("active")}
                className={`px-3 py-1 rounded-md text-sm transition-colors ${
                  filter === "active"
                    ? "bg-kitchen-600 text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Active
              </button>
              <button
                onClick={() => setFilter("all")}
                className={`px-3 py-1 rounded-md text-sm transition-colors ${
                  filter === "all"
                    ? "bg-kitchen-600 text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                All
              </button>
            </div>
            <Link
              href="/kitchen/menu"
              className="text-sm text-kitchen-400 hover:text-kitchen-300"
            >
              Manage Menu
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

      <main className="max-w-7xl mx-auto px-4 py-6">
        {filteredOrders.length === 0 ? (
          <div className="text-center text-gray-500 py-20">
            <p className="text-2xl mb-2">No orders yet</p>
            <p className="text-sm">New orders will appear here in real-time</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredOrders.map((order) => {
              const nextStatus = getNextStatus(order.status);
              return (
                <div
                  key={order.id}
                  className={`bg-gray-800 rounded-xl border p-4 ${
                    order.status === "pending"
                      ? "border-yellow-500/50 shadow-lg shadow-yellow-500/10"
                      : order.status === "preparing"
                      ? "border-blue-500/50"
                      : "border-gray-700"
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <span className="text-lg font-bold">
                        Table {order.table_number}
                      </span>
                      <p className="text-xs text-gray-500">
                        {new Date(order.created_at).toLocaleTimeString()}
                      </p>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>

                  <div className="space-y-1.5 mb-4">
                    {order.order_items.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between text-sm"
                      >
                        <span>
                          <span className="font-semibold text-kitchen-300">
                            {item.quantity}x
                          </span>{" "}
                          {item.menu_items?.name || "Unknown"}
                        </span>
                      </div>
                    ))}
                    {order.order_items.some((i) => i.notes) && (
                      <div className="mt-2 pt-2 border-t border-gray-700">
                        {order.order_items
                          .filter((i) => i.notes)
                          .map((i) => (
                            <p
                              key={i.id}
                              className="text-xs text-yellow-400"
                            >
                              {i.menu_items?.name}: {i.notes}
                            </p>
                          ))}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    {nextStatus && (
                      <button
                        onClick={() =>
                          updateOrderStatus(order.id, nextStatus)
                        }
                        className="btn-kitchen flex-1 text-sm py-2"
                      >
                        {getNextStatusLabel(order.status)}
                      </button>
                    )}
                    {!["served", "cancelled"].includes(order.status) && (
                      <button
                        onClick={() => cancelOrder(order.id)}
                        className="bg-red-900/50 hover:bg-red-900 text-red-300 px-3 py-2 rounded-lg text-sm transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
