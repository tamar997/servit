"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function KitchenLoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/kitchen/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (res.ok) {
        localStorage.setItem("kitchenAuth", "true");
        router.push("/kitchen/orders");
      } else {
        setError("Invalid password");
      }
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-kitchen-50 to-kitchen-100">
      <div className="card max-w-md w-full mx-4 text-center">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-kitchen-600 mb-2">
            Kitchen Panel
          </h1>
          <p className="text-gray-500">Enter password to access</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-kitchen-400 focus:border-transparent outline-none text-center"
            autoFocus
          />
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={loading || !password}
            className="btn-kitchen w-full py-3 text-lg"
          >
            {loading ? "Checking..." : "Enter Kitchen"}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-gray-100">
          <a
            href="/"
            className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
          >
            Customer Menu
          </a>
        </div>
      </div>
    </main>
  );
}
