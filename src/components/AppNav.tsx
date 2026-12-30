"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/register", label: "Register" },
  { href: "/owners", label: "Owners" },
  { href: "/schedule", label: "Schedule" },
  { href: "/checkin", label: "Check-in" },
  { href: "/board", label: "Live board" },
  { href: "/inventory", label: "Inventory" },
  { href: "/payments", label: "Payments" },
  { href: "/reports", label: "Reports" },
];

export function AppNav({ userName }: { userName: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-neutral-200 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70 print:hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" onClick={() => setOpen(false)}>
          <Image
            src="/brand/logo.png"
            alt="Animal Aid Alliance"
            width={48}
            height={48}
            className="h-12 w-12 transition-transform duration-200 hover:scale-105"
          />
          <span className="hidden text-sm font-bold tracking-tight text-brand-teal sm:inline">
            Animal Aid Alliance
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`group relative rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-200 ${
                  active ? "text-brand-teal" : "text-neutral-600 hover:text-brand-teal"
                }`}
              >
                {link.label}
                <span
                  className={`absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-brand-pink transition-all duration-200 ${
                    active ? "opacity-100" : "scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-100"
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        <div className="hidden shrink-0 items-center gap-3 md:flex">
          <span className="text-xs text-neutral-400">{userName}</span>
          <form action="/api/auth/logout" method="POST">
            <button
              type="submit"
              className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-600 transition-all duration-150 hover:-translate-y-0.5 hover:border-neutral-400 hover:shadow-sm active:translate-y-0"
            >
              Sign out
            </button>
          </form>
        </div>

        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex h-9 w-9 items-center justify-center rounded-md text-neutral-700 transition-colors duration-200 hover:bg-brand-slate-tint md:hidden"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-5 w-5">
            {open ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      <nav
        className={`grid overflow-hidden border-t border-neutral-200 bg-white transition-[grid-template-rows] duration-200 md:hidden ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr] border-t-0"
        }`}
      >
        {/* Padding lives on this inner wrapper, not the grid item itself —
            a grid item's own padding resists shrinking to a true 0fr row,
            which otherwise leaves a sliver of the first link visible even
            while "closed". */}
        <div className="min-h-0">
          <div className="flex flex-col gap-1 px-4 py-3">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-2 py-2 text-sm font-medium text-neutral-700 transition-colors duration-150 hover:bg-brand-slate-tint hover:text-brand-teal"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 flex items-center justify-between border-t border-neutral-200 pt-3">
              <span className="text-xs text-neutral-400">{userName}</span>
              <form action="/api/auth/logout" method="POST">
                <button
                  type="submit"
                  className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-600 hover:bg-neutral-50"
                >
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
