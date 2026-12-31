import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { getCurrentUser } from "@/lib/auth/session";
import { AppSidebar } from "@/components/AppSidebar";
import { AppFooter } from "@/components/AppFooter";
import { DemoBanner } from "@/components/DemoBanner";
import { ServiceWorkerRegistration } from "@/components/ServiceWorkerRegistration";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

export const metadata: Metadata = {
  title: "Animal Aid Alliance — Clinic EMR",
  description: "Spay & neuter clinic EMR and management system for Animal Aid Alliance.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/brand/apple-touch-icon.png",
  },
  // iOS Safari still relies on these legacy tags (in addition to the
  // manifest) to install as a standalone, full-screen app rather than
  // opening a browser tab when launched from the Home Screen. Next's
  // `appleWebApp` field no longer emits the `capable` meta tag itself
  // (only title/status-bar-style), so it's added explicitly via `other`.
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "AAA Clinic",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  themeColor: "#1a5c60",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <html lang="en" className={figtree.variable}>
      <body
        className={`min-h-screen bg-background font-sans antialiased ${user ? "flex flex-col md:flex-row" : "flex flex-col"}`}
      >
        <ServiceWorkerRegistration />
        {user && <AppSidebar userName={user.name} />}
        <div className="flex min-h-screen flex-1 flex-col">
          <DemoBanner signedIn={user !== null} />
          <div className="flex-1">{children}</div>
          {user && <AppFooter />}
        </div>
      </body>
    </html>
  );
}
