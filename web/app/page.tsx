import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import HeroCanvas from "@/components/landing/HeroCanvas";
import HeroContent from "@/components/HeroContent";
import ProofTicker from "@/components/landing/ProofTicker";
import Marquee from "@/components/landing/Marquee";
import HowItWorks from "@/components/landing/HowItWorks";
import Bento from "@/components/landing/Bento";
import TamperToy from "@/components/landing/TamperToy";
import StatCounter from "@/components/StatCounter";
import Reveal from "@/components/Reveal";
import { fetchSummaryStats } from "@/lib/stats";
import { REALMS, LIVE_NET } from "@/lib/config";

async function LiveStats() {
  // A live chain read at request time; it must not hold back the static shell.
  await connection();
  const stats = await fetchSummaryStats();
  return (
    <>
      <StatCounter value={stats.beaconRequests} label="randomness requests settled" />
      <StatCounter value={stats.oracleFeeds} label="live price feeds" />
      <StatCounter value={stats.registeredConsumers} label="realms building on Clarion" />
    </>
  );
}

function StatsFallback() {
  return (
    <>
      <StatCounter value={null} label="randomness requests settled" />
      <StatCounter value={null} label="live price feeds" />
      <StatCounter value={null} label="realms building on Clarion" />
    </>
  );
}

/** Two-tone heading: the claim in white, the explanation in grey. */
function Title({ eyebrow, lead, rest }: { eyebrow: string; lead: string; rest: string }) {
  return (
    <Reveal>
      <div className="mb-12 max-w-4xl">
        <div className="eyebrow mb-4">{eyebrow}</div>
        <h2 className="text-[28px] font-medium leading-[1.15] tight md:text-[38px]">
          {lead} <span className="text-[var(--dim)]">{rest}</span>
        </h2>
      </div>
    </Reveal>
  );
}

const SETTLE_SNIPPET = `import settle "${REALMS.settleV2}"

// Did GNOT close above $1.20 at block 1,710,000?
yes, price, _ := settle.Resolve(cross(cur),
    "GNOT/USD", 120_000_000, 1710000)`;

const BEACON_SNIPPET = `import beacon "${REALMS.beaconV6}"

// 3 GNOT rides on this roll; ask for 2+ revealers.
id, _, _ := beacon.Request(cross(cur), 3_000_000, 2)
// ...later, once it's fulfilled:
seed, ok := beacon.GetRandomness(id)`;

export default function Home() {
  return (
    <div className="overflow-x-clip">
      {/* Hero */}
      <section className="relative px-5 pb-10 pt-24 md:pt-32">
        <HeroCanvas />
        <HeroContent />
        <Reveal delay={0.5} className="relative z-10 mx-auto mt-20 max-w-2xl">
          <ProofTicker />
        </Reveal>
      </section>

      <Marquee />

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-5 py-28">
        <Title
          eyebrow="How it works"
          lead="Four steps, all on chain."
          rest="Nothing happens on a server you'd have to believe. Every input is stored, so every output can be redone."
        />
        <HowItWorks />
      </section>

      {/* Bento */}
      <section className="mx-auto max-w-6xl px-5 pb-28">
        <Title
          eyebrow="What you get"
          lead="Most oracles ask for trust."
          rest="Clarion hands you the receipts, then puts money behind them."
        />
        <Bento />
      </section>

      {/* Tamper toy */}
      <section className="mx-auto max-w-6xl px-5 pb-28">
        <Title
          eyebrow="Try it"
          lead="Why a stored result can't be swapped."
          rest="Edit the inputs below and watch the result fall apart."
        />
        <Reveal>
          <TamperToy />
        </Reveal>
      </section>

      {/* Live stats */}
      <section className="border-y border-[var(--border)]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-[var(--border)] px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <Suspense fallback={<StatsFallback />}>
            <LiveStats />
          </Suspense>
        </div>
      </section>

      {/* Honest limits */}
      <section className="mx-auto max-w-6xl px-5 py-28">
        <Title
          eyebrow="The fine print, up front"
          lead="Built with the limits stated."
          rest="If a judge or an attacker can find it, it should already be on this page."
        />
        <div className="grid gap-4 md:grid-cols-2">
          <Reveal>
            <div className="card h-full p-7">
              <div className="eyebrow mb-4 !text-[var(--good)]">Solved</div>
              <ul className="space-y-3 text-[15px] leading-relaxed text-[var(--dim)]">
                <li>Withholding a reveal always costs more than the value at stake, and the beacon enforces it.</li>
                <li>Attesters stake to take part; a provably bad price can be slashed by anyone, who keeps the stake.</li>
                <li>Prices expire by block height, and nothing publishes below a quorum.</li>
                <li>Rule changes sit in a public timelock before they apply. No instant admin switch.</li>
              </ul>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="card h-full p-7">
              <div className="eyebrow mb-4 !text-[var(--warn)]">Still open</div>
              <ul className="space-y-3 text-[15px] leading-relaxed text-[var(--dim)]">
                <li>Gno has no chain-level entropy. Unpredictability comes from the bonded pool, so a request needs at least two revealers.</li>
                <li>Stake makes collusion expensive, not impossible. The security margin on each feed says exactly how expensive.</li>
                <li>
                  {LIVE_NET === "mainnet"
                    ? "The current realms are on mainnet, but the oracle has no mainnet attesters yet, so price checks still fall back to the testnet feed."
                    : "This runs on the Onyx testnet. Test GNOT has no value and the chain can reset."}
                </li>
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Builders */}
      <section className="mx-auto max-w-6xl px-5 pb-28">
        <Title eyebrow="For builders" lead="One import, one call." rest="No SDK, no relayer, no API key. It's just another Gno package." />
        <div className="grid gap-4 md:grid-cols-2">
          {[
            { label: "Settle a prediction market", code: SETTLE_SNIPPET },
            { label: "Roll fair randomness", code: BEACON_SNIPPET },
          ].map((s, i) => (
            <Reveal key={s.label} delay={i * 0.08}>
              <div className="card h-full overflow-hidden">
                <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
                  <span className="eyebrow">{s.label}</span>
                  <span className="mono text-[11px] text-[var(--dim)]">.gno</span>
                </div>
                <pre className="scrollbar-thin mono overflow-x-auto p-5 text-[12.5px] leading-relaxed text-[var(--foreground)]/90">{s.code}</pre>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal>
          <div className="mt-6">
            <Link href="/developers" className="btn-ghost">
              Read the developer guide →
            </Link>
          </div>
        </Reveal>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden border-t border-[var(--border)] px-5 py-32 text-center">
        <div className="pointer-events-none absolute left-1/2 top-full h-[520px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(138,99,255,0.28),transparent)]" />
        <Reveal>
          <h2 className="font-display mx-auto max-w-3xl text-[48px] md:text-[80px]">
            Stop trusting. <span className="italic text-white/45">Start checking.</span>
          </h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link href="/verify" className="btn-primary">
              Verify a result →
            </Link>
            <Link href="/overview" className="btn-ghost">
              Open the dashboard
            </Link>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
