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
  // Guaranteed Fairness generation. The universal Proof Room verifies
  // these; the older dashboards above keep reading v4/v2 until they are
  // migrated after deploy.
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
