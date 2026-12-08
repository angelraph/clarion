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
  // Previous generation, still live and still verifiable (beacon v5 holds
  // the first real Guaranteed Fairness round, request #1).
  beaconV5: `${BASE}/beacon/v5`,
  oracleV3: `${BASE}/oracle/v3`,
  settle: `${BASE}/settle`,
  audit: `${BASE}/audit`,
};

// "latest.testnets.gno.land" always points at whichever testnet is
// current (per docs.gno.land/builders/getting-started), so this keeps
// working even if Onyx is ever replaced.
export const GNOWEB_BASE = "https://latest.testnets.gno.land";

export function gnowebUrl(pkgPath: string) {
  const sub = pkgPath.replace(/^gno\.land\//, "");
  return `${GNOWEB_BASE}/${sub}`;
}
