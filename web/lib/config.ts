// Real on-chain addresses for every deployed Clarion realm. Updated once
// each realm is actually deployed to Onyx — never placeholders left in by
// the time this ships.

export const DEPLOYER_ADDRESS = "g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0";

const BASE = `gno.land/r/${DEPLOYER_ADDRESS}/clarion`;

export const REALMS = {
  registry: `${BASE}/registry`,
  // beacon and dice point at /v3: the first beacon deploy's bonded pool
  // had two real on-chain-only bugs (see pool.gno's own comments and the
  // README's "What's been verified" section) that no local test caught
  // until a real two-wallet round was run against Onyx. Realms are
  // immutable once deployed, so the fix lives at a new path rather than
  // overwriting the old one. v1 and v2 are left live and unlinked, kept
  // only as part of the deploy history.
  beacon: `${BASE}/beacon/v3`,
  oracle: `${BASE}/oracle`,
  dice: `${BASE}/demo/dice/v3`,
  resolver: `${BASE}/demo/resolver`,
};

// "latest.testnets.gno.land" always points at whichever testnet is
// current (per docs.gno.land/builders/getting-started), so this keeps
// working even if Onyx is ever replaced.
export const GNOWEB_BASE = "https://latest.testnets.gno.land";

export function gnowebUrl(pkgPath: string) {
  const sub = pkgPath.replace(/^gno\.land\//, "");
  return `${GNOWEB_BASE}/${sub}`;
}
