"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { LIVE, LIVE_NET } from "@/lib/config";

async function latestHeight(): Promise<number | null> {
  try {
    const res = await fetch(LIVE.rpc, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "status", params: {} }),
      cache: "no-store",
    });
    const j = await res.json();
    const h = Number(j?.result?.sync_info?.latest_block_height);
    return Number.isFinite(h) && h > 0 ? h : null;
  } catch {
    return null;
  }
}

/** Each digit rolls when it changes, like a departures board. */
function Rolling({ value }: { value: string }) {
  return (
    <span className="inline-flex overflow-hidden">
      {value.split("").map((ch, i) => (
        <span key={i} className="relative inline-block" style={{ width: ch === "," ? "0.35em" : "0.62em" }}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={ch}
              className="absolute inset-0 text-center"
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              exit={{ y: "-100%", opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
            >
              {ch}
            </motion.span>
          </AnimatePresence>
          <span className="invisible">{ch}</span>
        </span>
      ))}
    </span>
  );
}

export default function LiveBlock() {
  const [h, setH] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    const tick = () => latestHeight().then((v) => live && v !== null && setH(v));
    tick();
    const id = setInterval(tick, 3500);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, []);

  return (
    <div className="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] py-1.5 pl-3 pr-4 text-xs text-[var(--dim)] backdrop-blur">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--good)] opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--good)]" />
      </span>
      <span>{LIVE_NET === "mainnet" ? "Live on Gno.land mainnet" : "Live on Onyx"}</span>
      <span className="h-3 w-px bg-white/15" />
      <span className="mono text-[var(--foreground)]">
        block {h === null ? "…" : <Rolling value={h.toLocaleString("en-US")} />}
      </span>
    </div>
  );
}
