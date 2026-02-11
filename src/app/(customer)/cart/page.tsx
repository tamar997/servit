"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { useCart } from "@/lib/cart-context";

export default function CartPage() {
  const router = useRouter();
  const { items, updateQuantity, updateNotes, removeItem, clearCart, totalPrice } =
    useCart();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmitOrder = async () => {
    const tableNumber = localStorage.getItem("tableNumber");
    if (!tableNumber || items.length === 0) return;

    setSubmitting(true);
    try {
      // Create order
      const { data: order, error: orderError } = await getSupabase()
        .from("orders")
        .insert({
          table_number: tableNumber,
          status: "pending",
          total_price: totalPrice,
        })
        .select()
        .single();

      if (orderError || !order) throw orderError;

      // Create order items
      const orderItems = items.map((item) => ({
        order_id: order.id,
        menu_item_id: item.menuItem.id,
        quantity: item.quantity,
        price_at_order: item.menuItem.price,
        notes: item.notes || null,
      }));

      const { error: itemsError } = await getSupabase()
        .from("order_items")
        .insert(orderItems);

      if (itemsError) throw itemsError;

      clearCart();
      router.push(`/order/${order.id}`);
    } catch (err) {
      console.error("Failed to submit order:", err);
      alert("Failed to submit order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
        <p className="text-gray-400 text-lg mb-4">Your cart is empty</p>
        <Link href="/menu" className="btn-primary">
          Back to Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-32">
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/menu" className="text-primary-600 font-medium">
            &larr; Menu
          </Link>
          <h1 className="text-xl font-bold">Your Order</h1>
          <div className="w-16" />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-4 space-y-3">
        {items.map((item) => (
          <div key={item.menuItem.id} className="card">
            <div className="flex justify-between items-start mb-2">
              <div className="flex-1">
                <h3 className="font-semibold">{item.menuItem.name}</h3>
                <p className="text-sm text-gray-500">
                  ${item.menuItem.price.toFixed(2)} each
                </p>
              </div>
              <button
                onClick={() => removeItem(item.menuItem.id)}
                className="text-red-400 hover:text-red-600 text-sm ml-2"
              >
                Remove
              </button>
            </div>

            <div className="flex items-center gap-3 mb-2">
              <button
                onClick={() =>
                  updateQuantity(item.menuItem.id, item.quantity - 1)
                }
                className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center font-bold"
              >
                -
              </button>
              <span className="font-semibold w-8 text-center">
                {item.quantity}
              </span>
              <button
                onClick={() =>
                  updateQuantity(item.menuItem.id, item.quantity + 1)
                }
                className="w-8 h-8 rounded-full bg-primary-500 hover:bg-primary-600 text-white flex items-center justify-center font-bold"
              >
                +
              </button>
              <span className="ml-auto font-bold text-primary-600">
                ${(item.menuItem.price * item.quantity).toFixed(2)}
              </span>
            </div>

            <input
              type="text"
              placeholder="Special instructions..."
              value={item.notes}
              onChange={(e) => updateNotes(item.menuItem.id, e.target.value)}
              className="w-full text-sm px-3 py-1.5 border border-gray-200 rounded-lg focus:ring-1 focus:ring-primary-400 outline-none"
            />
          </div>
        ))}
      </main>

      {/* Bottom bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg p-4 z-50">
        <div className="max-w-3xl mx-auto">
          <div className="flex justify-between mb-3">
            <span className="font-semibold text-gray-600">Total</span>
            <span className="font-bold text-xl">${totalPrice.toFixed(2)}</span>
          </div>
          <button
            onClick={handleSubmitOrder}
            disabled={submitting}
            className="btn-primary w-full py-3 text-lg"
          >
            {submitting ? "Placing Order..." : "Place Order"}
          </button>
        </div>
      </div>
    </div>
  );
}
