"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { KINDS, runProof, type ProofResult, type VerifyKind } from "@/lib/universal";
import { gnowebUrl } from "@/lib/config";

const VERDICT_STYLE: Record<ProofResult["verdict"], { cls: string; icon: string }> = {
  verified: { cls: "border-[var(--good)]/30 bg-[var(--good)]/10 text-[var(--good)]", icon: "✅" },
  mismatch: { cls: "border-[var(--bad)]/30 bg-[var(--bad)]/10 text-[var(--bad)]", icon: "⚠️" },
  pending: { cls: "border-[var(--border)] bg-[var(--surface-raised)] text-[var(--muted)]", icon: "⏳" },
  failed: { cls: "border-[var(--border)] bg-[var(--surface-raised)] text-[var(--muted)]", icon: "🛑" },
};

function friendly(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg.startsWith("vm:")) return "That realm isn't answering this query yet (it may not be deployed).";
  if (msg.toLowerCase().includes("fetch")) return "Couldn't reach the Onyx testnet RPC. Try again in a moment.";
  return msg;
}

export function proofPath(kind: VerifyKind, id: string) {
  return `/verify/${kind}/${id.split("/").map(encodeURIComponent).join("/")}`;
}

export function ProofView({ result }: { result: ProofResult }) {
  const v = VERDICT_STYLE[result.verdict];
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-5">
      <div className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm font-medium ${v.cls}`}>
        <span className="text-lg leading-none">{v.icon}</span>
        <span>{result.headline}</span>
      </div>

      <ol className="mt-4 space-y-2 text-sm leading-relaxed text-[var(--muted)]">
        {result.steps.map((s, i) => (
          <li key={i} className="flex gap-3">
            <span className="mono shrink-0 text-[var(--accent-cyan)]">{i + 1}.</span>
            <span className="mono break-all">{s}</span>
          </li>
        ))}
      </ol>

      {result.facts.length > 0 && (
        <dl className="mt-5 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {result.facts.map((f) => (
            <div key={f.label} className="flex justify-between gap-4 border-b border-[var(--border)] py-1.5">
              <dt className="text-[var(--muted)]">{f.label}</dt>
              <dd className="mono break-all text-right">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-5 flex flex-wrap gap-3 text-sm">
        <button
          onClick={() => {
            navigator.clipboard.writeText(window.location.origin + proofPath(result.kind, result.id));
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="rounded-lg border border-[var(--border)] px-3 py-1.5 hover:border-[var(--accent-cyan)]"
        >
          {copied ? "Link copied" : "Copy proof link"}
        </button>
        <a
          href={gnowebUrl(result.realm)}
          target="_blank"
          rel="noreferrer"
          className="rounded-lg border border-[var(--border)] px-3 py-1.5 hover:border-[var(--accent-cyan)]"
        >
          Open the realm on gnoweb ↗
        </a>
      </div>
    </div>
  );
}

export default function UniversalVerifier({ initialKind, initialId }: { initialKind?: VerifyKind; initialId?: string }) {
  const [kind, setKind] = useState<VerifyKind>(initialKind ?? "beacon");
  const [id, setId] = useState(initialId ?? "");
  const [loading, setLoading] = useState(Boolean(initialKind && initialId));
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProofResult | null>(null);

  const run = useCallback(async (k: VerifyKind, value: string) => {
    const v = value.trim();
    if (!v) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const r = await runProof(k, v);
      if (r === null) setError(`Nothing found for "${v}" on-chain.`);
      else setResult(r);
    } catch (e) {
      setError(friendly(e));
    } finally {
      setLoading(false);
    }
  }, []);

  // A proof link checks itself on open. State is only set from the
  // promise callbacks, never synchronously in the effect body.
  useEffect(() => {
    if (!initialKind || !initialId) return;
    let live = true;
    runProof(initialKind, initialId.trim())
      .then((r) => {
        if (!live) return;
        if (r === null) setError(`Nothing found for "${initialId}" on-chain.`);
        else setResult(r);
      })
      .catch((e) => live && setError(friendly(e)))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [initialKind, initialId]);

  const meta = KINDS.find((k) => k.kind === kind)!;

  return (
    <div className="card p-6">
      <div className="flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <button
            key={k.kind}
            onClick={() => {
              setKind(k.kind);
              setResult(null);
              setError(null);
            }}
            className={`rounded-full border px-3 py-1 text-xs ${
              kind === k.kind
                ? "border-[var(--accent-cyan)] text-[var(--accent-cyan)]"
                : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)]"
            }`}
          >
            {k.label}
            {k.who === "external" && <span className="ml-1 opacity-60">· other team</span>}
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm text-[var(--muted)]">
        {meta.who === "external"
          ? "This one isn't Clarion's. It's another team's fairness system. Clarion reads its public on-chain data and redoes its published math independently, so you don't have to trust them or us."
          : "Your browser pulls the raw inputs from the chain and redoes the math itself. No server says it's fine."}
      </p>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          value={id}
          onChange={(e) => setId(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && run(kind, id)}
          placeholder={meta.placeholder}
          className="mono w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2.5 text-sm outline-none focus:border-[var(--accent-cyan)] sm:max-w-xs"
        />
        <button
          onClick={() => run(kind, id)}
          disabled={loading || !id.trim()}
          className="rounded-lg bg-[var(--accent-cyan)] px-4 py-2.5 text-sm font-medium text-black disabled:opacity-40"
        >
          {loading ? "Recomputing…" : "Verify"}
        </button>
        {result && (
          <Link href={proofPath(result.kind, result.id)} className="self-center text-xs text-[var(--muted)] underline">
            permalink
          </Link>
        )}
      </div>

      {error && <p className="mt-4 text-sm text-[var(--bad)]">{error}</p>}
      {result && <ProofView result={result} />}
    </div>
  );
}
