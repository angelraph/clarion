"use client";

import { useState } from "react";
import {
  verifyBeaconRequest,
  verifyOracleSymbol,
  type BeaconVerification,
  type OracleVerification,
} from "@/lib/verify";

function MatchBanner({ match, label }: { match: boolean; label: string }) {
  return (
    <div
      className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm font-medium ${
        match
          ? "border-[var(--good)]/30 bg-[var(--good)]/10 text-[var(--good)]"
          : "border-[var(--bad)]/30 bg-[var(--bad)]/10 text-[var(--bad)]"
      }`}
    >
      <span className="text-lg">{match ? "✅" : "⚠️"}</span>
      {label}
    </div>
  );
}

function StepsList({ steps }: { steps: string[] }) {
  return (
    <ol className="mt-4 space-y-2 text-sm leading-relaxed text-[var(--muted)]">
      {steps.map((s, i) => (
        <li key={i} className="flex gap-3">
          <span className="mono shrink-0 text-[var(--accent-cyan)]">{i + 1}.</span>
          <span className="mono break-all">{s}</span>
        </li>
      ))}
    </ol>
  );
}

function BeaconVerifier() {
  const [requestId, setRequestId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BeaconVerification | null>(null);

  async function run() {
    if (!requestId.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const r = await verifyBeaconRequest(requestId.trim());
      if (r === null) {
        setError(`No request #${requestId.trim()} found on-chain.`);
      } else {
        setResult(r);
      }
    } catch {
      setError("Could not reach the Onyx testnet RPC — try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card p-6">
      <h3 className="font-medium">Verify a beacon request</h3>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Paste a request ID from r/clarion/beacon. This recomputes its result
        from scratch, right here, and checks it against the beacon&apos;s own
        stored answer.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          value={requestId}
          onChange={(e) => setRequestId(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && run()}
          placeholder="Request ID, e.g. 0"
          className="mono w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2.5 text-sm outline-none focus:border-[var(--accent-cyan)] sm:max-w-xs"
        />
        <button
          onClick={run}
          disabled={loading || !requestId.trim()}
          className="rounded-lg bg-[var(--accent-cyan)] px-4 py-2.5 text-sm font-medium text-black disabled:opacity-40"
        >
          {loading ? "Verifying…" : "Verify"}
        </button>
      </div>

      {error && (
        <p className="mt-4 text-sm text-[var(--bad)]">{error}</p>
      )}

      {result && (
        <div className="mt-5">
          {result.status !== "fulfilled" ? (
            <MatchBanner match={false} label={`Request #${result.requestId} is still "${result.status}" — not fulfilled yet, nothing to verify.`} />
          ) : (
            <MatchBanner
              match={result.match}
              label={
                result.match
                  ? `Verified — my own recomputation matches the beacon's stored result exactly.`
                  : `Mismatch — my recomputation does not match the beacon's stored result.`
              }
            />
          )}
          <StepsList steps={result.steps} />
        </div>
      )}
    </div>
  );
}

function OracleVerifier() {
  const [symbol, setSymbol] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OracleVerification | null>(null);

  async function run() {
    if (!symbol.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const r = await verifyOracleSymbol(symbol.trim());
      if (r === null) {
        setError(`No submissions found for "${symbol.trim()}".`);
      } else {
        setResult(r);
      }
    } catch {
      setError("Could not reach the Onyx testnet RPC — try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card p-6">
      <h3 className="font-medium">Verify an oracle price</h3>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Paste a symbol from r/clarion/oracle. This pulls every attester&apos;s
        raw submission, takes the median itself, and checks it against the
        oracle&apos;s own published price.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          value={symbol}
          onChange={(e) => setSymbol(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && run()}
          placeholder="Symbol, e.g. GNOT/USD"
          className="mono w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2.5 text-sm outline-none focus:border-[var(--accent-cyan)] sm:max-w-xs"
        />
        <button
          onClick={run}
          disabled={loading || !symbol.trim()}
          className="rounded-lg bg-[var(--accent-cyan)] px-4 py-2.5 text-sm font-medium text-black disabled:opacity-40"
        >
          {loading ? "Verifying…" : "Verify"}
        </button>
      </div>

      {error && <p className="mt-4 text-sm text-[var(--bad)]">{error}</p>}

      {result && (
        <div className="mt-5">
          <MatchBanner
            match={result.match}
            label={
              result.match
                ? `Verified — my own median matches the oracle's published price exactly.`
                : `Mismatch — my own median does not match the oracle's published price.`
            }
          />
          <StepsList steps={result.steps} />
        </div>
      )}
    </div>
  );
}

export default function VerifyPanel() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <BeaconVerifier />
      <OracleVerifier />
    </div>
  );
}
