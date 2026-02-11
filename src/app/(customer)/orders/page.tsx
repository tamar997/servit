"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { OrderWithItems, OrderStatus } from "@/types/database";
import StatusBadge from "@/components/StatusBadge";

const statusSteps: OrderStatus[] = ["pending", "preparing", "ready", "served"];

export default function TableOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableNumber, setTableNumber] = useState("");

  useEffect(() => {
    const table = localStorage.getItem("tableNumber");
    if (!table) {
      router.push("/");
      return;
    }
    setTableNumber(table);

    async function fetchOrders() {
      const { data } = await getSupabase()
        .from("orders")
        .select("*, order_items(*, menu_items(*))")
        .eq("table_number", table!)
        .order("created_at", { ascending: false });

      if (data) setOrders(data as OrderWithItems[]);
      setLoading(false);
    }

    fetchOrders();

    // Real-time: listen for order changes for this table
    const channel = getSupabase()
      .channel(`table-orders-${table}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
          filter: `table_number=eq.${table}`,
        },
        async (payload: any) => {
          // Fetch the full order with items
          const { data } = await getSupabase()
            .from("orders")
            .select("*, order_items(*, menu_items(*))")
            .eq("id", payload.new.id)
            .single();
          if (data) {
            setOrders((prev) => [data as OrderWithItems, ...prev]);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `table_number=eq.${table}`,
        },
        (payload: any) => {
          setOrders((prev) =>
            prev.map((o) =>
              o.id === payload.new.id ? { ...o, ...payload.new } : o
            )
          );
        }
      )
      .subscribe();

    return () => {
      getSupabase().removeChannel(channel);
    };
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-gray-400 text-lg">
          Loading orders...
        </div>
      </div>
    );
  }

  const activeOrders = orders.filter(
    (o) => o.status !== "served" && o.status !== "cancelled"
  );
  const pastOrders = orders.filter(
    (o) => o.status === "served" || o.status === "cancelled"
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-primary-600">SerVit</h1>
            <p className="text-xs text-gray-400">Table {tableNumber}</p>
          </div>
          <Link href="/menu" className="text-primary-600 font-medium text-sm">
            Menu &rarr;
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <h2 className="text-lg font-bold text-gray-800">My Orders</h2>

        {orders.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-400 text-lg mb-4">No orders yet</p>
            <Link href="/menu" className="btn-primary inline-block">
              Browse Menu
            </Link>
          </div>
        ) : (
          <>
            {/* Active orders */}
            {activeOrders.length > 0 && (
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
                  Active Orders
                </h3>
                {activeOrders.map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
              </section>
            )}

            {/* Past orders */}
            {pastOrders.length > 0 && (
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
                  Past Orders
                </h3>
                {pastOrders.map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function OrderCard({ order }: { order: OrderWithItems }) {
  const currentStepIndex = statusSteps.indexOf(order.status);
  const isCancelled = order.status === "cancelled";
  const isServed = order.status === "served";

  return (
    <Link href={`/order/${order.id}`} className="block">
      <div
        className={`card transition-shadow hover:shadow-md ${
          isCancelled ? "opacity-60" : ""
        }`}
      >
        {/* Header row */}
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs text-gray-400">
            {new Date(order.created_at).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          <StatusBadge status={order.status} />
        </div>

        {/* Progress bar for active orders */}
        {!isCancelled && !isServed && (
          <div className="flex items-center gap-1 mb-3">
            {statusSteps.map((step, idx) => (
              <div
                key={step}
                className={`flex-1 h-1.5 rounded-full ${
                  idx <= currentStepIndex
                    ? "bg-primary-500"
                    : "bg-gray-200"
                }`}
              />
            ))}
          </div>
        )}

        {/* Order items summary */}
        <div className="space-y-1">
          {order.order_items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="text-gray-700">
                {item.quantity}x {item.menu_items?.name || "Unknown"}
              </span>
              <span className="text-gray-500">
                ${(item.price_at_order * item.quantity).toFixed(2)}
              </span>
            </div>
          ))}
        </div>

        {/* Total */}
        <div className="border-t border-gray-100 mt-2 pt-2 flex justify-between font-semibold text-sm">
          <span>Total</span>
          <span>${order.total_price.toFixed(2)}</span>
        </div>
      </div>
    </Link>
  );
}
