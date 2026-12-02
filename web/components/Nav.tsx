import Link from "next/link";
import Image from "next/image";

export default function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--background)]/85 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between px-5 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/clarion-logo.webp" alt="Clarion" width={28} height={28} className="rounded-sm" />
          <span className="text-[15px] font-semibold tracking-tight">
            Clar<span className="brand-gradient-text">ion</span>
          </span>
        </Link>

        <Link
          href="/overview"
          className="rounded-md border border-[var(--border)] px-3.5 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-raised)]"
        >
          Open Dashboard
        </Link>
      </div>
    </header>
  );
}
