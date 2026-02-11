"use client";

import { MenuItem } from "@/types/database";
import { useCart } from "@/lib/cart-context";

export default function MenuItemCard({ item }: { item: MenuItem }) {
  const { items, addItem, removeItem, updateQuantity } = useCart();
  const cartItem = items.find((i) => i.menuItem.id === item.id);

  return (
    <div className="card flex flex-col justify-between">
      <div>
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-semibold text-lg">{item.name}</h3>
          <span className="font-bold text-primary-600 whitespace-nowrap ml-2">
            ${item.price.toFixed(2)}
          </span>
        </div>
        {item.description && (
          <p className="text-sm text-gray-500 mb-3">{item.description}</p>
        )}
      </div>

      <div className="mt-2">
        {cartItem ? (
          <div className="flex items-center justify-between">
            <button
              onClick={() =>
                updateQuantity(item.id, cartItem.quantity - 1)
              }
              className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center font-bold transition-colors"
            >
              -
            </button>
            <span className="font-semibold text-lg">{cartItem.quantity}</span>
            <button
              onClick={() =>
                updateQuantity(item.id, cartItem.quantity + 1)
              }
              className="w-8 h-8 rounded-full bg-primary-500 hover:bg-primary-600 text-white flex items-center justify-center font-bold transition-colors"
            >
              +
            </button>
          </div>
        ) : (
          <button
            onClick={() => addItem(item)}
            className="btn-primary w-full text-sm py-2"
          >
            Add to Order
          </button>
        )}
      </div>
    </div>
  );
}
