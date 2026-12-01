import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import HeroVisual from "@/components/HeroVisual";
import HeroContent from "@/components/HeroContent";
import HeroLivePanel from "@/components/HeroLivePanel";
import HeroLivePanelClient from "@/components/HeroLivePanelClient";
import StatCounter from "@/components/StatCounter";
import Reveal from "@/components/Reveal";
import { fetchSummaryStats } from "@/lib/stats";
import { REALMS } from "@/lib/config";

async function LiveStats() {
  // Deferred to request time: this is a live chain read, never cached, and
  // it must not hold back the static shell (hero, pillars, CTA) above it.
  await connection();
  const stats = await fetchSummaryStats();
  return (
    <>
      <StatCounter value={stats.beaconRequests} label="randomness requests settled" />
      <StatCounter value={stats.oracleFeeds} label="live price feeds" />
      <StatCounter
        value={stats.registeredConsumers}
        label="realms building on Clearcast"
      />
    </>
  );
}

function StatsFallback() {
  return (
    <>
      <StatCounter value={null} label="randomness requests settled" />
      <StatCounter value={null} label="live price feeds" />
      <StatCounter value={null} label="realms building on Clearcast" />
    </>
  );
}

export default function Home() {
  return (
    <div>
      {/* Hero — split layout: copy left, live data panel right (Pyth
          Network's own marketing page uses exactly this split, not a
          centered stack) */}
      <section className="relative flex min-h-[86vh] items-center overflow-hidden px-5 py-20">
        <HeroVisual />
        <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <HeroContent />
          <div className="flex justify-center lg:justify-end">
            <Suspense
              fallback={
                <HeroLivePanelClient
                  latestId={null}
                  latestStatus={null}
                  symbol={null}
                  price={null}
                />
              }
            >
              <HeroLivePanel />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Live stats */}
      <section className="border-y border-[var(--border)] bg-[var(--surface)]/40">
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-5 py-10 sm:grid-cols-3">
          <Suspense fallback={<StatsFallback />}>
            <LiveStats />
          </Suspense>
        </div>
      </section>

      {/* Three pillars */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <Reveal>
          <div className="mb-14 max-w-xl">
            <div className="mb-2 text-xs font-medium uppercase tracking-widest text-[var(--accent-cyan)]">
              What it provides
            </div>
            <h2 className="text-3xl font-semibold tracking-tight">
              Three primitives, one realm family
            </h2>
          </div>
        </Reveal>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              href: "/oracle",
              title: "Price Oracle",
              gradient: "linear-gradient(135deg, var(--accent-blue), var(--accent-cyan))",
              points: [
                "Multiple independent attesters per symbol",
                "5% deviation band rejects outliers before they reach the median",
                "Free read — GetPrice() costs a consumer nothing",
              ],
            },
            {
              href: "/beacon",
              title: "Randomness Beacon",
              gradient: "linear-gradient(135deg, var(--accent-violet), var(--accent-magenta))",
              points: [
                "Request now, fulfill once the block window passes",
                "Every input is public — recompute any result yourself",
                "Bonded commit-reveal pool adds real unpredictability",
              ],
            },
            {
              href: "/registry",
              title: "Adoption Registry",
              gradient: "linear-gradient(135deg, var(--accent-cyan), var(--accent-blue))",
              points: [
                "Logs every real call into the beacon or the oracle",
                "Allowlist-gated — an unauthorized call is a silent no-op",
                "A live leaderboard, not a claim in a README",
              ],
            },
          ].map((card, i) => (
            <Reveal key={card.href} delay={i * 0.08}>
              <Link href={card.href} className="card group block h-full overflow-hidden">
                <div
                  className="relative h-28 overflow-hidden"
                  style={{ background: card.gradient }}
                >
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(255,255,255,0.25),transparent_60%)]" />
                  <h3 className="absolute bottom-3 left-5 text-xl font-semibold text-white">
                    {card.title}
                  </h3>
                </div>
                <div className="p-5">
                  <ul className="space-y-2 text-sm text-[var(--muted)]">
                    {card.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--good)]" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 text-sm text-[var(--accent-cyan)] opacity-0 transition-opacity group-hover:opacity-100">
                    View live data →
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Why / honesty section */}
      <section className="border-t border-[var(--border)] bg-[var(--surface)]/30">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <Reveal>
            <div className="mb-14 max-w-xl">
              <div className="mb-2 text-xs font-medium uppercase tracking-widest text-[var(--accent-cyan)]">
                Why it's different
              </div>
              <h2 className="text-3xl font-semibold tracking-tight">
                Built with the limits stated, not hidden
              </h2>
            </div>
          </Reveal>
          <div className="grid gap-5 md:grid-cols-2">
            <Reveal>
              <div className="card p-6">
                <h3 className="font-medium text-[var(--good)]">
                  What's genuinely solved
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-[var(--muted)]">
                  <li>— A composable request/fulfill interface any realm can call today</li>
                  <li>— Outlier-resistant price aggregation across independent attesters</li>
                  <li>— Zero off-chain infrastructure: no agent, no bot, no API key</li>
                  <li>— A designation-forgery hole in the adoption registry, caught and fixed before shipping</li>
                </ul>
              </div>
            </Reveal>
            <Reveal delay={0.08}>
              <div className="card p-6">
                <h3 className="font-medium text-[var(--warn)]">
                  What's still an open problem
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-[var(--muted)]">
                  <li>— Gno exposes no chain-level entropy source; real unpredictability comes from the bonded pool, not from block data alone</li>
                  <li>— With zero pool participants, the baseline is liveness, not cryptographic randomness</li>
                  <li>— Attester and admin roles are single-key in v1 — staking and slashing are the stated v2 step</li>
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Developer CTA */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <Reveal>
          <div className="card grid gap-8 p-8 md:grid-cols-2 md:p-12">
            <div>
              <div className="mb-2 text-xs font-medium uppercase tracking-widest text-[var(--accent-cyan)]">
                For builders
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">
                Call it directly from your own realm
              </h2>
              <p className="mt-3 text-sm text-[var(--muted)]">
                No SDK, no off-chain relayer. Import the realm path and call
                its exported functions like any other Gno package.
              </p>
              <Link
                href="/developers"
                className="mt-6 inline-block rounded-lg border border-[var(--border)] px-4 py-2 text-sm hover:bg-[var(--surface-raised)]"
              >
                Open Developer Hub →
              </Link>
            </div>
            <pre className="scrollbar-thin mono overflow-x-auto rounded-lg bg-[var(--surface-raised)] p-4 text-[12.5px] leading-relaxed text-[var(--foreground)]/90">
{`import "${REALMS.beacon}"

func Roll(cur realm) uint64 {
    id, _ := beacon.Request(cross(cur))
    return id
}`}
            </pre>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
