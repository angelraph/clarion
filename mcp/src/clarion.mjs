// Clarion verification core for the MCP server.
//
// Every function here follows the same rule: read the raw inputs from the
// chain, redo the math locally, and compare with what the chain claims.
// Nothing is returned as "verified" because Clarion said so.
//
// Read-only. No keys, no signing, no transactions.

import { createHash } from "node:crypto";

const DEPLOYER = "g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0";
const BASE = `gno.land/r/${DEPLOYER}/clarion`;

export const REALMS = {
  beacon: process.env.CLARION_BEACON ?? `${BASE}/beacon/v6`,
  // Previous generation, still live: "v5/1" style ids are checked here,
  // and so is a plain id that doesn't exist on v6.
  beaconV5: `${BASE}/beacon/v5`,
  oracleV3: `${BASE}/oracle/v3`,
  oracle: process.env.CLARION_ORACLE ?? `${BASE}/oracle/v4`,
  settle: process.env.CLARION_SETTLE ?? `${BASE}/settle/v2`,
};

// Each beacon generation hashes its own domain tag into the result.
const domainOf = (realm) => `clarion-${realm.match(/beacon\/(v\d+)$/)?.[1] ?? "v6"}`;

// The current generation (beacon v6, oracle v4, settle v2) is deployed at
// the same paths on mainnet and testnet; older generations exist only on
// testnet. CLARION_NETWORK picks where the current generation is read from.
export const NETWORK = process.env.CLARION_NETWORK === "mainnet" ? "mainnet"
  : process.env.CLARION_NETWORK === "testnet" ? "testnet"
  : "testnet";
const MAINNET_RPC = "https://rpc.gno.land:443";
const TESTNET_RPC = "https://rpc.onyx.testnets.gno.land:443";
const CURRENT = [REALMS.beacon, REALMS.oracle, REALMS.settle];

const list = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);

/** RPC endpoints for a query, tried in order. CLARION_RPC overrides all routing. */
export function rpcsFor(data) {
  if (process.env.CLARION_RPC) return list(process.env.CLARION_RPC);
  // data is "<pkgpath>.<Expr>" for qeval and "<pkgpath>:<path>" for qrender.
  const onMainnet = NETWORK === "mainnet" && CURRENT.some((p) => data.startsWith(p + ".") || data.startsWith(p + ":"));
  return onMainnet ? [MAINNET_RPC, MAINNET_RPC] : [TESTNET_RPC, TESTNET_RPC];
}

// ---------- chain access ----------

let transport = defaultTransport;

/** Swappable for tests. */
export function setTransport(fn) {
  transport = fn ?? defaultTransport;
}

async function defaultTransport(path, data) {
  let lastErr;
  for (const rpc of rpcsFor(data)) {
    try {
      const res = await fetch(rpc, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "abci_query",
          params: { path, data: Buffer.from(data, "utf-8").toString("base64") },
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`http ${res.status}`);
      const json = await res.json();
      if (json.error) throw new Error(json.error.message ?? "rpc error");
      const base = json.result?.response?.ResponseBase;
      if (base?.Error) throw new Error(base.Log || "vm error");
      return base?.Data ? Buffer.from(base.Data, "base64").toString("utf-8") : "";
    } catch (err) {
      lastErr = err;
    }
  }
  throw new Error(`no Gno RPC reachable (${lastErr?.message ?? "unknown"})`);
}

export const qeval = (pkg, expr) => transport("vm/qeval", `${pkg}.${expr}`);

// ---------- parsing vm/qeval output ----------

/** Splits qeval output like `("x" string)\n(3 int)\n(true bool)` into values. */
export function parseTuple(raw) {
  const out = [];
  const re = /\(\s*("(?:[^"\\]|\\.)*"|[^\s()]+)\s+([^\s()]+)\s*\)/g;
  let m;
  while ((m = re.exec(raw)) !== null) {
    let v = m[1];
    if (v.startsWith('"')) {
      v = v.slice(1, -1).replace(/\\(.)/g, (_, c) => (c === "n" ? "\n" : c === "t" ? "\t" : c));
    }
    out.push({ value: v, type: m[2] });
  }
  return out;
}

function stringOk(raw) {
  const t = parseTuple(raw);
  if (t.length < 2 || t[t.length - 1].value !== "true") return null;
  return t[0].value;
}

// ---------- math (mirrors the realms byte for byte) ----------

/** p/clarion/beacon Combine: 8-byte big-endian length before each source, sha256 once. */
export function combine(sources) {
  const h = createHash("sha256");
  for (const s of sources) {
    const len = Buffer.alloc(8);
    len.writeBigUInt64BE(BigInt(s.length));
    h.update(len);
    h.update(s);
  }
  return h.digest("hex");
}

/** oracle/v4 weightedMedian (same as v3): sort by price then address, first price where
 * cumulative weight reaches half the total. BigInt so nothing can overflow. */
export function weightedMedian(points) {
  if (points.length === 0) return null;
  const sorted = [...points].sort((a, b) =>
    a.price !== b.price ? (a.price < b.price ? -1 : 1) : a.addr < b.addr ? -1 : a.addr > b.addr ? 1 : 0,
  );
  const total = sorted.reduce((s, p) => s + p.weight, 0n);
  if (total <= 0n) return null;
  let cum = 0n;
  for (const p of sorted) {
    cum += p.weight;
    if (cum >= total - cum) return p.price;
  }
  return sorted[sorted.length - 1].price;
}

const fixed = (v) => {
  const neg = v < 0n;
  const a = neg ? -v : v;
  const frac = (a % 100_000_000n).toString().padStart(8, "0").replace(/0+$/, "");
  return (neg ? "-" : "") + (a / 100_000_000n).toString() + (frac ? "." + frac : "");
};
const gnot = (v) => {
  const frac = (v % 1_000_000n).toString().padStart(6, "0").replace(/0+$/, "");
  return (v / 1_000_000n).toString() + (frac ? "." + frac : "") + " GNOT";
};

// ---------- verifications ----------

export async function verifyRandomness(requestId) {
  const m = String(requestId).trim().match(/^(?:(v5|v6)[/-])?(\d+)$/i);
  if (!m) throw new Error('request_id must be a non-negative integer, optionally prefixed like "v5/1"');
  const id = m[2];
  let realm = m[1]?.toLowerCase() === "v5" ? REALMS.beaconV5 : REALMS.beacon;
  let record = stringOk(await qeval(realm, `GetRequest(${id})`));
  if (record === null && !m[1]) {
    realm = REALMS.beaconV5;
    record = stringOk(await qeval(realm, `GetRequest(${id})`));
  }
  if (record === null) {
    return { verified: false, safe_to_act: false, reason: `request ${id} does not exist on ${m[1] ? realm : REALMS.beacon}` };
  }
  const domain = domainOf(realm);
  const f = record.split("|");
  const [, , , consumerPkg, status, resultHex, stakeAtRisk, requiredBond, minRevealers, joined, revealed, costToBias, rechecks] = f;
  const base = {
    request_id: id,
    realm,
    status,
    consumer: consumerPkg,
    joined: Number(joined),
    revealed: Number(revealed),
    min_revealers: Number(minRevealers),
  };
  if (status !== "fulfilled") {
    return {
      ...base,
      verified: false,
      safe_to_act: false,
      reason:
        status === "failed"
          ? "the request failed openly (too few honest reveals), so there is no result to use"
          : `the request is still in its "${status}" phase, no result yet`,
    };
  }

  const reveals = stringOk(await qeval(realm, `GetReveals(${id})`)) ?? "";
  const pairs = reveals ? reveals.split(",") : [];
  const addrs = pairs.map((p) => p.slice(0, p.indexOf("=")));
  const sortedOk = addrs.every((a, i) => i === 0 || addrs[i - 1] < a);
  const sources = [Buffer.from(`${domain}|${id}`, "utf-8")];
  for (const p of pairs) sources.push(Buffer.from(p.slice(p.indexOf("=") + 1), "hex"));
  const recomputed = combine(sources);
  const match = sortedOk && recomputed === resultHex && pairs.length === Number(revealed);

  const cost = BigInt(costToBias || "0");
  const stake = BigInt(stakeAtRisk || "0");
  const guaranteeHolds = cost > stake;
  return {
    ...base,
    verified: match,
    safe_to_act: match && guaranteeHolds,
    result_hex: resultHex,
    recomputed_hex: recomputed,
    security: {
      value_at_stake: gnot(stake),
      cheapest_attack_cost: gnot(cost),
      required_bond: gnot(BigInt(requiredBond || "0")),
      guarantee_holds: guaranteeHolds,
    },
    onchain_rechecks: Number(rechecks || 0),
    how: [
      `Read ${pairs.length} revealed secret(s) from GetReveals(${id}), in ascending address order${sortedOk ? "" : " (ORDER WRONG)"}.`,
      `Computed sha256 over length-prefixed ["${domain}|${id}", ...secrets] locally.`,
      match ? "Local result equals the stored result." : `Local result ${recomputed} does NOT equal stored ${resultHex}.`,
      guaranteeHolds
        ? `Biasing it would have cost at least ${gnot(cost)}, more than the ${gnot(stake)} at stake.`
        : `Warning: attack cost ${gnot(cost)} does not exceed the ${gnot(stake)} at stake.`,
    ],
  };
}

// Oracle v4 is current; until it has a fresh quorum for a symbol, fall back
// to oracle v3, which keeps feeds of its own. "v3/GNOT/USD" pins v3.
export async function verifyPrice(symbol) {
  const m = String(symbol).trim().match(/^(?:(v3|v4)\/)?(.+)$/i);
  const sym = m[2];
  if (!/^[A-Za-z0-9/_.-]{1,32}$/.test(sym)) throw new Error("bad symbol");
  const pinned = m[1]?.toLowerCase();
  if (pinned) return verifyPriceOn(pinned === "v3" ? REALMS.oracleV3 : REALMS.oracle, sym);
  const current = await verifyPriceOn(REALMS.oracle, sym);
  if (current.verified || current.reason === undefined) return current;
  const previous = await verifyPriceOn(REALMS.oracleV3, sym);
  return previous.verified ? previous : current;
}

async function verifyPriceOn(realm, sym) {
  const q = JSON.stringify(sym);
  const priceT = parseTuple(await qeval(realm, `GetPrice(${q})`));
  const subs = stringOk(await qeval(realm, `GetSubmissions(${q})`));
  const marginT = parseTuple(await qeval(realm, `SecurityMargin(${q})`));

  const ok = priceT[2]?.value === "true";
  const onchain = ok ? BigInt(priceT[0].value) : null;
  const points = [];
  for (const part of subs ? subs.split(",") : []) {
    const m = part.match(/^([^=]+)=(\d+)@(\d+)#(\d+)$/);
    if (m) points.push({ addr: m[1], price: BigInt(m[2]), height: Number(m[3]), weight: BigInt(m[4]) });
  }
  const local = weightedMedian(points);
  const match = ok && local !== null && local === onchain;
  const control = BigInt(marginT[0]?.value ?? "0");
  const loss = BigInt(marginT[1]?.value ?? "0");
  return {
    symbol: sym,
    realm,
    verified: match,
    safe_to_act: match,
    price: onchain === null ? null : fixed(onchain),
    price_raw: onchain === null ? null : onchain.toString(),
    recomputed: local === null ? null : fixed(local),
    attesters_counted: points.length,
    reason: !ok ? "no fresh quorum: the oracle publishes no price rather than a weak one" : undefined,
    security: { stake_needed_to_move_price: gnot(control), loss_per_proven_lie: gnot(loss) },
    samples: points.map((p) => ({ attester: p.addr, price: fixed(p.price), block: p.height, stake: gnot(p.weight) })),
    how: [
      `Read ${points.length} fresh sample(s) with their stake from GetSubmissions.`,
      "Sorted by price (ties by address) and took the first price where cumulative stake reaches half, locally.",
      match ? "Local median equals the oracle's published price." : "Local median does NOT equal the published price (or there is none).",
    ],
  };
}

export async function verifySettlement(resolutionId) {
  const id = String(resolutionId).trim();
  if (!/^\d+$/.test(id)) throw new Error("resolution_id must be a non-negative integer");
  const rec = stringOk(await qeval(REALMS.settle, `GetRecord(${id})`));
  if (rec === null) return { verified: false, safe_to_act: false, reason: `resolution ${id} not found` };
  const [consumer, symbol, threshold, closeHeight, price, pricedAt, yes, resolvedAt] = rec.split("|");
  const hist = parseTuple(await qeval(REALMS.oracle, `GetPriceAt(${JSON.stringify(symbol)}, ${closeHeight})`));
  const histOk = hist[2]?.value === "true";
  const answerConsistent = (BigInt(price) >= BigInt(threshold)) === (yes === "true");
  const matchesHistory = histOk && hist[0].value === price && hist[1].value === pricedAt;
  const verified = answerConsistent && matchesHistory;
  return {
    resolution_id: id,
    realm: REALMS.settle,
    verified,
    safe_to_act: verified,
    answer: yes === "true" ? "YES" : "NO",
    question: `${symbol} >= ${fixed(BigInt(threshold))} at block ${closeHeight}`,
    consumer,
    price_used: fixed(BigInt(price)),
    price_published_at: Number(pricedAt),
    resolved_at: Number(resolvedAt),
    how: [
      `Read the stored answer and the price it used.`,
      `Re-read the oracle's own history with GetPriceAt(${symbol}, ${closeHeight}): ${matchesHistory ? "same price, same block" : "MISMATCH"}.`,
      `Checked price >= threshold gives ${yes === "true" ? "YES" : "NO"}: ${answerConsistent ? "consistent" : "INCONSISTENT"}.`,
    ],
  };
}
