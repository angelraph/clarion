"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";

const GROUPS = [
  {
    head: "Data",
    items: [
      { href: "/overview", label: "Overview", icon: "◳" },
      { href: "/oracle", label: "Price oracle", icon: "◉" },
      { href: "/beacon", label: "Randomness beacon", icon: "◈" },
      { href: "/registry", label: "Registry", icon: "▤" },
      { href: "/attesters", label: "Attesters", icon: "◫" },
    ],
  },
  {
    head: "Trust",
    items: [
      { href: "/verify", label: "Proof Room", icon: "✓" },
      { href: "/certified", label: "Certified", icon: "★" },
      { href: "/attack", label: "Attack Lab", icon: "⚔" },
    ],
  },
  {
    head: "Build",
    items: [
      { href: "/developers", label: "Developers", icon: "◆" },
      { href: "/faq", label: "FAQ", icon: "?" },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const nav = (
    <nav className="flex flex-col gap-6 p-3 pt-6">
      {GROUPS.map((g) => (
        <div key={g.head}>
          <div className="eyebrow mb-2 px-3 !text-[10px]">{g.head}</div>
          <div className="flex flex-col gap-0.5">
            {g.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] transition-colors ${
                    active ? "text-[var(--foreground)]" : "text-[var(--dim)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active"
                      className="absolute inset-0 rounded-lg border border-white/[0.06] bg-white/[0.05]"
                      transition={{ type: "spring", stiffness: 420, damping: 36 }}
                    />
                  )}
                  <span
                    className={`relative flex h-5 w-5 items-center justify-center text-sm ${
                      active ? "text-[var(--accent-cyan)]" : "text-[var(--dim)]"
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="relative">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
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

      <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 overflow-y-auto border-r border-[var(--border)] lg:block">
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
