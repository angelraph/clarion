"use client";

import { useMemo, useState } from "react";
import {
  checkFairdrop,
  checkTavern21,
  fetchFairdropProof,
  fetchTavern21Round,
  weightedMedian,
  type FDProof,
  type ProofResult,
  type T21Round,
} from "@/lib/universal";
import { ProofView } from "@/components/UniversalVerifier";

const REPO = "https://github.com/angelraph/clarion/blob/master";

// Beacon v6 rules, mirrored from r/clarion/beacon_v6/params.gno.
const MIN_BOND = 1; // GNOT
// Oracle v4 rules, mirrored from r/clarion/oracle_v4/params.gno.
const SLASH_BAND = 0.1;
// A proven lie costs half the liar's stake (SlashBps 5000). The reporter
// keeps 10% of that; the other 90% is burned.
const SLASH_FRACTION = 0.5;
const REPORTER_SHARE = 0.1;

function Proven({ test, file }: { test: string; file: string }) {
  return (
    <a href={`${REPO}/${file}`} target="_blank" rel="noreferrer" className="mono text-xs text-[var(--accent-cyan)] hover:underline">
      proven by {test} ↗
    </a>
  );
}

function Outcome({ good, children }: { good: boolean; children: React.ReactNode }) {
  return (
    <div
      className={`mt-4 rounded-lg border px-4 py-3 text-sm ${
        good ? "border-[var(--good)]/30 bg-[var(--good)]/10" : "border-[var(--bad)]/30 bg-[var(--bad)]/10"
      }`}
    >
      {children}
    </div>
  );
}

// ---------- 1. randomness ----------

type BeaconAttack = "withhold" | "late" | "forge" | "starve";

function BeaconAttackPanel() {
  const [stake, setStake] = useState(50);
  const [attack, setAttack] = useState<BeaconAttack>("withhold");
  const bond = Math.max(MIN_BOND, stake + 0.000001);

  const attacks: { id: BeaconAttack; label: string }[] = [
    { id: "withhold", label: "Stay silent if I don't like the result" },
    { id: "late", label: "Wait for the reveals, then join" },
    { id: "forge", label: "Publish a different result" },
    { id: "starve", label: "Get everyone to stay silent" },
  ];

  return (
    <div className="card p-6">
      <h2 className="font-medium">1. Bias a random number</h2>
      <p className="mt-1 text-sm text-[var(--muted)]">
        A game is about to pay out based on a Clarion beacon result. You&apos;re one of the joiners. Pick your move.
      </p>

      <label className="mt-5 block text-sm">
        Value riding on this result: <span className="mono">{stake} GNOT</span>
        <input type="range" min={1} max={1000} value={stake} onChange={(e) => setStake(Number(e.target.value))} className="mt-2 w-full" />
      </label>
      <p className="mt-1 text-xs text-[var(--muted)]">
        The beacon makes every joiner put down <span className="mono">{(stake + 0.000001).toFixed(6)} GNOT</span>, a hair more
        than that.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {attacks.map((a) => (
          <button
            key={a.id}
            onClick={() => setAttack(a.id)}
            className={`rounded-full border px-3 py-1 text-xs ${
              attack === a.id ? "border-[var(--bad)] text-[var(--bad)]" : "border-[var(--border)] text-[var(--muted)]"
            }`}
          >
            {a.label}
          </button>
        ))}
      </div>

      {attack === "withhold" && (
        <Outcome good>
          <b>You lose money.</b> Staying silent burns your whole bond ({bond.toFixed(6)} GNOT). Nobody gets it, so you
          can&apos;t win it back through a second wallet that did reveal. The most going last and staying silent can do is
          let you pick between two results, so even if your pick wins you everything at stake ({stake} GNOT), you&apos;re
          down at least <span className="mono">0.000001 GNOT</span>, every single time. Cheating is a guaranteed loss.
          <div className="mt-2 flex flex-wrap gap-3">
            <Proven test="TestWithholderBondIsBurned" file="r/clarion/beacon_v6/beacon_test.gno" />
            <Proven test="TestSybilWithholderStillLosesFullBond" file="r/clarion/beacon_v6/beacon_test.gno" />
          </div>
        </Outcome>
      )}
      {attack === "late" && (
        <Outcome good>
          <b>Rejected.</b> The realm panics with <span className="mono">commit phase is over</span>. Joining closes before
          anyone reveals, so nobody can see the others&apos; secrets and then pick their own. This was a real gap in our v4,
          closed since v5.
          <div className="mt-2">
            <Proven test="TestLateJoinAfterRevealsOpenIsRejected" file="r/clarion/beacon_v6/beacon_test.gno" />
          </div>
        </Outcome>
      )}
      {attack === "forge" && (
        <Outcome good>
          <b>Caught instantly, by anyone.</b> The result is a hash of the revealed secrets, all public. The realm&apos;s own
          page recomputes it in the VM on every view, <span className="mono">VerifyReceipt</span> fails for other realms, the
          Proof Room shows a mismatch, and the MCP server tells AI agents not to act.
          <div className="mt-2">
            <Proven test="TestHonestRoundPublishesVerifiableResult" file="r/clarion/beacon_v6/beacon_test.gno" />
          </div>
        </Outcome>
      )}
      {attack === "starve" && (
        <Outcome good>
          <b>No result, no payout to fix.</b> Below the minimum number of reveals the request fails openly. It never publishes
          a weak number. Everyone who stayed silent has their bond burned, and the requester gets the reward back.
          <div className="mt-2 flex flex-wrap gap-3">
            <Proven test="TestTooFewRevealersFailsOpenly" file="r/clarion/beacon_v6/beacon_test.gno" />
            <Proven test="TestNobodyRevealsBurnsBondAndRefundsReward" file="r/clarion/beacon_v6/beacon_test.gno" />
          </div>
        </Outcome>
      )}
    </div>
  );
}

// ---------- 2. price ----------

type Att = { name: string; stake: number; price: number; attacker: boolean };

function OracleAttackPanel() {
  const honest: Att[] = [
    { name: "honest-1", stake: 10, price: 2.0, attacker: false },
    { name: "honest-2", stake: 10, price: 2.01, attacker: false },
    { name: "honest-3", stake: 10, price: 1.99, attacker: false },
  ];
  const [budget, setBudget] = useState(10);
  const [wallets, setWallets] = useState(1);
  const [fake, setFake] = useState(3.0);

  const { price, moved, honestMedian, slashed, rows } = useMemo(() => {
    const per = budget / wallets;
    const atts: Att[] = Array.from({ length: wallets }, (_, i) => ({ name: `you-${i + 1}`, stake: per, price: fake, attacker: true }));
    const all = [...honest, ...atts];
    const toPt = (a: Att) => ({ addr: a.name, price: BigInt(Math.round(a.price * 1e8)), weight: BigInt(Math.round(a.stake * 1e6)), height: 0 });
    const med = weightedMedian(all.map(toPt));
    const hm = weightedMedian(honest.map(toPt));
    const p = med === null ? 0 : Number(med) / 1e8;
    const h = hm === null ? 0 : Number(hm) / 1e8;
    const outOfBand = Math.abs(fake - h) > SLASH_BAND * h;
    return { price: p, honestMedian: h, moved: Math.abs(p - h) > 1e-9, slashed: outOfBand && !(Math.abs(p - h) > 1e-9) ? budget * SLASH_FRACTION : 0, rows: all };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [budget, wallets, fake]);

  const honestStake = honest.reduce((s, a) => s + a.stake, 0);

  return (
    <div className="card p-6">
      <h2 className="font-medium">2. Move a price</h2>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Three honest attesters report GNOT/USD around 2.00 with 10 GNOT staked each. You want the oracle to say something else.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <label className="text-sm">
          Your fake price: <span className="mono">{fake.toFixed(2)}</span>
          <input type="range" min={0.5} max={10} step={0.05} value={fake} onChange={(e) => setFake(Number(e.target.value))} className="mt-2 w-full" />
        </label>
        <label className="text-sm">
          GNOT you stake: <span className="mono">{budget}</span>
          <input type="range" min={1} max={100} value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="mt-2 w-full" />
        </label>
        <label className="text-sm">
          Split across wallets: <span className="mono">{wallets}</span>
          <input type="range" min={1} max={20} value={wallets} onChange={(e) => setWallets(Number(e.target.value))} className="mt-2 w-full" />
        </label>
      </div>

      <table className="mt-4 w-full text-xs">
        <tbody>
          {rows.slice(0, 8).map((r) => (
            <tr key={r.name} className={r.attacker ? "text-[var(--bad)]" : "text-[var(--muted)]"}>
              <td className="mono py-0.5">{r.name}</td>
              <td className="mono">{r.price.toFixed(2)}</td>
              <td className="mono text-right">{r.stake.toFixed(2)} GNOT</td>
            </tr>
          ))}
          {rows.length > 8 && (
            <tr>
              <td className="py-0.5 text-[var(--muted)]" colSpan={3}>
                …and {rows.length - 8} more of your wallets
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="mt-3 text-sm">
        Published price (stake-weighted median): <span className="mono font-medium">{price.toFixed(2)}</span>
      </div>

      {moved ? (
        <Outcome good={false}>
          <b>You moved it</b>, but only by putting up {budget} GNOT, at least as much stake as all the honest attesters
          combined ({honestStake} GNOT). That threshold is published live for every feed as &quot;stake needed to move
          it&quot;, so anyone relying on the price can see exactly how expensive this is. Notice that splitting into wallets
          changed nothing: influence follows stake, not wallet count.
        </Outcome>
      ) : (
        <Outcome good>
          <b>The price didn&apos;t move.</b> Your {wallets === 1 ? "wallet" : `${wallets} wallets`} with {budget} GNOT can&apos;t
          outweigh {honestStake} GNOT of honest stake{wallets > 1 ? ", and splitting into more wallets adds zero weight" : ""}.
          {slashed > 0 ? (
            <>
              {" "}
              Your sample sits more than 10% from its peers ({honestMedian.toFixed(2)}), so once the judging window closes anyone
              can slash it. You lose <span className="mono">{slashed.toFixed(2)} GNOT</span>, half your stake. Whoever reports it keeps{" "}
              <span className="mono">{(slashed * REPORTER_SHARE).toFixed(2)}</span> and the rest is burned, so reporting
              yourself doesn&apos;t get it back.
            </>
          ) : (
            " Your price is close enough to the honest one that it isn't slashable, and it isn't moving anything either."
          )}
          <div className="mt-2 flex flex-wrap gap-3">
            <Proven test="TestWeightedMedianIgnoresHeadCount" file="r/clarion/oracle_v4/oracle_test.gno" />
            <Proven test="TestLiarIsSlashedAndReporterPaid" file="r/clarion/oracle_v4/oracle_test.gno" />
            <Proven test="TestSelfSlashStillCostsTheLiar" file="r/clarion/oracle_v4/oracle_test.gno" />
          </div>
        </Outcome>
      )}
    </div>
  );
}

// ---------- 3. tamper a real proof ----------

type Tamper = "fd-swap" | "fd-secret" | "fd-seed" | "t21-spin" | "t21-seed";

function TamperPanel() {
  const [tamper, setTamper] = useState<Tamper>("fd-swap");
  const [loading, setLoading] = useState(false);
  const [original, setOriginal] = useState<ProofResult | null>(null);
  const [forged, setForged] = useState<ProofResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const options: { id: Tamper; label: string }[] = [
    { id: "fd-swap", label: "FairDrop #1: swap the 1st and 2nd winners" },
    { id: "fd-secret", label: "FairDrop #1: change one revealed secret" },
    { id: "fd-seed", label: "FairDrop #1: replace the seed" },
    { id: "t21-spin", label: "Tavern21 #5: change where the ball landed" },
    { id: "t21-seed", label: "Tavern21 #5: swap in a different house seed" },
  ];

  async function run() {
    setLoading(true);
    setError(null);
    setOriginal(null);
    setForged(null);
    try {
      if (tamper.startsWith("fd")) {
        const p = await fetchFairdropProof("1");
        if (!p) throw new Error("Couldn't read FairDrop event 1 from the chain.");
        setOriginal(await checkFairdrop("1", p));
        const f: FDProof = JSON.parse(JSON.stringify(p));
        if (tamper === "fd-swap") {
          const a = f.entrants.find((e) => e.rank === 1);
          const b = f.entrants.find((e) => e.rank === 2);
          if (a && b) [a.rank, b.rank] = [2, 1];
        } else if (tamper === "fd-secret") {
          const e = f.entrants.find((x) => x.secret);
          if (e) e.secret = (e.secret[0] === "a" ? "b" : "a") + e.secret.slice(1);
        } else {
          f.seed = (f.seed[0] === "0" ? "1" : "0") + f.seed.slice(1);
        }
        setForged(await checkFairdrop("1", f));
      } else {
        const r = await fetchTavern21Round("5");
        if (!r) throw new Error("Couldn't read Tavern21 round 5 from the chain.");
        setOriginal(await checkTavern21("5", r));
        const f: T21Round = JSON.parse(JSON.stringify(r));
        if (tamper === "t21-spin" && f.bets?.[0]) {
          f.bets[0].result = (f.bets[0].result + 7) % 38;
        } else if (f.seed) {
          f.seed = (f.seed[0] === "0" ? "1" : "0") + f.seed.slice(1);
        }
        setForged(await checkTavern21("5", f));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card p-6">
      <h2 className="font-medium">3. Tamper with a real result</h2>
      <p className="mt-1 text-sm text-[var(--muted)]">
        This one is fully live. Your browser loads a real, already-settled raffle or roulette round from Onyx, makes the change
        you pick, and runs the same check the Proof Room uses on both versions.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.id}
            onClick={() => setTamper(o.id)}
            className={`rounded-full border px-3 py-1 text-xs ${
              tamper === o.id ? "border-[var(--bad)] text-[var(--bad)]" : "border-[var(--border)] text-[var(--muted)]"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <button
        onClick={run}
        disabled={loading}
        className="mt-4 rounded-lg bg-[var(--accent-cyan)] px-4 py-2.5 text-sm font-medium text-black disabled:opacity-40"
      >
        {loading ? "Loading from chain…" : "Tamper and check"}
      </button>
      {error && <p className="mt-4 text-sm text-[var(--bad)]">{error}</p>}
      {original && forged && (
        <div className="mt-2 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mt-4 text-sm font-medium">As stored on-chain</h3>
            <ProofView result={original} />
          </div>
          <div>
            <h3 className="mt-4 text-sm font-medium">Your tampered copy</h3>
            <ProofView result={forged} />
          </div>
        </div>
      )}
    </div>
  );
}

export default function AttackLab() {
  return (
    <div className="grid gap-6">
      <BeaconAttackPanel />
      <OracleAttackPanel />
      <TamperPanel />
    </div>
  );
}
