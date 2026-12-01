"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { StatusPill } from "@/components/ui";

export default function HeroLivePanelClient({
  latestId,
  latestStatus,
  symbol,
  price,
}: {
  latestId: string | null;
  latestStatus: string | null;
  symbol: string | null;
  price: number | null;
}) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.7, delay: 0.3, ease: [0.21, 0.47, 0.32, 0.98] }}
      className="relative w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)]/90 p-6 shadow-2xl backdrop-blur"
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--good)] opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--good)]" />
          </span>
          r/clearcast/beacon{".".repeat((tick % 3) + 1)}
        </div>
        <span className="mono text-[10px] text-[var(--muted)]">onyx-1</span>
      </div>

      <div className="mono text-5xl font-semibold tracking-tight text-[var(--foreground)]">
        {latestId !== null ? `#${latestId}` : "—"}
      </div>
      <div className="mt-1 flex items-center gap-2 text-xs text-[var(--muted)]">
        latest randomness request
        {latestStatus && <StatusPill status={latestStatus} />}
      </div>

      <div className="my-4 border-t border-[var(--border)]" />

      <div className="flex items-center justify-between">
        <div className="text-xs text-[var(--muted)]">r/clearcast/oracle</div>
        <div className="mono text-xs text-[var(--muted)]">{symbol ?? "—"}</div>
      </div>
      <div className="mono mt-1 text-2xl text-[var(--accent-cyan)]">
        {price !== null ? `$${price.toFixed(4)}` : "—"}
      </div>

      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[var(--accent-violet)]/20 blur-3xl" />
    </motion.div>
  );
}
