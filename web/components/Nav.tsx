import Link from "next/link";
import Image from "next/image";

const LINKS = [
  { href: "/verify", label: "Proof Room" },
  { href: "/attack", label: "Attack Lab" },
  { href: "/certified", label: "Certified" },
  { href: "/developers", label: "Developers" },
];

export default function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[var(--background)]/70 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/clarion-logo.webp" alt="Clarion" width={24} height={24} className="rounded-sm" />
          <span className="text-[15px] font-semibold tight">Clarion</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-3 py-1.5 text-[13px] text-[var(--dim)] transition-colors hover:bg-white/[0.04] hover:text-[var(--foreground)]"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="https://github.com/angelraph/clarion"
            target="_blank"
            rel="noreferrer"
            className="hidden rounded-full px-3 py-1.5 text-[13px] text-[var(--dim)] transition-colors hover:text-[var(--foreground)] sm:block"
          >
            GitHub
          </a>
          <Link href="/overview" className="btn-primary !py-1.5 !text-[13px]">
            Dashboard
          </Link>
        </div>
      </div>
    </header>
  );
}
