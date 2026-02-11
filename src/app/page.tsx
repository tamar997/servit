"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const [tableNumber, setTableNumber] = useState("");
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tableNumber.trim()) {
      localStorage.setItem("tableNumber", tableNumber.trim());
      router.push("/menu");
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-primary-100">
      <div className="card max-w-md w-full mx-4 text-center">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-primary-600 mb-2">SerVit</h1>
          <p className="text-gray-500">Welcome to our restaurant</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="table"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Enter your table number
            </label>
            <input
              id="table"
              type="text"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              placeholder="e.g. 12"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-400 focus:border-transparent outline-none text-center text-2xl"
              autoFocus
            />
          </div>
          <button
            type="submit"
            disabled={!tableNumber.trim()}
            className="btn-primary w-full py-3 text-lg"
          >
            View Menu
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100">
          <a
            href="/kitchen"
            className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
          >
            Kitchen Panel
          </a>
        </div>
      </div>
    </main>
  );
}
