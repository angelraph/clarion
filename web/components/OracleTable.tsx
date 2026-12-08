"use client";

import { useEffect, useMemo, useState } from "react";
import { Table, Tr, Td, FilterChip, InfoTip } from "@/components/ui";
import type { OracleFeedRow } from "@/lib/parse";

const FRESH_WINDOW_SECONDS = 600; // 10 minutes

export default function OracleTable({ feeds }: { feeds: OracleFeedRow[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "fresh" | "stale">("all");

  // Read the clock outside render, then refresh it so "fresh" ages out on its own.
  const [nowSeconds, setNowSeconds] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const id = setInterval(() => setNowSeconds(Math.floor(Date.now() / 1000)), 30_000);
    return () => clearInterval(id);
  }, []);

  const filtered = useMemo(() => {
    return feeds.filter((f) => {
      if (query && !f.symbol.toLowerCase().includes(query.toLowerCase())) {
        return false;
      }
      const isFresh = nowSeconds - f.timestamp <= FRESH_WINDOW_SECONDS;
      if (filter === "fresh" && !isFresh) return false;
      if (filter === "stale" && isFresh) return false;
      return true;
    });
  }, [feeds, query, filter, nowSeconds]);

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Quick search a symbol…"
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent-cyan)] sm:max-w-xs"
        />
        <div className="flex gap-2">
          <FilterChip label="All" active={filter === "all"} onClick={() => setFilter("all")} />
          <FilterChip label="Fresh" active={filter === "fresh"} onClick={() => setFilter("fresh")} />
          <FilterChip label="Stale" active={filter === "stale"} onClick={() => setFilter("stale")} />
        </div>
      </div>

      <div className="card p-2">
        <Table
          columns={[
            "Symbol",
            <span key="price" className="inline-flex items-center">
              Price (USD)
              <InfoTip text="The plain median across all accepted submissions for this symbol." />
            </span>,
            <span key="subs" className="inline-flex items-center">
              Submitters
              <InfoTip text="How many independent attesters' submissions are folded into this price." />
            </span>,
            <span key="fresh" className="inline-flex items-center">
              Last updated
              <InfoTip text="Green means updated within the last 10 minutes; amber means stale." />
            </span>,
          ]}
        >
          {filtered.map((f) => {
            const isFresh = nowSeconds - f.timestamp <= FRESH_WINDOW_SECONDS;
            return (
              <Tr key={f.symbol}>
                <Td>
                  <span className="font-medium">{f.symbol}</span>
                </Td>
                <Td className="mono">
                  {(f.price / 1e8).toLocaleString(undefined, { maximumFractionDigits: 4 })}
                </Td>
                <Td>{f.submitters}</Td>
                <Td className="mono text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isFresh ? "bg-[var(--good)]" : "bg-[var(--warn)]"
                      }`}
                    />
                    {f.timestamp ? new Date(f.timestamp * 1000).toLocaleString() : "—"}
                  </span>
                </Td>
              </Tr>
            );
          })}
          {filtered.length === 0 && (
            <Tr>
              <Td>
                <span className="text-[var(--muted)]">No feed matches &ldquo;{query}&rdquo;.</span>
              </Td>
              <Td>{""}</Td>
              <Td>{""}</Td>
              <Td>{""}</Td>
            </Tr>
          )}
        </Table>
      </div>
    </div>
  );
}
