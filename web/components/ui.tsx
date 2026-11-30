import { ReactNode } from "react";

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
      <div className="text-xs uppercase tracking-wide text-[var(--muted)]">{label}</div>
      <div className={`mt-2 text-2xl font-semibold ${toneClass}`}>{value}</div>
      {sub && <div className="mt-1 text-xs text-[var(--muted)]">{sub}</div>}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const s = status.toLowerCase();
  const isGood = s === "fulfilled" || s === "stable" || s === "active" || s === "live";
  const isWarn = s === "pending" || s === "unknown";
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
  columns: string[];
  children: ReactNode;
}) {
  return (
    <div className="scrollbar-thin overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-[var(--border)] text-left text-xs uppercase tracking-wide text-[var(--muted)]">
            {columns.map((c) => (
              <th key={c} className="px-4 py-2.5 font-medium">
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
  return <tr className="border-b border-[var(--border)]/60 last:border-0">{children}</tr>;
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
      title="Could not reach the Onyx testnet"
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
    <div className="mb-8">
      {eyebrow && (
        <div className="mb-2 text-xs font-medium uppercase tracking-widest text-[var(--accent-cyan)]">
          {eyebrow}
        </div>
      )}
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h1>
      {body && <p className="mt-3 max-w-2xl text-[var(--muted)]">{body}</p>}
    </div>
  );
}

export function TestnetBanner() {
  return (
    <div className="border-b border-[var(--warn)]/20 bg-[var(--warn)]/5 px-5 py-2 text-center text-xs text-[var(--warn)]">
      Onyx testnet — every figure on this page is live, but test-GNOT has no
      real value and the chain can reset at any time.
    </div>
  );
}
