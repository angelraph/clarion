"use client";

import { useMemo, useState } from "react";
import { StatusPill, MonoHash, Table, Tr, Td } from "@/components/ui";
import type { BeaconRequestRow } from "@/lib/parse";

export default function BeaconExplorer({
  requests,
}: {
  requests: BeaconRequestRow[];
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!query.trim()) return requests;
    return requests.filter((r) => r.id === query.trim());
  }, [requests, query]);

  return (
    <div>
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Look up a request by ID, e.g. 3"
          className="mono w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2.5 text-sm outline-none focus:border-[var(--accent-cyan)] sm:max-w-xs"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            Clear
          </button>
        )}
      </div>

      {filtered.length > 0 ? (
        <div className="card p-2">
          <Table columns={["Request #", "Status", "Consumer realm"]}>
            {filtered.map((r) => (
              <Tr key={r.id}>
                <Td>
                  <span className="mono">#{r.id}</span>
                </Td>
                <Td>
                  <StatusPill status={r.status} />
                </Td>
                <Td>
                  <MonoHash value={r.consumer} chars={16} />
                </Td>
              </Tr>
            ))}
          </Table>
        </div>
      ) : (
        <div className="card p-8 text-center text-sm text-[var(--muted)]">
          No request with ID &ldquo;{query}&rdquo; found in the current list.
        </div>
      )}
    </div>
  );
}
