import { connection } from "next/server";
import { queryRender, safeQuery } from "@/lib/gno";
import { REALMS } from "@/lib/config";
import { parseBeaconRequests, parseOracleFeeds } from "@/lib/parse";
import HeroLivePanelClient from "@/components/HeroLivePanelClient";

/** The hero's right-hand visual: not decoration — an actual live reading
 * off the chain, styled after random.oter.io's "big monospace number in a
 * dark panel" identity. This is what makes the hero specific to Clearcast
 * instead of a generic gradient-blob SaaS hero. */
export default async function HeroLivePanel() {
  await connection();
  const [beaconMd, oracleMd] = await Promise.all([
    safeQuery(() => queryRender(REALMS.beacon)),
    safeQuery(() => queryRender(REALMS.oracle)),
  ]);

  const requests = beaconMd !== null ? parseBeaconRequests(beaconMd) : null;
  const feeds = oracleMd !== null ? parseOracleFeeds(oracleMd) : null;
  const latest = requests && requests.length > 0 ? requests[requests.length - 1] : null;
  const price = feeds && feeds.length > 0 ? feeds[0] : null;

  return (
    <HeroLivePanelClient
      latestId={latest?.id ?? null}
      latestStatus={latest?.status ?? null}
      symbol={price?.symbol ?? null}
      price={price ? price.price / 1e8 : null}
    />
  );
}
