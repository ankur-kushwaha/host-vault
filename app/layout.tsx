import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HostVault | Airbnb Ops & Inventory",
  description: "Airbnb property inventory, consumables, fixed assets, and turnover inspection operations.",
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
