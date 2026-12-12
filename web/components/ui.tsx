import { ReactNode } from "react";
import { LIVE_NET, NETWORKS, netOf } from "@/lib/config";

export function StatCard({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: "default" | "good" | "warn" | "bad";
}) {
  const toneClass =
    tone === "good"
      ? "text-[var(--good)]"
      : tone === "warn"
      ? "text-[var(--warn)]"
      : tone === "bad"
      ? "text-[var(--bad)]"
      : "text-[var(--foreground)]";
  return (
    <div className="card p-5">
      <div className="eyebrow">{label}</div>
      <div className={`mt-3 text-[26px] font-medium tight ${toneClass}`}>{value}</div>
      {sub && <div className="mt-1 text-xs text-[var(--muted)]">{sub}</div>}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const s = status.toLowerCase();
  const isGood = s === "fulfilled" || s === "stable" || s === "active" || s === "live";
  const isWarn = s === "pending" || s === "unknown" || s === "commit" || s === "reveal" || s === "ready";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs ${
        isGood
          ? "border-[var(--good)]/30 bg-[var(--good)]/10 text-[var(--good)]"
          : isWarn
          ? "border-[var(--warn)]/30 bg-[var(--warn)]/10 text-[var(--warn)]"
          : "border-[var(--border)] bg-[var(--surface-raised)] text-[var(--muted)]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isGood ? "bg-[var(--good)]" : isWarn ? "bg-[var(--warn)]" : "bg-[var(--muted)]"
        }`}
      />
      {status}
    </span>
  );
}

export function MonoHash({ value, chars = 10 }: { value: string; chars?: number }) {
  const short =
    value.length > chars * 2 + 3
      ? `${value.slice(0, chars)}…${value.slice(-chars)}`
      : value;
  return <span className="mono text-[13px] text-[var(--foreground)]/90">{short}</span>;
}

export function Table({
  columns,
  children,
}: {
  columns: ReactNode[];
  children: ReactNode;
}) {
  return (
    <div className="scrollbar-thin overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="mono border-b border-[var(--border)] text-left text-[10.5px] uppercase tracking-[0.12em] text-[var(--dim)]">
            {columns.map((c, i) => (
              <th key={i} className="px-4 py-2.5 font-medium">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Tr({ children }: { children: ReactNode }) {
  return <tr className="border-b border-[var(--border)]/60 transition-colors last:border-0 hover:bg-white/[0.02]">{children}</tr>;
}

export function Td({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>;
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-14 text-center">
      <div className="text-sm font-medium text-[var(--foreground)]">{title}</div>
      <div className="max-w-md text-sm text-[var(--muted)]">{body}</div>
    </div>
  );
}

export function UnavailableState({ realm }: { realm: string }) {
  return (
    <EmptyState
      title={`Could not reach the ${NETWORKS[netOf(realm)].label}`}
      body={`The RPC query to ${realm} failed or timed out. This is a live network status, not a placeholder — try refreshing in a moment.`}
    />
  );
}

export function SectionHeading({
  eyebrow,
  title,
  body,
}: {
  eyebrow?: string;
  title: string;
  body?: string;
}) {
  return (
    <div className="mb-10">
      {eyebrow && <div className="eyebrow mb-4">{eyebrow}</div>}
      <h1 className="font-display text-[40px] md:text-[54px]">{title}</h1>
      {body && <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[var(--dim)]">{body}</p>}
    </div>
  );
}

export function InfoTip({ text }: { text: string }) {
  return (
    <span className="group relative ml-1 inline-flex cursor-help items-center">
      <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[var(--muted)]/50 text-[9px] leading-none text-[var(--muted)]">
        i
      </span>
      <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-52 -translate-x-1/2 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-2 text-xs normal-case leading-snug text-[var(--foreground)] opacity-0 shadow-xl transition-opacity group-hover:opacity-100">
        {text}
      </span>
    </span>
  );
}

export function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${
        active
          ? "border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)]"
          : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
      }`}
    >
      {label}
    </button>
  );
}

export function TestnetBanner() {
  if (LIVE_NET === "mainnet") {
    return (
      <div className="mono border-b border-[var(--border)] px-8 py-2 text-[11px] text-[var(--dim)]">
        <span className="text-[var(--good)]">●</span> Gno.land mainnet · the current realms are read live from gnoland-1.
        Older versions and other teams&apos; rounds are read from the Onyx testnet, where they live.
      </div>
    );
  }
  return (
    <div className="mono border-b border-[var(--border)] px-8 py-2 text-[11px] text-[var(--dim)]">
      <span className="text-[var(--warn)]">●</span> Onyx testnet · every figure here is live, but test GNOT has no value
      and the chain can reset.
    </div>
  );
}
