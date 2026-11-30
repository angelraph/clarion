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
    safeQuery(() => queryBalance("g14ypwxsv5m6q72a4jsyw6zf3wd6fe4pj0r3l86t")),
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
