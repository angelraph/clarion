import { queryRender, safeQuery } from "./gno";
import { REALMS } from "./config";
import { parseBeaconRequests, parseOracleFeeds, parseRegistryStats } from "./parse";

export type SummaryStats = {
  beaconRequests: number | null;
  oracleFeeds: number | null;
  registeredConsumers: number | null;
};

/** Pulls real summary numbers straight off the live realms. Any figure that
 * can't be fetched (chain unreachable, realm not deployed yet) comes back
 * null — callers render that as "—", never a guessed number. */
export async function fetchSummaryStats(): Promise<SummaryStats> {
  const [beacon, oracle, registry] = await Promise.all([
    safeQuery(() => queryRender(REALMS.beacon)),
    safeQuery(() => queryRender(REALMS.oracle)),
    safeQuery(() => queryRender(REALMS.registry)),
  ]);

  return {
    beaconRequests: beacon !== null ? parseBeaconRequests(beacon).length : null,
    oracleFeeds: oracle !== null ? parseOracleFeeds(oracle).length : null,
    registeredConsumers:
      registry !== null ? parseRegistryStats(registry).length : null,
  };
}
