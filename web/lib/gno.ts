// Direct ABCI queries to the Gno RPC endpoint — the same approach Memba
// (a production Gno dApp) uses: no backend, no cache, no mock data. Every
// read here hits the live Onyx testnet. If the chain is unreachable or a
// realm isn't deployed yet, callers get a thrown error or null, never a
// made-up number.

export const ONYX_RPC = "https://rpc.onyx.testnets.gno.land:443";
export const ONYX_CHAIN_ID = "onyx-1";

function toBase64(input: string): string {
  if (typeof window === "undefined") {
    return Buffer.from(input, "utf-8").toString("base64");
  }
  return btoa(unescape(encodeURIComponent(input)));
}

function fromBase64(input: string): string {
  if (typeof window === "undefined") {
    return Buffer.from(input, "base64").toString("utf-8");
  }
  return decodeURIComponent(escape(atob(input)));
}

type AbciResponse = {
  result?: {
    response?: {
      ResponseBase?: {
        Data?: string | null;
        Error?: unknown;
        Log?: string;
      };
    };
  };
  error?: { message?: string };
};

// Endpoints tried in order. A flaky RPC gets one retry before a page
// reports the chain as unreachable.
const RPC_ENDPOINTS = [ONYX_RPC, ONYX_RPC];

async function abciQuery(path: string, data: string): Promise<string> {
  let lastErr: unknown;
  for (const rpc of RPC_ENDPOINTS) {
    try {
      return await abciQueryOnce(rpc, path, data);
    } catch (err) {
      // A VM error (missing realm, bad id) is a real answer: don't retry it.
      if (err instanceof Error && err.message.startsWith("vm:")) throw err;
      lastErr = err;
    }
  }
  throw lastErr;
}

async function abciQueryOnce(rpc: string, path: string, data: string): Promise<string> {
  const res = await fetch(rpc, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "abci_query",
      params: { path, data: toBase64(data) },
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`gno rpc http ${res.status}`);
  }
  const json = (await res.json()) as AbciResponse;
  if (json.error) {
    throw new Error(json.error.message ?? "gno rpc error");
  }
  const base = json.result?.response?.ResponseBase;
  if (base?.Error) {
    throw new Error("vm: " + (base.Log || "gno vm error"));
  }
  if (!base?.Data) {
    return "";
  }
  return fromBase64(base.Data);
}

/** Fetches a realm's own Render(path) output — the same markdown gnoweb shows. */
export async function queryRender(pkgPath: string, path = ""): Promise<string> {
  return abciQuery("vm/qrender", `${pkgPath}:${path}`);
}

/** Evaluates a read-only expression against a realm, e.g. `GetPrice("GNOT/USD")`.
 * vm/qeval's `data` is the package path and the call joined by a dot, not a
 * newline — confirmed against the live RPC; gnokey's own `-data "pkg.Expr()"`
 * CLI calls use the same join, which is how this got caught. */
export async function queryEval(pkgPath: string, expr: string): Promise<string> {
  return abciQuery("vm/qeval", `${pkgPath}.${expr}`);
}

/** Raw ugnot balance for an address, as a string (empty if unfunded/unknown). */
export async function queryBalance(address: string): Promise<string> {
  const raw = await abciQuery(`bank/balances/${address}`, "");
  return raw.replace(/^"|"$/g, "");
}

export class GnoUnavailableError extends Error {
  constructor(cause: unknown) {
    super("Could not reach the Onyx testnet RPC");
    this.cause = cause;
  }
}

/** Wraps a query so callers get a clean unavailable-state instead of a raw throw. */
export async function safeQuery<T>(fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch (err) {
    console.error(err);
    return null;
  }
}
