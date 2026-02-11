"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart-context";

export default function CartFloatingButton() {
  const { totalItems, totalPrice } = useCart();

  if (totalItems === 0) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200 shadow-lg z-50">
      <Link
        href="/cart"
        className="btn-primary w-full flex items-center justify-between py-3 px-6"
      >
        <span className="bg-primary-600 rounded-full w-7 h-7 flex items-center justify-center text-sm">
          {totalItems}
        </span>
        <span className="font-semibold">View Cart</span>
        <span className="font-semibold">${totalPrice.toFixed(2)}</span>
      </Link>
    </div>
  );
}
