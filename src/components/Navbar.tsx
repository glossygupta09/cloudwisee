"use client";

import { Cloud, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/analyze", label: "Analyze" },
  { href: "/how-we-decide", label: "How We Decide" },
  { href: "/concepts", label: "Concepts" },
  { href: "/scenarios", label: "Scenarios" },
  { href: "/compare", label: "Compare" },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="cw-container flex h-16 items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 text-navy-900 transition-opacity hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-navy-900 via-brand-700 to-indigo-600 text-white shadow-sm">
            <Cloud className="h-5 w-5" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-base font-bold tracking-tight">CloudWise</span>
            <span className="mt-0.5 text-[10px] font-medium uppercase tracking-widest text-slate-500">
              Cost &amp; Model Advisor
            </span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => {
            const active =
              pathname === link.href ||
              (link.href === "/scenarios" && pathname?.startsWith("/scenario/"));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* CTA + Mobile Toggle */}
        <div className="flex items-center gap-2">
          <Link href="/analyze" className="hidden sm:inline-flex cw-btn-primary py-2">
            Start Analysis
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 lg:hidden hover:bg-slate-100"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white lg:hidden animate-fade-in">
          <nav className="cw-container flex flex-col gap-1 py-3">
            {NAV_LINKS.map((link) => {
              const active =
                pathname === link.href ||
                (link.href === "/scenarios" && pathname?.startsWith("/scenario/"));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-brand-50 text-brand-700"
                      : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              href="/analyze"
              onClick={() => setMobileOpen(false)}
              className="cw-btn-primary mt-2 w-full"
            >
              Start Analysis
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
