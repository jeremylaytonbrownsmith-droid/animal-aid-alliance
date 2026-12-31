"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icons";

const LINKS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Dashboard", icon: "grid" },
  { href: "/register", label: "Register", icon: "plus" },
  { href: "/intake-queue", label: "Intake queue", icon: "file" },
  { href: "/owners", label: "Owners", icon: "users" },
  { href: "/schedule", label: "Schedule", icon: "calendar" },
  { href: "/checkin", label: "Check-in", icon: "clipboard" },
  { href: "/board", label: "Live board", icon: "pulse" },
  { href: "/inventory", label: "Inventory", icon: "box" },
  { href: "/payments", label: "Payments", icon: "card" },
  { href: "/reports", label: "Reports", icon: "chart" },
];

export function AppSidebar({ userName }: { userName: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const initials =
    userName
      .split(" ")
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?";

  return (
    <>
      <header className="sticky top-0 z-50 flex items-center justify-between gap-3 border-b border-neutral-200 bg-white/90 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-white/70 md:hidden print:hidden">
        <Link href="/" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <Image src="/brand/logo.png" alt="Animal Aid Alliance" width={36} height={36} className="h-9 w-9" />
          <span className="text-sm font-semibold tracking-tight text-brand-teal">Animal Aid Alliance</span>
        </Link>
        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex h-9 w-9 items-center justify-center rounded-md text-neutral-700 transition-colors duration-200 hover:bg-brand-slate-tint"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-5 w-5">
            {open ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </header>

      {open && (
        <div className="fixed inset-x-0 top-[57px] z-40 max-h-[calc(100vh-57px)] overflow-y-auto bg-brand-teal px-3 py-3 md:hidden print:hidden">
          <NavLinks pathname={pathname} onNavigate={() => setOpen(false)} />
          <UserChip userName={userName} initials={initials} />
        </div>
      )}

      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-6 overflow-y-auto bg-brand-teal px-4 py-6 md:flex print:hidden">
        <Link href="/" className="flex items-center gap-2.5 px-1">
          <Image src="/brand/logo-mark.png" alt="Animal Aid Alliance" width={36} height={36} className="h-9 w-9 shrink-0" />
          <span className="text-sm font-semibold tracking-tight text-white">Animal Aid Alliance</span>
        </Link>
        <NavLinks pathname={pathname} />
        <div className="flex-1" />
        <UserChip userName={userName} initials={initials} />
      </aside>
    </>
  );
}

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      {LINKS.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onNavigate}
            className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
              active ? "bg-white/15 text-white" : "text-white/75 hover:bg-white/10 hover:text-white"
            }`}
          >
            <span
              aria-hidden
              className={`absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-brand-pink transition-opacity duration-150 ${
                active ? "opacity-100" : "opacity-0"
              }`}
            />
            <Icon name={link.icon} />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

function UserChip({ userName, initials }: { userName: string; initials: string }) {
  return (
    <div className="flex items-center gap-2.5 border-t border-white/10 pt-4">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-medium text-white">
        {initials}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-white">{userName}</p>
        <form action="/api/auth/logout" method="POST">
          <button type="submit" className="text-[11px] font-medium text-white/60 transition-colors duration-150 hover:text-white hover:underline">
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
