import { Suspense } from "react";
import { connection } from "next/server";
import { queryRender, safeQuery } from "@/lib/gno";
import { REALMS, gnowebUrl } from "@/lib/config";
import { parseOracleFeeds } from "@/lib/parse";
import { SectionHeading, UnavailableState, TestnetBanner } from "@/components/ui";
import OracleTable from "@/components/OracleTable";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Price Oracle — Clearcast" };

async function OracleContent() {
  await connection();
  const markdown = await safeQuery(() => queryRender(REALMS.oracle));
  const feeds = markdown !== null ? parseOracleFeeds(markdown) : null;

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div className="text-sm text-[var(--muted)]">
          {feeds ? `${feeds.length} live feed${feeds.length === 1 ? "" : "s"}` : ""}
        </div>
        <a
          href={gnowebUrl(REALMS.oracle)}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-[var(--accent-cyan)]"
        >
          Open the realm on gnoweb →
        </a>
      </div>

      {markdown === null ? (
        <UnavailableState realm={REALMS.oracle} />
      ) : feeds && feeds.length > 0 ? (
        <Reveal>
          <OracleTable feeds={feeds} />
        </Reveal>
      ) : (
        <div className="card p-10 text-center text-sm text-[var(--muted)]">
          No feeds yet — once a registered attester calls{" "}
          <code className="mono">Submit()</code>, it appears here immediately.
        </div>
      )}
    </>
  );
}

export default function OraclePage() {
  return (
    <div>
      <TestnetBanner />
      <div className="max-w-6xl px-8 py-10">
        <SectionHeading
          eyebrow="r/clearcast/oracle"
          title="Price Oracle"
          body="Multiple attesters submit a price for a symbol. A submission outside a 5% deviation band of the current aggregate is rejected before it ever reaches the median — one bad or stale attester can only nudge the result, never swing it."
        />

        <Suspense fallback={<div className="card h-40 animate-pulse" />}>
          <OracleContent />
        </Suspense>

        <Reveal delay={0.1}>
          <div className="mt-10 card p-6">
            <h2 className="font-medium">How a reading gets here</h2>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-[var(--muted)]">
              <li>The admin registers a wallet as an attester for this realm.</li>
              <li>That attester calls <code className="mono">Submit(symbol, price, timestamp)</code>.</li>
              <li>The submission is checked against the current aggregate — outside the deviation band, it is rejected outright.</li>
              <li>Accepted submissions are combined with a plain median, recomputed on every call.</li>
              <li><code className="mono">GetPrice(symbol)</code> is a free read — any realm can call it without paying for a write it didn&apos;t ask for.</li>
            </ol>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
