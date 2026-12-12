import { Suspense } from "react";
import { connection } from "next/server";
import { fetchOverview } from "@/lib/overview";
import { REALMS, gnowebUrl, LIVE_NET } from "@/lib/config";
import {
  SectionHeading,
  StatCard,
  StatusPill,
  Table,
  Tr,
  Td,
  MonoHash,
  UnavailableState,
  TestnetBanner,
} from "@/components/ui";

export const metadata = { title: "Overview — Clarion" };

async function OverviewContent() {
  await connection();
  const data = await fetchOverview();

  const fulfilled =
    data.beaconRequests?.filter((r) => r.status === "fulfilled").length ?? null;
  const pending =
    data.beaconRequests?.filter((r) => r.status !== "fulfilled").length ?? null;

  return (
    <>
      {!data.reachable && (
        <div className="mb-8">
          <UnavailableState realm="any Clarion realm" />
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Randomness requests"
          value={data.beaconRequests?.length ?? "—"}
          sub={
            fulfilled !== null
              ? `${fulfilled} fulfilled · ${pending} pending`
              : undefined
          }
        />
        <StatCard label="Live price feeds" value={data.oracleFeeds?.length ?? "—"} />
        <StatCard
          label="Registered consumers"
          value={data.registryStats?.length ?? "—"}
        />
        <StatCard
          label="Deploy wallet balance"
          value={
            data.deployerBalance && /^\d+ugnot$/.test(data.deployerBalance)
              ? `${(Number(data.deployerBalance.replace("ugnot", "")) / 1e6).toLocaleString("en-US", { maximumFractionDigits: 2 })} GNOT`
              : data.deployerBalance || "—"
          }
          sub={LIVE_NET === "mainnet" ? "deploy key, on mainnet" : "dev-only testnet key"}
        />
      </div>

      <div className="mt-14 grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-medium">Recent randomness requests</h2>
            <a
              href={gnowebUrl(REALMS.beacon)}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-[var(--accent-cyan)]"
            >
              Open on gnoweb →
            </a>
          </div>
          {data.beaconRequests && data.beaconRequests.length > 0 ? (
            <Table columns={["#", "Status", "Consumer"]}>
              {data.beaconRequests.slice(0, 8).map((r) => (
                <Tr key={r.id}>
                  <Td>
                    <span className="mono">#{r.id}</span>
                  </Td>
                  <Td>
                    <StatusPill status={r.status} />
                  </Td>
                  <Td>
                    <MonoHash value={r.consumer} chars={14} />
                  </Td>
                </Tr>
              ))}
            </Table>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              {data.beaconRequests === null
                ? "Unavailable — the beacon realm isn't reachable right now."
                : "No requests yet. Once a consumer realm calls Request(), it shows up here."}
            </p>
          )}
        </div>

        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-medium">Price feeds</h2>
            <a
              href={gnowebUrl(REALMS.oracle)}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-[var(--accent-cyan)]"
            >
              Open on gnoweb →
            </a>
          </div>
          {data.oracleFeeds && data.oracleFeeds.length > 0 ? (
            <Table columns={["Symbol", "Price", "Submitters"]}>
              {data.oracleFeeds.map((f) => (
                <Tr key={f.symbol}>
                  <Td>{f.symbol}</Td>
                  <Td className="mono">{(f.price / 1e8).toFixed(4)}</Td>
                  <Td>{f.submitters}</Td>
                </Tr>
              ))}
            </Table>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              {data.oracleFeeds === null
                ? "Unavailable — the oracle realm isn't reachable right now."
                : "No feeds yet. Once an attester submits a price, it shows up here."}
            </p>
          )}
        </div>
      </div>
    </>
  );
}

function OverviewFallback() {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {["Randomness requests", "Live price feeds", "Registered consumers", "Deploy wallet balance"].map(
        (label) => (
          <StatCard key={label} label={label} value="—" />
        )
      )}
    </div>
  );
}

export default function OverviewPage() {
  return (
    <div>
      <TestnetBanner />
      <div className="max-w-6xl px-8 py-10">
        <SectionHeading
          eyebrow="Network status"
          title="Overview"
          body="A live snapshot pulled directly from every Clarion realm on-chain — refresh the page and it refreshes the data."
        />
        <Suspense fallback={<OverviewFallback />}>
          <OverviewContent />
        </Suspense>
      </div>
    </div>
  );
}
