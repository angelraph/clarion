"use client";

import { useEffect, useState } from "react";
import { StatusPill } from "@/components/ui";

/** The oter.io-style hero: a big current/latest round number with a live
 * "watching the chain" pulse, instead of a plain stat tile. */
export default function BeaconLiveCard({
  latestId,
  latestStatus,
  totalRequests,
}: {
  latestId: string | null;
  latestStatus: string | null;
  totalRequests: number | null;
}) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const dots = ".".repeat((tick % 3) + 1);

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs text-[var(--muted)]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--good)] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--good)]" />
            </span>
            Watching r/clearcast/beacon{dots}
          </div>
          <div className="mono text-4xl font-semibold tracking-tight md:text-5xl">
            {latestId !== null ? `#${latestId}` : "—"}
          </div>
          <div className="mt-1 text-sm text-[var(--muted)]">
            Most recent randomness request
          </div>
        </div>

        <div className="flex items-center gap-8">
          {latestStatus && (
            <div>
              <div className="text-xs uppercase tracking-wide text-[var(--muted)]">Status</div>
              <div className="mt-1.5">
                <StatusPill status={latestStatus} />
              </div>
            </div>
          )}
          <div>
            <div className="text-xs uppercase tracking-wide text-[var(--muted)]">Total requests</div>
            <div className="mono mt-1 text-lg">{totalRequests ?? "—"}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
