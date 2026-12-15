// The universal Proof Room: recompute results from Clarion AND from other
// projects' fairness systems, in the browser, from public chain data.
//
// Each verifier follows the same shape: read the raw inputs a realm
// published, redo its documented math here with Web Crypto, and compare
// with the answer the realm stored. Nothing is marked verified because a
// realm (ours included) says so.
//
// FairDrop and Tavern21 are other teams' projects in the same hackathon.
// Their formulas come from their own open-source code:
//   FairDrop  github.com/dorithesky/gno-fairdrop  (p/fairness seal.gno, draw.gno)
//   Tavern21  github.com/Syntessa/tavern-21      (realm/fairness/fairness.gno)
// Credit for the schemes is theirs. Clarion only checks them.

import { queryEval } from "@/lib/gno";
import { NETWORKS, REALMS, netOf } from "@/lib/config";

export const EXTERNAL = {
  fairdrop: "gno.land/r/g1k6cl2huxpps9fxls8tqyxknvl7fgq9hua3f2yt/fairdrop",
  tavern21: "gno.land/r/g10vml6stzfd36aggmqwaz7w5sy3j998f8kmtdje/tavern/v1",
};

export type VerifyKind = "beacon" | "oracle" | "settle" | "fairdrop" | "tavern21";

export type Verdict = "verified" | "mismatch" | "pending" | "failed";

export type ProofResult = {
  kind: VerifyKind;
  id: string;
  title: string;
  verdict: Verdict;
  headline: string;
  steps: string[];
  facts: { label: string; value: string }[];
  realm: string;
};

// ---------- bytes and hashing ----------

const enc = new TextEncoder();
const utf8 = (s: string) => enc.encode(s);

function toHex(b: Uint8Array): string {
  let s = "";
  for (const x of b) s += x.toString(16).padStart(2, "0");
  return s;
}

function fromHex(h: string): Uint8Array {
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.substr(i * 2, 2), 16);
  return out;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const n = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

async function sha256(b: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", b as BufferSource));
}

const sha256Hex = async (b: Uint8Array) => toHex(await sha256(b));

function u64be(n: bigint): Uint8Array {
  const b = new Uint8Array(8);
  new DataView(b.buffer).setBigUint64(0, n, false);
  return b;
}

function readU64(b: Uint8Array, off: number): bigint {
  return new DataView(b.buffer, b.byteOffset).getBigUint64(off, false);
}

/** p/clarion/beacon Combine: 8-byte big-endian length prefix per source. */
export async function combine(sources: Uint8Array[]): Promise<string> {
  const parts: Uint8Array[] = [];
  for (const s of sources) parts.push(u64be(BigInt(s.length)), s);
  return sha256Hex(concat(parts));
}

// ---------- qeval parsing ----------

type Val = { value: string; type: string };

export function parseTuple(raw: string): Val[] {
  const out: Val[] = [];
  const re = /\(\s*("(?:[^"\\]|\\.)*"|[^\s()]+)\s+([^\s()]+)\s*\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    let v = m[1];
    if (v.startsWith('"')) v = JSON.parse(v);
    out.push({ value: v, type: m[2] });
  }
  return out;
}

/** For (string, bool) returns: the string when ok, else null. */
function stringOk(raw: string): string | null {
  const t = parseTuple(raw);
  if (t.length < 2 || t[t.length - 1].value !== "true") return null;
  return t[0].value;
}

/** For a bare string return. */
function stringOnly(raw: string): string | null {
  const t = parseTuple(raw);
  return t.length ? t[0].value : null;
}

const fixed8 = (v: bigint) => {
  const f = (v % BigInt(100000000)).toString().padStart(8, "0").replace(/0+$/, "");
  return (v / BigInt(100000000)).toString() + (f ? "." + f : "");
};
const gnot = (v: bigint) => {
  const f = (v % BigInt(1000000)).toString().padStart(6, "0").replace(/0+$/, "");
  return (v / BigInt(1000000)).toString() + (f ? "." + f : "") + " GNOT";
};
const short = (a: string) => (a.length > 16 ? a.slice(0, 10) + "…" + a.slice(-4) : a);

// ---------- Clarion beacon (v6 by default, "v5/<id>" for the previous one) ----------

export async function verifyBeacon(rawId: string): Promise<ProofResult | null> {
  const m = rawId.trim().match(/^(?:(v5|v6)[/-])?(\d+)$/i);
  if (!m) throw new Error('Request IDs are whole numbers (add "v5/" for the previous beacon, e.g. v5/1).');
  let gen = (m[1] ?? "v6").toLowerCase();
  const id = m[2];
  let record = stringOk(await queryEval(gen === "v5" ? REALMS.beaconV5 : REALMS.beaconV6, `GetRequest(${id})`));
  // Links shared before v6 existed (e.g. /verify/beacon/1) meant beacon v5.
  // If v6 has no such request yet, fall back to v5 rather than "not found".
  if (record === null && !m[1]) {
    record = stringOk(await queryEval(REALMS.beaconV5, `GetRequest(${id})`));
    if (record !== null) gen = "v5";
  }
  const realm = gen === "v5" ? REALMS.beaconV5 : REALMS.beaconV6;
  const domain = `clarion-${gen}|${id}`;
  if (record === null) return null;
  const f = record.split("|");
  const [reqBlock, commitDl, revealDl, consumer, status, resultHex, stake, bond, minRev, joined, revealed, cost, rechecks] = f;
  const facts = [
    { label: "Requested by", value: consumer },
    { label: "Opened at block", value: reqBlock },
    { label: "Joins closed at block", value: commitDl },
    { label: "Reveals closed at block", value: revealDl },
    { label: "Joined / revealed", value: `${joined} / ${revealed} (needs ${minRev})` },
    { label: "Value at stake", value: gnot(BigInt(stake || "0")) },
    { label: "Required bond", value: gnot(BigInt(bond || "0")) },
    { label: "Cheapest attack cost", value: gnot(BigInt(cost || "0")) },
    { label: "Re-verified on-chain", value: `${rechecks || 0} times` },
  ];
  const base = {
    kind: "beacon" as const,
    id: gen === "v6" ? id : `${gen}/${id}`,
    title: `Clarion beacon ${gen} request #${id}`,
    realm,
    facts,
  };
  if (status !== "fulfilled") {
    return {
      ...base,
      verdict: status === "failed" ? "failed" : "pending",
      headline:
        status === "failed"
          ? "This request failed openly: too few honest reveals, so no result was ever published. That's the design working."
          : `Still in its "${status}" phase. There's nothing to verify yet.`,
      steps: [`Read the on-chain record: status "${status}".`],
    };
  }
  const steps: string[] = [];
  steps.push(`Read the on-chain record. Stored result: 0x${resultHex}.`);
  const rv = stringOk(await queryEval(realm, `GetReveals(${id})`)) ?? "";
  const pairs = rv ? rv.split(",") : [];
  const addrs = pairs.map((p) => p.slice(0, p.indexOf("=")));
  const sorted = addrs.every((a, i) => i === 0 || addrs[i - 1] < a);
  steps.push(
    `Read ${pairs.length} revealed secret(s) with GetReveals(${id}), ${sorted ? "in ascending address order" : "NOT in address order"}: ${addrs.map(short).join(", ")}.`,
  );
  const sources = [utf8(domain), ...pairs.map((p) => fromHex(p.slice(p.indexOf("=") + 1)))];
  const local = await combine(sources);
  steps.push(`Hashed ["${domain}", secrets…] with length prefixes in this browser: 0x${local}.`);
  const match = sorted && local === resultHex && pairs.length === Number(revealed);
  const guarantee = BigInt(cost || "0") > BigInt(stake || "0");
  steps.push(match ? "Same as the stored result, byte for byte." : "Does NOT match the stored result.");
  steps.push(
    guarantee
      ? gen === "v6"
        ? `Biasing this result would have burned at least ${gnot(BigInt(cost))}, more than the ${gnot(BigInt(stake))} riding on it.`
        : `Biasing this result would have cost one joiner at least ${gnot(BigInt(cost))} (v5 rules: a withheld bond went to the other revealers; v6 burns it instead, so the cost holds even against an attacker with several wallets).`
      : `Warning: the cheapest attack (${gnot(BigInt(cost || "0"))}) did not exceed the value at stake.`,
  );
  return {
    ...base,
    verdict: match ? "verified" : "mismatch",
    headline: match
      ? "Verified. Your browser recomputed the exact random number the beacon published."
      : "Mismatch. The stored result does not follow from its own public inputs.",
    steps,
  };
}

// ---------- Clarion oracle v4 ----------

type Pt = { addr: string; price: bigint; weight: bigint; height: number };

export function weightedMedian(pts: Pt[]): bigint | null {
  if (!pts.length) return null;
  const s = [...pts].sort((a, b) =>
    a.price !== b.price ? (a.price < b.price ? -1 : 1) : a.addr < b.addr ? -1 : a.addr > b.addr ? 1 : 0,
  );
  const total = s.reduce((t, p) => t + p.weight, BigInt(0));
  if (total <= BigInt(0)) return null;
  let cum = BigInt(0);
  for (const p of s) {
    cum += p.weight;
    if (cum >= total - cum) return p.price;
  }
  return s[s.length - 1].price;
}

// Oracle v4 is current. Until it has a fresh quorum for a symbol, the
// check falls back to oracle v3, which keeps running feeds of its own.
// "v3/GNOT/USD" or "v4/GNOT/USD" picks a generation explicitly.
export async function verifyOracle(rawSymbol: string): Promise<ProofResult | null> {
  const m = rawSymbol.trim().match(/^(?:(v3|v4)\/)?(.+)$/i);
  const symbol = m?.[2] ?? rawSymbol;
  if (!/^[A-Za-z0-9/_.-]{1,32}$/.test(symbol)) throw new Error("That doesn't look like a feed symbol.");
  const pinned = m?.[1]?.toLowerCase();
  if (pinned) return verifyOracleOn(pinned === "v3" ? "v3" : "v4", symbol);
  const current = await verifyOracleOn("v4", symbol);
  if (current && current.verdict !== "pending") return current;
  const previous = await verifyOracleOn("v3", symbol);
  if (previous && previous.verdict !== "pending") {
    // Say so: the banner says mainnet, and this answer comes from elsewhere.
    const where = NETWORKS[netOf(REALMS.oracleV4)].label;
    return {
      ...previous,
      headline: `Oracle v4 on ${where} has no fresh price right now, so this checks the previous oracle (v3, ${NETWORKS[netOf(REALMS.oracleV3)].label}). ${previous.headline}`,
    };
  }
  return current ?? previous;
}

async function verifyOracleOn(gen: "v3" | "v4", symbol: string): Promise<ProofResult | null> {
  const realm = gen === "v3" ? REALMS.oracleV3 : REALMS.oracleV4;
  const q = JSON.stringify(symbol);
  const [priceRaw, subsRaw, marginRaw] = await Promise.all([
    queryEval(realm, `GetPrice(${q})`),
    queryEval(realm, `GetSubmissions(${q})`),
    queryEval(realm, `SecurityMargin(${q})`),
  ]);
  const subs = stringOk(subsRaw);
  if (subs === null) return null;
  const pt = parseTuple(priceRaw);
  const ok = pt[2]?.value === "true";
  const published = ok ? BigInt(pt[0].value) : null;
  const pts: Pt[] = [];
  for (const part of subs ? subs.split(",") : []) {
    const m = part.match(/^([^=]+)=(\d+)@(\d+)#(\d+)$/);
    if (m) pts.push({ addr: m[1], price: BigInt(m[2]), height: Number(m[3]), weight: BigInt(m[4]) });
  }
  const local = weightedMedian(pts);
  const mt = parseTuple(marginRaw);
  const steps = [
    `Read ${pts.length} fresh sample(s) from oracle ${gen} on ${NETWORKS[netOf(realm)].label} with GetSubmissions:${pts.map((p) => `${short(p.addr)} ${fixed8(p.price)} (stake ${gnot(p.weight)})`).join("; ") || "none"}.`,
    "Sorted them by price (ties by address) and walked the running stake to the halfway point, in this browser.",
    local === null ? "Nothing to compute." : `My stake-weighted median: ${fixed8(local)}.`,
    published === null
      ? "The oracle publishes no price right now (below quorum or stale). It gives no number rather than a weak one."
      : local === published
        ? `The oracle's published price is ${fixed8(published)}, an exact match.`
        : `The oracle's published price is ${fixed8(published)}, which does NOT match.`,
  ];
  const match = published !== null && local === published;
  return {
    kind: "oracle",
    id: gen === "v4" ? symbol : `${gen}/${symbol}`,
    title: `Clarion oracle ${gen}: ${symbol}`,
    realm,
    verdict: published === null ? "pending" : match ? "verified" : "mismatch",
    headline:
      published === null
        ? "No price published: not enough fresh attesters agree right now."
        : match
          ? `Verified. ${symbol} = ${fixed8(published)}, recomputed from every attester's stake-weighted sample.`
          : "Mismatch. The published price doesn't follow from the samples.",
    steps,
    facts: [
      { label: "Attesters counted", value: String(pts.length) },
      { label: "Stake needed to move it", value: gnot(BigInt(mt[0]?.value ?? "0")) },
      { label: "Loss per proven lie", value: gnot(BigInt(mt[1]?.value ?? "0")) },
    ],
  };
}

// ---------- Clarion Settle ----------

export async function verifySettle(id: string): Promise<ProofResult | null> {
  if (!/^\d+$/.test(id)) throw new Error("Resolution IDs are whole numbers.");
  const rec = stringOk(await queryEval(REALMS.settleV2, `GetRecord(${id})`));
  if (rec === null) return null;
  const [consumer, symbol, threshold, closeH, price, pricedAt, yes, resolvedAt] = rec.split("|");
  const hist = parseTuple(await queryEval(REALMS.oracleV4, `GetPriceAt(${JSON.stringify(symbol)}, ${closeH})`));
  const histOk = hist[2]?.value === "true" && hist[0].value === price && hist[1].value === pricedAt;
  const consistent = (BigInt(price) >= BigInt(threshold)) === (yes === "true");
  const ans = yes === "true" ? "YES" : "NO";
  const match = histOk && consistent;
  return {
    kind: "settle",
    id,
    title: `Clarion Settle resolution #${id}: ${ans}`,
    realm: REALMS.settleV2,
    verdict: match ? "verified" : "mismatch",
    headline: match
      ? `Verified. "${symbol} ≥ ${fixed8(BigInt(threshold))} at block ${closeH}" really was ${ans}.`
      : "Mismatch. This answer doesn't agree with the oracle's own history.",
    steps: [
      `Read the stored answer (${ans}) and the price it used: ${fixed8(BigInt(price))}, published at block ${pricedAt}.`,
      `Asked the oracle itself for its price at block ${closeH} with GetPriceAt: ${histOk ? "same price, same block" : "it disagrees"}.`,
      `Checked ${fixed8(BigInt(price))} ≥ ${fixed8(BigInt(threshold))} → ${consistent ? ans + ", consistent" : "inconsistent"}.`,
    ],
    facts: [
      { label: "Asked by", value: consumer },
      { label: "Resolved at block", value: resolvedAt },
    ],
  };
}

// ---------- FairDrop (another team's raffle engine) ----------

export type FDProof = {
  event: number;
  domain: string;
  chain_id: string;
  slots: number;
  seed: string;
  entrants: { address: string; weight: number; seal: string; secret: string; rank: number }[];
};

const MAX_U64 = (BigInt(1) << BigInt(64)) - BigInt(1);

/** FairDrop fairness.Draw: weighted sampling without replacement, driven by
 * sha256(seed + "|" + counter) in counter mode with rejection sampling. */
async function fairdropDraw(seed: string, roster: { address: string; weight: bigint }[], k: number): Promise<string[]> {
  if (k <= 0 || roster.length === 0) return [];
  k = Math.min(k, roster.length);
  let pool = [...roster];
  let ctr = BigInt(0);
  let buf: Uint8Array | null = null;
  let pos = 0;
  const next = async () => {
    if (!buf || pos + 8 > buf.length) {
      buf = await sha256(utf8(seed + "|" + ctr.toString()));
      ctr++;
      pos = 0;
    }
    const v = readU64(buf, pos);
    pos += 8;
    return v;
  };
  const below = async (n: bigint) => {
    const lim = (MAX_U64 / n) * n;
    for (;;) {
      const v = await next();
      if (v < lim) return v % n;
    }
  };
  const winners: string[] = [];
  while (winners.length < k) {
    const total = pool.reduce((t, p) => t + p.weight, BigInt(0));
    if (total === BigInt(0)) break;
    const pick = await below(total);
    let acc = BigInt(0);
    let at = -1;
    for (let i = 0; i < pool.length; i++) {
      if (pool[i].weight === BigInt(0)) continue;
      acc += pool[i].weight;
      if (pick < acc) {
        at = i;
        break;
      }
    }
    if (at < 0) break;
    winners.push(pool[at].address);
    pool = pool.filter((_, i) => i !== at);
  }
  return winners;
}

export async function verifyFairdrop(id: string): Promise<ProofResult | null> {
  if (!/^\d+$/.test(id)) throw new Error("Event IDs are whole numbers.");
  let raw: string;
  try {
    raw = await queryEval(EXTERNAL.fairdrop, `Proof(${id})`);
  } catch (e) {
    if (String(e).includes("does not exist")) return null;
    throw e;
  }
  const json = stringOnly(raw);
  if (!json) return null;
  return checkFairdrop(id, JSON.parse(json) as FDProof);
}

/** The FairDrop check on an already-fetched proof (the Attack Lab feeds it
 * tampered copies of real proofs). */
export async function checkFairdrop(id: string, p: FDProof): Promise<ProofResult> {
  const base = {
    kind: "fairdrop" as const,
    id,
    title: `FairDrop event #${id}`,
    realm: EXTERNAL.fairdrop,
    facts: [
      { label: "Entrants", value: String(p.entrants.length) },
      { label: "Revealed", value: String(p.entrants.filter((e) => e.secret).length) },
      { label: "Winner slots", value: String(p.slots) },
      { label: "Built by", value: "FairDrop team (github.com/dorithesky/gno-fairdrop)" },
    ],
  };
  if (!p.seed) {
    return { ...base, verdict: "pending", headline: "Not drawn yet, so there's nothing to verify.", steps: ["Read FairDrop's own Proof(): no seed yet."] };
  }
  const steps: string[] = [`Read FairDrop's own Proof(${id}): ${p.entrants.length} entrants, ${p.slots} slot(s), stored seed ${p.seed.slice(0, 16)}….`];
  const revealed = p.entrants.filter((e) => e.secret);
  let sealsOk = true;
  for (const e of revealed) {
    const d = await sha256Hex(utf8(`fairdrop/seal/v1|${p.domain}|${e.address}|${e.weight}|${e.secret}`));
    if (d !== e.seal.toLowerCase()) sealsOk = false;
  }
  steps.push(
    sealsOk
      ? `All ${revealed.length} revealed secrets open their seals (sha256 of domain, entrant, weight and secret).`
      : "At least one revealed secret does NOT open its seal.",
  );
  let fold = `fairdrop/seed/v1|${p.domain}|${p.chain_id}|${p.event}|`;
  for (const e of revealed) fold += e.seal.toLowerCase() + ":" + e.secret + "|";
  const seed = await sha256Hex(utf8(fold));
  const seedOk = seed === p.seed;
  steps.push(seedOk ? "Folded the reveals in address order into the seed: same seed as stored." : `Folded seed ${seed} does NOT match the stored seed.`);
  const winners = await fairdropDraw(seed, revealed.map((e) => ({ address: e.address, weight: BigInt(e.weight) })), p.slots);
  const onchain = p.entrants.filter((e) => e.rank > 0).sort((a, b) => a.rank - b.rank).map((e) => e.address);
  const winOk = winners.length === onchain.length && winners.every((w, i) => w === onchain[i]);
  steps.push(
    winOk
      ? `Re-ran the weighted draw in this browser: ${winners.map((w, i) => `#${i + 1} ${short(w)}`).join(", ") || "no winners"}, the same winners in the same order.`
      : `My draw (${winners.map(short).join(", ")}) does NOT match the recorded winners (${onchain.map(short).join(", ")}).`,
  );
  const match = sealsOk && seedOk && winOk;
  return {
    ...base,
    verdict: match ? "verified" : "mismatch",
    headline: match
      ? "Verified. Clarion independently recomputed this FairDrop draw: seals, seed, and every winner."
      : "Mismatch. This draw doesn't follow from its own public inputs.",
    steps,
  };
}

// ---------- Tavern21 (another team's roulette) ----------

export type T21Round = {
  id: number;
  phase: string;
  commit: string;
  seed: string | null;
  bets?: { player: string; clientSeed: string; wagers: string; result: number; payout: number; status: string }[];
};

export async function verifyTavern21(id: string): Promise<ProofResult | null> {
  if (!/^\d+$/.test(id)) throw new Error("Round IDs are whole numbers.");
  let raw: string;
  try {
    raw = await queryEval(EXTERNAL.tavern21, `RoundJSON(${id})`);
  } catch (e) {
    if (/not found|does not exist|unknown round/i.test(String(e))) return null;
    throw e;
  }
  const json = stringOnly(raw);
  if (!json) return null;
  return checkTavern21(id, JSON.parse(json) as T21Round);
}

/** The Tavern21 check on an already-fetched round. */
export async function checkTavern21(id: string, r: T21Round): Promise<ProofResult> {
  const bets = r.bets ?? [];
  const base = {
    kind: "tavern21" as const,
    id,
    title: `Tavern21 roulette round #${id}`,
    realm: EXTERNAL.tavern21,
    facts: [
      { label: "Phase", value: r.phase },
      { label: "Bets", value: String(bets.length) },
      { label: "Built by", value: "Tavern21 team (github.com/Syntessa/tavern-21)" },
    ],
  };
  if (!r.seed) {
    return { ...base, verdict: "pending", headline: "The house hasn't revealed this round's seed yet.", steps: [`Commitment on record: ${r.commit.slice(0, 16)}….`] };
  }
  const seed = fromHex(r.seed);
  const commitOk = (await sha256Hex(seed)) === r.commit;
  const steps = [
    commitOk
      ? `The house's revealed seed hashes to the commitment it published before betting opened.`
      : "The revealed seed does NOT hash to the published commitment.",
  ];
  let allOk = commitOk;
  for (const b of bets) {
    const pl = utf8(b.player);
    const h = await sha256(concat([seed, u64be(BigInt(r.id)), new Uint8Array([pl.length]), pl, utf8(b.clientSeed)]));
    const pocket = Number(readU64(h, 0) % BigInt(38));
    const ok = pocket === b.result;
    if (!ok) allOk = false;
    const label = pocket === 37 ? "00" : String(pocket);
    steps.push(`${short(b.player)} (client seed ${b.clientSeed}): my pocket ${label}, stored ${b.result === 37 ? "00" : b.result}. ${ok ? "Match." : "MISMATCH."}`);
  }
  return {
    ...base,
    verdict: allOk ? "verified" : "mismatch",
    headline: allOk
      ? `Verified. Clarion independently recomputed every spin in this Tavern21 round.`
      : "Mismatch. At least one spin doesn't follow from the revealed seed.",
    steps,
  };
}

export async function runProof(kind: VerifyKind, id: string): Promise<ProofResult | null> {
  switch (kind) {
    case "beacon":
      return verifyBeacon(id);
    case "oracle":
      return verifyOracle(id);
    case "settle":
      return verifySettle(id);
    case "fairdrop":
      return verifyFairdrop(id);
    case "tavern21":
      return verifyTavern21(id);
  }
}

export const KINDS: { kind: VerifyKind; label: string; placeholder: string; who: "clarion" | "external" }[] = [
  { kind: "beacon", label: "Clarion randomness", placeholder: "Request ID, e.g. 0 (or v5/1)", who: "clarion" },
  { kind: "oracle", label: "Clarion price", placeholder: "Symbol, e.g. GNOT/USD", who: "clarion" },
  { kind: "settle", label: "Clarion market resolution", placeholder: "Resolution ID, e.g. 0", who: "clarion" },
  { kind: "fairdrop", label: "FairDrop raffle", placeholder: "Event ID, e.g. 1", who: "external" },
  { kind: "tavern21", label: "Tavern21 roulette", placeholder: "Round ID, e.g. 5", who: "external" },
];

/** Raw fetchers for the Attack Lab and the Certified page. */
export async function fetchFairdropProof(id: string): Promise<FDProof | null> {
  try {
    const json = stringOnly(await queryEval(EXTERNAL.fairdrop, `Proof(${id})`));
    return json ? (JSON.parse(json) as FDProof) : null;
  } catch {
    return null;
  }
}

export async function fetchTavern21Round(id: string): Promise<T21Round | null> {
  try {
    const json = stringOnly(await queryEval(EXTERNAL.tavern21, `RoundJSON(${id})`));
    return json ? (JSON.parse(json) as T21Round) : null;
  } catch {
    return null;
  }
}

export async function fairdropEventCount(): Promise<number> {
  const t = parseTuple(await queryEval(EXTERNAL.fairdrop, "EventCount()"));
  return Number(t[0]?.value ?? 0);
}

export async function tavern21LastRevealed(): Promise<number> {
  const json = stringOnly(await queryEval(EXTERNAL.tavern21, "StateJSON()"));
  if (!json) return 0;
  return Number((JSON.parse(json) as { lastRevealed?: number }).lastRevealed ?? 0);
}
