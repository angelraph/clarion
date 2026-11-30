// Turns a realm's own Render() markdown into typed rows for the UI. This
// only works because the exact format is ours — every pattern here matches
// a literal string built in the corresponding .gno file's Render function.

const SEPARATOR_RE = /^\|[\s:-]+\|[\s:|-]*$/;

/** Finds every markdown table in the document and returns only body rows —
 * never a table's own header row, and never bleeding one table's rows into
 * another's when a document has several tables (oracle's feed list and its
 * attester list, for instance). */
export function parseMarkdownTable(markdown: string): string[][] {
  const lines = markdown.split("\n");
  const rows: string[][] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    const next = (lines[i + 1] || "").trim();
    if (line.startsWith("|") && SEPARATOR_RE.test(next)) {
      i += 2; // skip header line + separator line
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const cells = lines[i]
          .trim()
          .split("|")
          .slice(1, -1)
          .map((c) => c.trim());
        if (cells.length) rows.push(cells);
        i++;
      }
      continue;
    }
    i++;
  }
  return rows;
}

export type OracleFeedRow = {
  symbol: string;
  price: number;
  submitters: number;
  timestamp: number;
};

export function parseOracleFeeds(markdown: string): OracleFeedRow[] {
  const rows = parseMarkdownTable(markdown);
  return rows
    .filter((r) => r.length === 4 && !r[0].startsWith("_"))
    .map((r) => ({
      symbol: r[0],
      price: Number(r[1]) || 0,
      submitters: Number(r[2]) || 0,
      timestamp: Number(r[3]) || 0,
    }));
}

export function parseAttesters(markdown: string): string[] {
  const rows = parseMarkdownTable(markdown);
  return rows
    .filter((r) => r.length === 1 && !r[0].includes("_none registered"))
    .map((r) => r[0].replace(/`/g, ""));
}

export type RegistryStatRow = {
  consumer: string;
  beaconCalls: number;
  oracleCalls: number;
  lastSeen: number;
};

export function parseRegistryStats(markdown: string): RegistryStatRow[] {
  const rows = parseMarkdownTable(markdown);
  return rows
    .filter((r) => r.length === 4 && !r[0].includes("_none"))
    .map((r) => ({
      consumer: r[0].replace(/`/g, ""),
      beaconCalls: Number(r[1]) || 0,
      oracleCalls: Number(r[2]) || 0,
      lastSeen: Number(r[3]) || 0,
    }));
}

export type BeaconRequestRow = {
  id: string;
  status: string;
  consumer: string;
};

export function parseBeaconRequests(markdown: string): BeaconRequestRow[] {
  const lines = markdown.split("\n").filter((l) => l.trim().startsWith("- #"));
  return lines.map((line) => {
    const idMatch = line.match(/^- #(\d+)/);
    const statusMatch = line.match(/— (\w+) —/);
    const consumerMatch = line.match(/`([^`]+)`/);
    return {
      id: idMatch?.[1] ?? "?",
      status: statusMatch?.[1] ?? "unknown",
      consumer: consumerMatch?.[1] ?? "unknown",
    };
  });
}

export type DiceRollRow = {
  roll: string;
  player: string;
  beaconRequest: string;
  face: string;
};

export function parseDiceRolls(markdown: string): DiceRollRow[] {
  const rows = parseMarkdownTable(markdown);
  return rows
    .filter((r) => r.length === 4 && !r[0].includes("_no rolls"))
    .map((r) => ({
      roll: r[0].replace("#", ""),
      player: r[1],
      beaconRequest: r[2].replace("#", ""),
      face: r[3],
    }));
}

export type ResolverMarketRow = {
  market: string;
  symbol: string;
  strike: number;
  outcome: string;
};

export function parseResolverMarkets(markdown: string): ResolverMarketRow[] {
  const rows = parseMarkdownTable(markdown);
  return rows
    .filter((r) => r.length === 4 && !r[0].includes("_no markets"))
    .map((r) => ({
      market: r[0].replace("#", ""),
      symbol: r[1],
      strike: Number(r[2]) || 0,
      outcome: r[3],
    }));
}
