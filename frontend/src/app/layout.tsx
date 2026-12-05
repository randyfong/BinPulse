import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BinPulse — City Rules & Prep Explorer",
  description: "Municipal recycling, compost, and trash rules explorer.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
