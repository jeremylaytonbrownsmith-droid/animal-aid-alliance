import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth/session";
import { AppNav } from "@/components/AppNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "Animal Aid Alliance — Clinic EMR",
  description: "Spay & neuter clinic EMR and management system for Animal Aid Alliance.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <html lang="en">
      <body className="min-h-screen bg-background antialiased">
        {user && <AppNav userName={user.name} />}
        {children}
      </body>
    </html>
  );
}
