import { Suspense } from "react";
import { connection } from "next/server";
import { queryRender, safeQuery } from "@/lib/gno";
import { REALMS, gnowebUrl } from "@/lib/config";
import { parseRegistryStats } from "@/lib/parse";
import {
  SectionHeading,
  Table,
  Tr,
  Td,
  MonoHash,
  UnavailableState,
  TestnetBanner,
} from "@/components/ui";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Registry — Clearcast" };

async function RegistryContent() {
  await connection();
  const markdown = await safeQuery(() => queryRender(REALMS.registry));
  const stats = markdown !== null ? parseRegistryStats(markdown) : null;

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div className="text-sm text-[var(--muted)]">
          {stats ? `${stats.length} registered consumer${stats.length === 1 ? "" : "s"}` : ""}
        </div>
        <a
          href={gnowebUrl(REALMS.registry)}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-[var(--accent-cyan)]"
        >
          Open the realm on gnoweb →
        </a>
      </div>

      {markdown === null ? (
        <UnavailableState realm={REALMS.registry} />
      ) : stats && stats.length > 0 ? (
        <Reveal>
          <div className="card p-2">
            <Table columns={["Consumer realm", "Beacon calls", "Oracle calls", "Last seen (block)"]}>
              {stats.map((s) => (
                <Tr key={s.consumer}>
                  <Td>
                    <MonoHash value={s.consumer} chars={18} />
                  </Td>
                  <Td>{s.beaconCalls}</Td>
                  <Td>{s.oracleCalls}</Td>
                  <Td className="mono text-[var(--muted)]">{s.lastSeen}</Td>
                </Tr>
              ))}
            </Table>
          </div>
        </Reveal>
      ) : (
        <div className="card p-10 text-center text-sm text-[var(--muted)]">
          No consumers recorded yet.
        </div>
      )}
    </>
  );
}

export default function RegistryPage() {
  return (
    <div>
      <TestnetBanner />
      <div className="mx-auto max-w-6xl px-5 py-16">
        <SectionHeading
          eyebrow="r/clearcast/registry"
          title="Registry"
          body="Every realm that has actually called the beacon or the oracle, logged live. This is the direct evidence for adoption — not a hope about strangers, a page that updates the moment a new consumer calls in."
        />

        <Suspense fallback={<div className="card h-40 animate-pulse" />}>
          <RegistryContent />
        </Suspense>

        <Reveal delay={0.1}>
          <div className="mt-10 card p-6">
            <h2 className="font-medium">Why this page can be trusted</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              Recording is gated: only an admin-allowlisted realm may write a
              stat here at all, and a rejected call is a silent no-op rather
              than a block on the caller&apos;s own function. Earlier in this
              realm&apos;s own history the gate was a hard panic instead — a real
              availability bug, since it meant the beacon could get stuck
              fulfilling requests over an unrelated bookkeeping step. Fixed
              before anything shipped.
            </p>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
