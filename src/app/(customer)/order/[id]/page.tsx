"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { OrderWithItems, OrderStatus } from "@/types/database";
import StatusBadge from "@/components/StatusBadge";

const statusSteps: OrderStatus[] = ["pending", "preparing", "ready", "served"];

export default function OrderTrackingPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderWithItems | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchOrder() {
      const { data, error } = await getSupabase()
        .from("orders")
        .select("*, order_items(*, menu_items(*))")
        .eq("id", id)
        .single();

      if (data) setOrder(data as OrderWithItems);
      setLoading(false);
    }

    fetchOrder();

    // Real-time: listen for status changes on this order
    const channel = getSupabase()
      .channel(`order-${id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${id}`,
        },
        (payload: any) => {
          setOrder((prev) =>
            prev ? { ...prev, ...payload.new } : prev
          );
        }
      )
      .subscribe();

    return () => {
      getSupabase().removeChannel(channel);
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-gray-400 text-lg">Loading order...</div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <p className="text-gray-400 text-lg mb-4">Order not found</p>
        <Link href="/menu" className="btn-primary">
          Back to Menu
        </Link>
      </div>
    );
  }

  const currentStepIndex = statusSteps.indexOf(order.status);
  const isCancelled = order.status === "cancelled";

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-bold text-primary-600">SerVit</h1>
          <p className="text-sm text-gray-400">Table {order.table_number}</p>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Status tracker */}
        <div className="card">
          <h2 className="font-semibold text-lg mb-4">Order Status</h2>

          {isCancelled ? (
            <div className="text-center py-4">
              <StatusBadge status="cancelled" />
              <p className="text-gray-500 mt-2">This order has been cancelled</p>
            </div>
          ) : (
            <div className="flex items-center justify-between px-2">
              {statusSteps.map((step, idx) => (
                <div key={step} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                        idx <= currentStepIndex
                          ? "bg-primary-500 text-white"
                          : "bg-gray-200 text-gray-400"
                      }`}
                    >
                      {idx <= currentStepIndex ? "✓" : idx + 1}
                    </div>
                    <span className="text-xs mt-1 capitalize text-gray-500">
                      {step}
                    </span>
                  </div>
                  {idx < statusSteps.length - 1 && (
                    <div
                      className={`flex-1 h-1 mx-1 rounded ${
                        idx < currentStepIndex
                          ? "bg-primary-500"
                          : "bg-gray-200"
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Order items */}
        <div className="card">
          <h2 className="font-semibold text-lg mb-3">Order Details</h2>
          <div className="divide-y divide-gray-100">
            {order.order_items.map((item) => (
              <div key={item.id} className="py-2 flex justify-between">
                <div>
                  <span className="font-medium">
                    {item.quantity}x {item.menu_items?.name || "Unknown item"}
                  </span>
                  {item.notes && (
                    <p className="text-xs text-gray-400">Note: {item.notes}</p>
                  )}
                </div>
                <span className="text-gray-600">
                  ${(item.price_at_order * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-200 mt-3 pt-3 flex justify-between font-bold">
            <span>Total</span>
            <span>${order.total_price.toFixed(2)}</span>
          </div>
        </div>

        <div className="text-center flex justify-center gap-3">
          <Link href="/orders" className="btn-secondary inline-block">
            All Orders
          </Link>
          <Link href="/menu" className="btn-primary inline-block">
            Order More
          </Link>
        </div>
      </main>
    </div>
  );
}
