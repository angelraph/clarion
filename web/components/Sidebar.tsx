"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const ITEMS = [
  { href: "/overview", label: "Overview", icon: "◳" },
  { href: "/oracle", label: "Price Oracle", icon: "◉" },
  { href: "/beacon", label: "Randomness Beacon", icon: "◈" },
  { href: "/verify", label: "Proof Room", icon: "✓" },
  { href: "/registry", label: "Registry", icon: "▤" },
  { href: "/attesters", label: "Attesters", icon: "◫" },
  { href: "/developers", label: "Developers", icon: "◆" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const nav = (
    <nav className="flex flex-col gap-0.5 p-3">
      {ITEMS.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
              active
                ? "bg-[var(--surface-raised)] text-[var(--foreground)]"
                : "text-[var(--muted)] hover:bg-[var(--surface-raised)]/60 hover:text-[var(--foreground)]"
            }`}
          >
            <span
              className={`flex h-5 w-5 items-center justify-center text-base ${
                active ? "text-[var(--accent-cyan)]" : "text-[var(--muted)]"
              }`}
            >
              {item.icon}
            </span>
            {item.label}
          </Link>
        );
      })}
      <div className="mx-3 my-3 border-t border-[var(--border)]" />
      <Link
        href="/faq"
        onClick={() => setMobileOpen(false)}
        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
          pathname === "/faq"
            ? "bg-[var(--surface-raised)] text-[var(--foreground)]"
            : "text-[var(--muted)] hover:bg-[var(--surface-raised)]/60 hover:text-[var(--foreground)]"
        }`}
      >
        <span className="flex h-5 w-5 items-center justify-center text-base">?</span>
        FAQ
      </Link>
    </nav>
  );

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed bottom-5 right-5 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-raised)] shadow-lg lg:hidden"
        aria-label="Open navigation"
      >
        <span className="mono text-sm">☰</span>
      </button>

      <aside className="sticky top-[57px] hidden h-[calc(100vh-57px)] w-60 shrink-0 overflow-y-auto border-r border-[var(--border)] bg-[var(--surface)]/40 lg:block">
        {nav}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute left-0 top-0 h-full w-64 border-r border-[var(--border)] bg-[var(--background)]">
            {nav}
          </aside>
        </div>
      )}
    </>
  );
}
