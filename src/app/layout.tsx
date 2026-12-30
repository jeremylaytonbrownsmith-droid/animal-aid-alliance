import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Animal Aid Alliance — Clinic EMR",
  description: "Spay & neuter clinic EMR and management system for Animal Aid Alliance.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
