import { Suspense } from "react";
import { connection } from "next/server";
import { queryRender, safeQuery } from "@/lib/gno";
import { REALMS, gnowebUrl } from "@/lib/config";
import { parseBeaconRequests } from "@/lib/parse";
import {
  SectionHeading,
  StatCard,
  UnavailableState,
  TestnetBanner,
} from "@/components/ui";
import BeaconExplorer from "@/components/BeaconExplorer";
import BeaconLiveCard from "@/components/BeaconLiveCard";
import Reveal from "@/components/Reveal";
import BeaconTable from "@/components/BeaconTable";

export const metadata = { title: "Randomness Beacon — Clarion" };

async function BeaconContent() {
  await connection();
  const markdown = await safeQuery(() => queryRender(REALMS.beacon));
  const requests = markdown !== null ? parseBeaconRequests(markdown) : null;
  const fulfilled = requests?.filter((r) => r.status === "fulfilled").length ?? null;
  const pending = requests?.filter((r) => r.status !== "fulfilled").length ?? null;
  const latest = requests && requests.length > 0 ? requests[requests.length - 1] : null;

  return (
    <>
      <div className="mb-6">
        <BeaconLiveCard
          latestId={latest?.id ?? null}
          latestStatus={latest?.status ?? null}
          totalRequests={requests?.length ?? null}
        />
      </div>

      <div className="mb-10 grid grid-cols-2 gap-4 md:grid-cols-3">
        <StatCard label="Fulfilled" value={fulfilled ?? "—"} tone="good" />
        <StatCard label="Pending" value={pending ?? "—"} tone="warn" />
        <StatCard
          label="Entropy source"
          value="Bonded pool"
          sub="block height alone is liveness, not randomness"
        />
      </div>

      {markdown === null ? (
        <UnavailableState realm={REALMS.beacon} />
      ) : (
        <Reveal>
          <BeaconExplorer requests={requests ?? []} />
        </Reveal>
      )}
    </>
  );
}

export default function BeaconPage() {
  return (
    <div>
      <TestnetBanner />
      <div className="max-w-6xl px-8 py-10">
        <SectionHeading
          eyebrow="r/clarion/beacon/v6"
          title="Randomness Beacon"
          body="Request now, fulfill once the block window has passed. Every input that produced a result — the block range, any revealed pool secrets — is public, so anyone can recompute it and check it against the inputs."
        />

        <Suspense fallback={<div className="card mb-10 h-40 animate-pulse" />}>
          <div className="mb-10">
            <BeaconTable gen="v6" />
          </div>
        </Suspense>

        <Suspense fallback={<div className="card mb-10 h-40 animate-pulse" />}>
          <div className="mb-10">
            <BeaconTable gen="v5" />
          </div>
        </Suspense>

        <div className="eyebrow mb-4">beacon/v4 · history</div>
        <Suspense fallback={<div className="card h-40 animate-pulse" />}>
          <BeaconContent />
        </Suspense>

        <Reveal delay={0.1}>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="card p-6">
              <h2 className="font-medium">How unpredictability actually works here</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                Gno has no block-hash or system-entropy accessor at all — the
                VM is deliberately deterministic. The baseline here folds in
                block height for liveness only. Real unpredictability comes
                entirely from the bonded commit-reveal pool: anyone can join
                a round and reveal a secret, and every honest participant
                only adds entropy, never removes it.
              </p>
            </div>
            <div className="card p-6">
              <h2 className="font-medium">Call it from your own realm</h2>
              <pre className="scrollbar-thin mono mt-3 overflow-x-auto rounded-lg bg-[var(--surface-raised)] p-3 text-[12px] leading-relaxed">
{`import beacon "${REALMS.beaconV6}"

// stakeAtRisk: what rides on the result, in ugnot
id, _, _ := beacon.Request(cross(cur), stakeAtRisk, 3)
// … once enough bonded revealers have revealed:
result, ok := beacon.GetRandomness(id)`}
              </pre>
              <a
                href={gnowebUrl(REALMS.beaconV6)}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-block text-sm text-[var(--accent-cyan)]"
              >
                Open the realm on gnoweb →
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
