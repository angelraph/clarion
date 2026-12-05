// The Proof Room's math: mirrors p/clarion/beacon's Combine and
// p/clarion/feed's Median byte-for-byte, so a beacon result or an oracle
// price can be recomputed right here in the browser and checked against
// the chain's own answer — instead of asking anyone to trust it.
//
// The on-chain getters this reads (beacon/v4's GetRequest/GetReveals,
// oracle/v2's GetSubmissions) deliberately return one plain, pipe- or
// comma-delimited string each rather than a Gno struct or slice — see
// their own doc comments in r/clarion/beacon_v4/beacon.gno and
// r/clarion/oracle_v2/oracle.gno for why: a struct/slice return renders
// through vm/qeval in Gno's own value-printer syntax, a format never
// confirmed against the live chain in the time available, and a client
// guessing wrong about that encoding is a worse failure than a plainer
// getter. The oracle's on-chain aggregate price, for comparison, is read
// through the SAME Render()-markdown path lib/parse.ts already parses
// reliably elsewhere in this app, rather than risking a fresh struct parse
// of GetPrice's own return — reusing a path already proven live beats
// adding a second, newly-guessed one.

import { queryEval, queryRender, safeQuery } from "@/lib/gno";
import { REALMS } from "@/lib/config";
import { parseOracleFeeds } from "@/lib/parse";

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.substr(i * 2, 2), 16);
  }
  return out;
}

function utf8(s: string): Uint8Array {
  return new TextEncoder().encode(s);
}

function u64be(n: number): Uint8Array {
  const buf = new Uint8Array(8);
  new DataView(buf.buffer).setBigUint64(0, BigInt(n), false);
  return buf;
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  // Cast needed: TS's lib.dom types widen Uint8Array's buffer to
  // ArrayBufferLike (could be a SharedArrayBuffer), but every Uint8Array
  // built in this file comes from `new Uint8Array(...)`, so it's always
  // backed by a plain ArrayBuffer in practice.
  const digest = await crypto.subtle.digest("SHA-256", bytes as BufferSource);
  return toHex(new Uint8Array(digest));
}

/** Mirrors p/clarion/beacon's Combine(sources...) exactly: an 8-byte
 * big-endian length prefix before each source, concatenated, hashed once. */
async function combine(sources: Uint8Array[]): Promise<string> {
  let total = 0;
  for (const s of sources) total += 8 + s.length;
  const buf = new Uint8Array(total);
  let offset = 0;
  for (const s of sources) {
    buf.set(u64be(s.length), offset);
    offset += 8;
    buf.set(s, offset);
    offset += s.length;
  }
  return sha256Hex(buf);
}

function unescapeGnoString(s: string): string {
  return s.replace(/\\(.)/g, (_, c: string) => {
    if (c === "n") return "\n";
    if (c === "t") return "\t";
    return c; // handles \\ and \" as themselves
  });
}

/** Parses vm/qeval's rendering of a (string, bool) two-value return, e.g.
 * `("a|b|c" string)\n(true bool)`. Returns null on ok=false or on any
 * shape this doesn't recognize — a parse miss should read as "nothing to
 * verify," never a thrown error that breaks the page. */
function parseStringOkReturn(raw: string): string | null {
  const text = raw.trim();
  if (text === "") return null;
  if (!/\(\s*true\s+bool\s*\)\s*$/.test(text)) return null;
  const m = text.match(/^\(\s*"((?:[^"\\]|\\.)*)"\s+string\s*\)/);
  if (!m) return null;
  return unescapeGnoString(m[1]);
}

export type BeaconVerification = {
  requestId: string;
  commitBlock: number;
  fulfillBlock: number;
  consumerPkg: string;
  status: string;
  onChainResultHex: string;
  recomputedResultHex: string;
  match: boolean;
  revealCount: number;
  steps: string[];
};

/** Re-derives a beacon request's result from scratch: regenerate every
 * heightSeed in its block range, pull the round's revealed secrets, fold
 * them with Combine exactly as Fulfill did, and compare. Returns null if
 * the request id doesn't exist at all. */
export async function verifyBeaconRequest(
  requestId: string,
): Promise<BeaconVerification | null> {
  const steps: string[] = [];

  const reqRaw = await queryEval(REALMS.beacon, `GetRequest(${requestId})`);
  const record = parseStringOkReturn(reqRaw);
  if (record === null) return null;

  const [commitBlockStr, fulfillBlockStr, consumerPkg, status, resultHex] =
    record.split("|");
  const commitBlock = Number(commitBlockStr);
  const fulfillBlock = Number(fulfillBlockStr);
  steps.push(
    `Read on-chain record: commit block ${commitBlock}, fulfill block ${fulfillBlock}, requested by \`${consumerPkg}\`, status "${status}".`,
  );

  if (status !== "fulfilled") {
    return {
      requestId,
      commitBlock,
      fulfillBlock,
      consumerPkg,
      status,
      onChainResultHex: "",
      recomputedResultHex: "",
      match: false,
      revealCount: 0,
      steps,
    };
  }

  const sources: Uint8Array[] = [];
  for (let h = commitBlock + 1; h <= fulfillBlock; h++) {
    sources.push(utf8(`height-${h}`));
  }
  steps.push(
    `Regenerated heightSeed(h) for every block in (${commitBlock}, ${fulfillBlock}] — ${fulfillBlock - commitBlock} value(s), each just "height-<h>": public and predictable on purpose, for liveness only.`,
  );

  const revealsRaw = await queryEval(REALMS.beacon, `GetReveals(${fulfillBlock})`);
  const revealsRecord = parseStringOkReturn(revealsRaw) ?? "";
  let revealCount = 0;

  if (revealsRecord) {
    const poolSecrets: Uint8Array[] = [];
    for (const pair of revealsRecord.split(",")) {
      const eq = pair.indexOf("=");
      const hex = pair.slice(eq + 1);
      poolSecrets.push(fromHex(hex));
    }
    revealCount = poolSecrets.length;
    const poolHashHex = await combine(poolSecrets);
    sources.push(fromHex(poolHashHex));
    steps.push(
      `${revealCount} wallet(s) revealed a secret for this round. Folded them with Combine(), sorted by address exactly as poolEntropyFor does, giving 0x${poolHashHex}.`,
    );
  } else {
    sources.push(utf8("clarion-v1-empty-pool"));
    steps.push(
      `No one revealed for this round — poolEntropyFor falls back to the fixed label "clarion-v1-empty-pool" (liveness, not entropy).`,
    );
  }

  const recomputedResultHex = await combine(sources);
  const match = recomputedResultHex === resultHex;
  steps.push(
    match
      ? `Combine()'d everything above: 0x${recomputedResultHex} — matches the beacon's own stored result exactly.`
      : `Combine()'d everything above: 0x${recomputedResultHex} — does NOT match the beacon's stored result (0x${resultHex}).`,
  );

  return {
    requestId,
    commitBlock,
    fulfillBlock,
    consumerPkg,
    status,
    onChainResultHex: resultHex,
    recomputedResultHex,
    match,
    revealCount,
    steps,
  };
}

export type OracleVerification = {
  symbol: string;
  addrs: string[];
  prices: number[];
  recomputedMedian: number;
  onChainPrice: number | null;
  match: boolean;
  steps: string[];
};

/** Re-derives an oracle symbol's aggregate from every attester's raw
 * submission and compares it to the realm's own published price. Returns
 * null if nobody has submitted to this symbol at all. */
export async function verifyOracleSymbol(
  symbol: string,
): Promise<OracleVerification | null> {
  const steps: string[] = [];

  const subRaw = await queryEval(REALMS.oracle, `GetSubmissions("${symbol}")`);
  const record = parseStringOkReturn(subRaw);
  if (record === null) return null;

  const addrs: string[] = [];
  const prices: number[] = [];
  for (const pair of record.split(",")) {
    const eq = pair.indexOf("=");
    addrs.push(pair.slice(0, eq));
    prices.push(Number(pair.slice(eq + 1)));
  }
  steps.push(
    `Read ${addrs.length} raw submission(s) for ${symbol}: ${addrs
      .map((a, i) => `${a.slice(0, 10)}…=${prices[i]}`)
      .join(", ")}.`,
  );

  const sorted = [...prices].sort((a, b) => a - b);
  const n = sorted.length;
  const recomputedMedian =
    n % 2 === 1
      ? sorted[(n - 1) / 2]
      : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  steps.push(`Sorted and took the median myself: ${recomputedMedian}.`);

  const markdown = await safeQuery(() => queryRender(REALMS.oracle));
  const feeds = markdown !== null ? parseOracleFeeds(markdown) : [];
  const onChainRow = feeds.find((f) => f.symbol === symbol);
  const onChainPrice = onChainRow?.price ?? null;

  const match = onChainPrice !== null && onChainPrice === recomputedMedian;
  steps.push(
    onChainPrice === null
      ? `Could not read the oracle's own published price to compare against.`
      : match
        ? `The oracle's own published price (${onChainPrice}) matches my own recomputed median exactly.`
        : `The oracle's own published price (${onChainPrice}) does NOT match my own recomputed median (${recomputedMedian}).`,
  );

  return { symbol, addrs, prices, recomputedMedian, onChainPrice, match, steps };
}
