import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import HeroVisual from "@/components/HeroVisual";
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
      {/* Hero */}
      <section className="relative flex min-h-[86vh] flex-col items-center justify-center overflow-hidden px-5 text-center">
        <HeroVisual />
        <div className="relative z-10 mx-auto max-w-3xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)]/80 px-3.5 py-1.5 text-xs text-[var(--muted)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--good)]" />
            Live on Gno.land · Onyx testnet
          </div>
          <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">
            Randomness and price data,
            <br />
            <span className="brand-gradient-text">verified, not trusted.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-balance text-[var(--muted)] md:text-lg">
            Clearcast is an on-chain randomness beacon and multi-attester price
            oracle for Gno.land. Every realm calls it directly — no off-chain
            agent, no API key, no separate frontend to trust.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/beacon"
              className="brand-gradient rounded-lg px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-[var(--accent-violet)]/20 transition-transform hover:scale-[1.03]"
            >
              Explore the Beacon
            </Link>
            <Link
              href="/oracle"
              className="rounded-lg border border-[var(--border)] px-5 py-2.5 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--surface-raised)]"
            >
              View Price Feeds
            </Link>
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
              body: "Multiple attesters submit a price; one bad or stale submission can only nudge the median, never swing it.",
              accent: "var(--accent-blue)",
            },
            {
              href: "/beacon",
              title: "Randomness Beacon",
              body: "Request now, fulfill later — every input that produced the result is public, so you can recompute it yourself.",
              accent: "var(--accent-violet)",
            },
            {
              href: "/registry",
              title: "Adoption Registry",
              body: "A live leaderboard of every realm actually calling Clearcast — not a claim in a README, a page that updates itself.",
              accent: "var(--accent-cyan)",
            },
          ].map((card, i) => (
            <Reveal key={card.href} delay={i * 0.08}>
              <Link href={card.href} className="card group block h-full p-6">
                <div
                  className="mb-4 h-1 w-10 rounded-full"
                  style={{ background: card.accent }}
                />
                <h3 className="text-lg font-medium">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                  {card.body}
                </p>
                <div className="mt-4 text-sm text-[var(--accent-cyan)] opacity-0 transition-opacity group-hover:opacity-100">
                  View live data →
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
