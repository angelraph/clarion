"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { queryEval } from "@/lib/gno";
import { REALMS, gnowebUrl } from "@/lib/config";
import {
  EXTERNAL,
  checkFairdrop,
  checkTavern21,
  fairdropEventCount,
  fetchFairdropProof,
  fetchTavern21Round,
  parseTuple,
  tavern21LastRevealed,
} from "@/lib/universal";

type Row = {
  key: string;
  name: string;
  builder: string;
  realm: string;
  checked: number;
  passed: number;
  failed: number;
  links: { label: string; href: string }[];
  onchain: string;
  status: "running" | "done" | "error";
};

const TAVERN_WINDOW = 10;

async function readAudit(realm: string, target: string) {
  const t = parseTuple(await queryEval(realm, `GetTarget(${JSON.stringify(target)})`));
  if (t[1]?.value !== "true") return null;
  const [, , , audits, passed, failed, , certified] = t[0].value.split("|");
  return { audits, passed, failed, certified: certified === "true" };
}

// audit/v2 is current. Until it has audits of its own, show the record
// earned on audit v1, labelled as such.
async function onchainRecord(target: string): Promise<string> {
  try {
    let rec = await readAudit(REALMS.auditV2, target);
    let note = "";
    if (!rec || rec.audits === "0") {
      const old = await readAudit(REALMS.audit, target).catch(() => null);
      if (old && old.audits !== "0") {
        rec = old;
        note = " (audit v1)";
      }
    }
    if (!rec) return "not tracked";
    if (rec.audits === "0") return "no on-chain audits yet";
    return `${rec.passed} passed, ${rec.failed} failed, ${rec.audits} audits${rec.certified ? " · Certified" : ""}${note}`;
  } catch {
    return "audit realm not deployed yet";
  }
}

export default function CertifiedBoard() {
  const [rows, setRows] = useState<Row[]>([
    {
      key: "fairdrop",
      name: "FairDrop raffles",
      builder: "FairDrop team",
      realm: EXTERNAL.fairdrop,
      checked: 0,
      passed: 0,
      failed: 0,
      links: [],
      onchain: "…",
      status: "running",
    },
    {
      key: "tavern21",
      name: "Tavern21 roulette",
      builder: "Tavern21 team",
      realm: EXTERNAL.tavern21,
      checked: 0,
      passed: 0,
      failed: 0,
      links: [],
      onchain: "…",
      status: "running",
    },
  ]);

  useEffect(() => {
    let live = true;
    const update = (key: string, patch: Partial<Row> | ((r: Row) => Partial<Row>)) =>
      live && setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...(typeof patch === "function" ? patch(r) : patch) } : r)));

    const tally = (key: string, id: string, verdict: string, path: string) =>
      update(key, (r) => ({
        checked: r.checked + 1,
        passed: r.passed + (verdict === "verified" ? 1 : 0),
        failed: r.failed + (verdict === "mismatch" ? 1 : 0),
        links: [...r.links, { label: `#${id}`, href: path }],
      }));

    (async () => {
      try {
        const n = await fairdropEventCount();
        for (let i = 1; i <= n; i++) {
          const p = await fetchFairdropProof(String(i));
          if (!p || !p.seed) continue;
          const res = await checkFairdrop(String(i), p);
          tally("fairdrop", String(i), res.verdict, `/verify/fairdrop/${i}`);
        }
        update("fairdrop", { status: "done" });
      } catch {
        update("fairdrop", { status: "error" });
      }
    })();

    (async () => {
      try {
        const last = await tavern21LastRevealed();
        for (let i = Math.max(1, last - TAVERN_WINDOW + 1); i <= last; i++) {
          const r = await fetchTavern21Round(String(i));
          if (!r || !r.seed) continue;
          const res = await checkTavern21(String(i), r);
          tally("tavern21", String(i), res.verdict, `/verify/tavern21/${i}`);
        }
        update("tavern21", { status: "done" });
      } catch {
        update("tavern21", { status: "error" });
      }
    })();

    onchainRecord("fairdrop").then((s) => update("fairdrop", { onchain: s }));
    onchainRecord("tavern21").then((s) => update("tavern21", { onchain: s }));

    return () => {
      live = false;
    };
  }, []);

  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full text-sm">
        <thead className="text-left text-[var(--muted)]">
          <tr className="border-b border-[var(--border)]">
            <th className="px-5 py-3 font-normal">Project</th>
            <th className="px-5 py-3 font-normal">Checked in your browser just now</th>
            <th className="px-5 py-3 font-normal">On-chain audit record</th>
            <th className="px-5 py-3 font-normal">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const certified = r.status === "done" && r.passed > 0 && r.failed === 0;
            return (
              <tr key={r.key} className="border-b border-[var(--border)] align-top last:border-0">
                <td className="px-5 py-4">
                  <a href={gnowebUrl(r.realm)} target="_blank" rel="noreferrer" className="font-medium hover:underline">
                    {r.name}
                  </a>
                  <div className="text-xs text-[var(--muted)]">built by {r.builder}</div>
                </td>
                <td className="px-5 py-4">
                  <div className="mono">
                    {r.passed} passed · {r.failed} failed
                    {r.status === "running" && <span className="text-[var(--muted)]"> · checking…</span>}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-2 text-xs">
                    {r.links.map((l) => (
                      <Link key={l.href} href={l.href} className="mono text-[var(--accent-cyan)] hover:underline">
                        {l.label}
                      </Link>
                    ))}
                  </div>
                </td>
                <td className="px-5 py-4 text-[var(--muted)]">{r.onchain}</td>
                <td className="px-5 py-4">
                  {r.status === "error" ? (
                    <span className="text-[var(--bad)]">couldn&apos;t reach the chain</span>
                  ) : r.failed > 0 ? (
                    <span className="text-[var(--bad)]">✗ a result didn&apos;t check out</span>
                  ) : certified ? (
                    <span className="text-[var(--good)]">✓ every result checks out</span>
                  ) : r.status === "done" ? (
                    <span className="text-[var(--muted)]">nothing drawn yet</span>
                  ) : (
                    <span className="text-[var(--muted)]">…</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
