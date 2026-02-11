import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SerVit - Restaurant Menu",
  description: "Order delicious food from our restaurant",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
