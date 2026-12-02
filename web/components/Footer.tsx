import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-[var(--border)] py-10">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 text-sm text-[var(--muted)] md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <div className="text-[var(--foreground)]">Clarion</div>
          <p className="mt-2 leading-relaxed">
            A verifiable randomness beacon and price oracle for Gno.land. Every
            number on this site comes from a live query against the Onyx
            testnet — nothing here is simulated.
          </p>
        </div>

        <div className="flex gap-12">
          <div>
            <div className="mb-2 text-xs uppercase tracking-wide text-[var(--muted)]/70">
              Product
            </div>
            <ul className="space-y-1.5">
              <li><Link href="/oracle" className="hover:text-[var(--foreground)]">Price Oracle</Link></li>
              <li><Link href="/beacon" className="hover:text-[var(--foreground)]">Randomness Beacon</Link></li>
              <li><Link href="/registry" className="hover:text-[var(--foreground)]">Registry</Link></li>
            </ul>
          </div>
          <div>
            <div className="mb-2 text-xs uppercase tracking-wide text-[var(--muted)]/70">
              Resources
            </div>
            <ul className="space-y-1.5">
              <li><Link href="/developers" className="hover:text-[var(--foreground)]">Developer Hub</Link></li>
              <li><Link href="/faq" className="hover:text-[var(--foreground)]">FAQ</Link></li>
              <li>
                <a
                  href="https://github.com/angelraph/clarion"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--foreground)]"
                >
                  Source
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-7xl border-t border-[var(--border)] px-5 pt-6 text-xs text-[var(--muted)]/70">
        Built for the Gnome Tavern Hackathon on Gno.land. Testnet software —
        Onyx can reset at any time.
      </div>
    </footer>
  );
}
