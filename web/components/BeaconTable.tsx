import Link from "next/link";
import { connection } from "next/server";
import { queryEval, safeQuery } from "@/lib/gno";
import { REALMS, gnowebUrl } from "@/lib/config";
import { parseTuple } from "@/lib/universal";
import { StatusPill, Table, Td, Tr, EmptyState } from "@/components/ui";

const gnot = (u: string) => `${(Number(u) / 1e6).toLocaleString("en-US", { maximumFractionDigits: 2 })} GNOT`;

type Row = {
  id: number;
  status: string;
  stake: string;
  cost: string;
  joined: string;
  revealed: string;
  min: string;
  rechecks: string;
};

/** Live requests on a Guaranteed Fairness beacon generation (v6 current, v5 history). */
export default async function BeaconTable({ gen = "v6" }: { gen?: "v5" | "v6" }) {
  await connection();
  const realm = gen === "v6" ? REALMS.beaconV6 : REALMS.beaconV5;
  const label = gen === "v6" ? "beacon/v6 · current" : "beacon/v5 · previous generation";
  const countRaw = await safeQuery(() => queryEval(realm, "RequestCount()"));
  if (countRaw === null) {
    return <EmptyState title={`Couldn't reach beacon/${gen}`} body="The chain didn't answer. Try again in a moment." />;
  }
  const count = Number(parseTuple(countRaw)[0]?.value ?? 0);
  const ids = Array.from({ length: Math.min(count, 8) }, (_, i) => count - 1 - i);
  const rows = (
    await Promise.all(
      ids.map(async (id): Promise<Row | null> => {
        const raw = await safeQuery(() => queryEval(realm, `GetRequest(${id})`));
        if (!raw) return null;
        const t = parseTuple(raw);
        if (t[1]?.value !== "true") return null;
        const f = t[0].value.split("|");
        return { id, status: f[4], stake: f[6], min: f[8], joined: f[9], revealed: f[10], cost: f[11], rechecks: f[12] };
      }),
    )
  ).filter((r): r is Row => r !== null);

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
        <div>
          <div className="eyebrow">{label}</div>
          <div className="mt-1 text-[15px] font-medium tight">Guaranteed Fairness requests</div>
        </div>
        <a href={gnowebUrl(realm)} target="_blank" rel="noreferrer" className="mono text-xs text-[var(--accent-cyan)] hover:underline">
          view on gnoweb ↗
        </a>
      </div>
      {rows.length === 0 ? (
        <div className="px-5 py-8 text-sm text-[var(--dim)]">No requests yet.</div>
      ) : (
        <Table columns={["Request", "Status", "Value at stake", "Cost to bias", "Revealed", "Re-verified", ""]}>
          {rows.map((r) => {
            const safe = Number(r.cost) > Number(r.stake);
            return (
              <Tr key={r.id}>
                <Td className="mono">#{r.id}</Td>
                <Td>
                  <StatusPill status={r.status} />
                </Td>
                <Td className="mono">{gnot(r.stake)}</Td>
                <Td className={`mono ${safe ? "text-[var(--good)]" : "text-[var(--dim)]"}`}>{gnot(r.cost)}</Td>
                <Td className="mono">
                  {r.revealed} / {r.joined} <span className="text-[var(--dim)]">(min {r.min})</span>
                </Td>
                <Td className="mono">{r.rechecks}×</Td>
                <Td>
                  {r.status === "fulfilled" && (
                    <Link href={`/verify/beacon/${gen}/${r.id}`} className="text-xs text-[var(--accent-cyan)] hover:underline">
                      verify →
                    </Link>
                  )}
                </Td>
              </Tr>
            );
          })}
        </Table>
      )}
    </div>
  );
}
