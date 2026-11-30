// Real on-chain addresses for every deployed Clearcast realm. Updated once
// each realm is actually deployed to Onyx — never placeholders left in by
// the time this ships.

export const DEPLOYER_ADDRESS = "g14ypwxsv5m6q72a4jsyw6zf3wd6fe4pj0r3l86t";

const BASE = `gno.land/r/${DEPLOYER_ADDRESS}/clearcast`;

export const REALMS = {
  registry: `${BASE}/registry`,
  beacon: `${BASE}/beacon`,
  oracle: `${BASE}/oracle`,
  dice: `${BASE}/demo/dice`,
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
