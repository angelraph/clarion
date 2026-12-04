import { queryRender, safeQuery, queryBalance } from "./gno";
import { REALMS } from "./config";
import {
  parseBeaconRequests,
  parseOracleFeeds,
  parseRegistryStats,
} from "./parse";

export type NetworkOverview = {
  reachable: boolean;
  beaconRequests: ReturnType<typeof parseBeaconRequests> | null;
  oracleFeeds: ReturnType<typeof parseOracleFeeds> | null;
  registryStats: ReturnType<typeof parseRegistryStats> | null;
  deployerBalance: string | null;
};

export async function fetchOverview(): Promise<NetworkOverview> {
  const [beaconMd, oracleMd, registryMd, balance] = await Promise.all([
    safeQuery(() => queryRender(REALMS.beacon)),
    safeQuery(() => queryRender(REALMS.oracle)),
    safeQuery(() => queryRender(REALMS.registry)),
    safeQuery(() => queryBalance("g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0")),
  ]);

  const reachable = beaconMd !== null || oracleMd !== null || registryMd !== null;

  return {
    reachable,
    beaconRequests: beaconMd !== null ? parseBeaconRequests(beaconMd) : null,
    oracleFeeds: oracleMd !== null ? parseOracleFeeds(oracleMd) : null,
    registryStats: registryMd !== null ? parseRegistryStats(registryMd) : null,
    deployerBalance: balance,
  };
}
