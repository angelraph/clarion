// Real on-chain addresses for every deployed Clarion realm. Updated once
// each realm is actually deployed to Onyx — never placeholders left in by
// the time this ships.

export const DEPLOYER_ADDRESS = "g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0";

const BASE = `gno.land/r/${DEPLOYER_ADDRESS}/clarion`;

export const REALMS = {
  registry: `${BASE}/registry`,
  // beacon and dice point at /v4, oracle at /v2: v4 adds GetRequest and
  // pool.gno's GetReveals, and oracle/v2 adds GetSubmissions — the getters
  // the Proof Room page needs to recompute a result client-side instead of
  // trusting it (see web/lib/verify.ts). Realms are immutable once
  // deployed, so each addition lives at a new path. v1/v2/v3 (beacon) and
  // v1 (oracle) are left live and unlinked, kept only as deploy history —
  // v3 in particular is where the two real on-chain-only bonded-pool bugs
  // got fixed (see pool.gno's own comments and the README).
  beacon: `${BASE}/beacon/v4`,
  oracle: `${BASE}/oracle/v2`,
  dice: `${BASE}/demo/dice/v4`,
  resolver: `${BASE}/demo/resolver`,
  // Current generation (after the Dec 8 hostile review): beacon v6 burns
  // withheld bonds, oracle v4 burns 90% of every slash and checks sample
  // freshness in GetPriceAt, settle v2 and audit v2 point at them.
  beaconV6: `${BASE}/beacon/v6`,
  oracleV4: `${BASE}/oracle/v4`,
  settleV2: `${BASE}/settle/v2`,
  auditV2: `${BASE}/audit/v2`,
  // Demos for the current generation (mainnet): dice on beacon v6, and a
  // market that settles through settle v2.
  diceV5: `${BASE}/demo/dice/v5`,
  resolverV2: `${BASE}/demo/resolver/v2`,
  // Previous generation, still live and still verifiable (beacon v5 holds
  // the first real Guaranteed Fairness round, request #1).
  beaconV5: `${BASE}/beacon/v5`,
  oracleV3: `${BASE}/oracle/v3`,
  settle: `${BASE}/settle`,
  audit: `${BASE}/audit`,
};

// Two chains. The current generation is deployed at the same paths on both;
// everything older (beacon v4/v5, oracle v2/v3, settle/audit v1, the demos)
// and the other teams' realms exist only on testnet, so they are always read
// there. LIVE_NET picks where the current generation is read from.
export type Net = "mainnet" | "testnet";

export const NETWORKS: Record<Net, { rpc: string; chainId: string; gnoweb: string; label: string; short: string }> = {
  mainnet: {
    rpc: "https://rpc.gno.land:443",
    chainId: "gnoland-1",
    gnoweb: "https://gno.land",
    label: "Gno.land mainnet",
    short: "mainnet",
  },
  testnet: {
    rpc: "https://rpc.onyx.testnets.gno.land:443",
    chainId: "onyx-1",
    // "latest.testnets.gno.land" always points at whichever testnet is
    // current (per docs.gno.land/builders/getting-started).
    gnoweb: "https://latest.testnets.gno.land",
    label: "Onyx testnet",
    short: "testnet",
  },
};

export const LIVE_NET: Net =
  process.env.NEXT_PUBLIC_CLARION_NETWORK === "testnet" ? "testnet"
  : process.env.NEXT_PUBLIC_CLARION_NETWORK === "mainnet" ? "mainnet"
  : "testnet";

export const LIVE = NETWORKS[LIVE_NET];

// Deployed on mainnet as well as testnet. Audit v2 isn't: it imports
// FairDrop's and Tavern21's realms, which only exist on testnet, so the
// Certified board keeps reading it there.
const CURRENT_GENERATION = [
  REALMS.registry,
  REALMS.beaconV6,
  REALMS.oracleV4,
  REALMS.settleV2,
  REALMS.diceV5,
  REALMS.resolverV2,
  `gno.land/p/${DEPLOYER_ADDRESS}/clarion/types`,
  `gno.land/p/${DEPLOYER_ADDRESS}/clarion/beacon`,
];

/** Which chain a package is read from. */
export function netOf(pkgPath: string): Net {
  if (LIVE_NET === "testnet") return "testnet";
  return CURRENT_GENERATION.includes(pkgPath) ? "mainnet" : "testnet";
}

export function gnowebUrl(pkgPath: string) {
  const sub = pkgPath.replace(/^gno\.land\//, "");
  return `${NETWORKS[netOf(pkgPath)].gnoweb}/${sub}`;
}
