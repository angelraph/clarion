import Link from "next/link";
import { LIVE, LIVE_NET } from "@/lib/config";

const COLS = [
  {
    head: "Product",
    links: [
      { href: "/beacon", label: "Randomness beacon" },
      { href: "/oracle", label: "Price oracle" },
      { href: "/registry", label: "Registry" },
    ],
  },
  {
    head: "Trust",
    links: [
      { href: "/verify", label: "Proof Room" },
      { href: "/certified", label: "Certified" },
      { href: "/attack", label: "Attack Lab" },
    ],
  },
  {
    head: "Build",
    links: [
      { href: "/developers", label: "Developer guide" },
      { href: "/faq", label: "FAQ" },
      { href: "https://github.com/angelraph/clarion", label: "Source on GitHub" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-[var(--border)]">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <div className="font-display text-3xl">Clarion</div>
          <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">
            Randomness and prices for Gno.land that you can check yourself. Every number on this site is read live from{" "}
            {LIVE_NET === "mainnet" ? "Gno.land mainnet, and history from the Onyx testnet." : "the Onyx testnet."}
          </p>
        </div>
        {COLS.map((c) => (
          <div key={c.head}>
            <div className="eyebrow mb-4">{c.head}</div>
            <ul className="space-y-2.5 text-sm">
              {c.links.map((l) =>
                l.href.startsWith("http") ? (
                  <li key={l.href}>
                    <a href={l.href} target="_blank" rel="noreferrer" className="text-[var(--dim)] transition-colors hover:text-[var(--foreground)]">
                      {l.label}
                    </a>
                  </li>
                ) : (
                  <li key={l.href}>
                    <Link href={l.href} className="text-[var(--dim)] transition-colors hover:text-[var(--foreground)]">
                      {l.label}
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] px-5 py-6 text-xs text-[var(--dim)]">
        <span>Built for the Gnome Tavern hackathon on Gno.land.</span>
        <span className="mono">{LIVE.chainId} · {LIVE.short}</span>
      </div>
    </footer>
  );
}
