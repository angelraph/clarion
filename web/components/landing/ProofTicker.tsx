"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  fairdropEventCount,
  runProof,
  tavern21LastRevealed,
  type ProofResult,
  type VerifyKind,
} from "@/lib/universal";

const LABEL: Record<VerifyKind, string> = {
  beacon: "Clarion randomness",
  oracle: "Clarion price",
  settle: "Clarion settlement",
  fairdrop: "FairDrop raffle",
  tavern21: "Tavern21 roulette",
};

type Done = { kind: VerifyKind; id: string; verdict: ProofResult["verdict"]; ms: number };

const HEX = "0123456789abcdef";
const noise = (n: number) => Array.from({ length: n }, () => HEX[(Math.random() * 16) | 0]).join("");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A small window onto the Proof Room: it pulls real results off Onyx and
 * re-derives each one in this browser tab, one after another, forever. */
export default function ProofTicker() {
  const [current, setCurrent] = useState<{ kind: VerifyKind; id: string } | null>(null);
  const [scramble, setScramble] = useState("·".repeat(40));
  const [done, setDone] = useState<Done[]>([]);
  const [count, setCount] = useState({ ok: 0, bad: 0 });

  useEffect(() => {
    if (!current) return;
    const id = setInterval(() => setScramble(noise(40)), 55);
    return () => clearInterval(id);
  }, [current]);

  useEffect(() => {
    let live = true;
    (async () => {
      const queue: { kind: VerifyKind; id: string }[] = [];
      const [fd, t21] = await Promise.all([fairdropEventCount().catch(() => 0), tavern21LastRevealed().catch(() => 0)]);
      for (let i = 1; i <= Math.min(fd, 4); i++) queue.push({ kind: "fairdrop", id: String(i) });
      for (let i = Math.max(1, t21 - 3); i <= t21; i++) queue.push({ kind: "tavern21", id: String(i) });
      if (queue.length === 0) return;
      for (let n = 0; live; n++) {
        const job = queue[n % queue.length];
        setCurrent(job);
        const t0 = performance.now();
        const [res] = await Promise.all([runProof(job.kind, job.id).catch(() => null), sleep(1500)]);
        if (!live) return;
        if (!res || res.verdict === "pending" || res.verdict === "failed") continue;
        const ms = Math.round(performance.now() - t0);
        setCount((c) => ({ ok: c.ok + (res.verdict === "verified" ? 1 : 0), bad: c.bad + (res.verdict === "mismatch" ? 1 : 0) }));
        setDone((d) => [{ ...job, verdict: res.verdict, ms }, ...d].slice(0, 4));
        setCurrent(null);
        await sleep(1400);
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  return (
    <div className="card overflow-hidden !rounded-2xl !bg-[#0b0d13]/90 shadow-[0_40px_120px_-30px_rgba(76,125,255,0.35)] backdrop-blur-xl">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
          </div>
          <span className="eyebrow">Proof Room · running in this tab</span>
        </div>
        <span className="mono text-[11px] text-[var(--dim)]">
          <span className="text-[var(--good)]">{count.ok}</span> verified · {count.bad} mismatched
        </span>
      </div>

      <div className="px-5 py-5">
        <div className="eyebrow mb-2">{current ? "Recomputing from on-chain inputs" : "Waiting for the next result"}</div>
        <div className="flex items-baseline justify-between gap-4">
          <div className="text-lg tight">
            {current ? (
              <>
                {LABEL[current.kind]} <span className="mono text-[var(--dim)]">#{current.id}</span>
              </>
            ) : (
              <span className="text-[var(--dim)]">Fetching the next proof…</span>
            )}
          </div>
          {current && <span className="mono text-[11px] text-[var(--accent-cyan)]">sha-256</span>}
        </div>
        <div className="mono mt-2 truncate text-[13px] text-[var(--accent-cyan)]/80">
          {current ? scramble : "·".repeat(40)}
        </div>
      </div>

      <div className="border-t border-[var(--border)]">
        <AnimatePresence initial={false}>
          {done.map((d) => (
            <motion.div
              key={`${d.kind}-${d.id}-${d.ms}`}
              layout
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
            >
              <Link
                href={`/verify/${d.kind}/${d.id}`}
                className="flex items-center justify-between px-5 py-2.5 text-sm transition-colors hover:bg-white/[0.03]"
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                      d.verdict === "verified" ? "bg-[var(--good)]/15 text-[var(--good)]" : "bg-[var(--bad)]/15 text-[var(--bad)]"
                    }`}
                  >
                    {d.verdict === "verified" ? "✓" : "✗"}
                  </span>
                  {LABEL[d.kind]} <span className="mono text-[var(--dim)]">#{d.id}</span>
                </span>
                <span className="mono text-[11px] text-[var(--dim)]">
                  {d.verdict === "verified" ? "matches the chain" : "does not match"} · {d.ms} ms
                </span>
              </Link>
            </motion.div>
          ))}
        </AnimatePresence>
        {done.length === 0 && <div className="px-5 py-3 text-sm text-[var(--dim)]">Results appear here as they check out.</div>}
      </div>
    </div>
  );
}
