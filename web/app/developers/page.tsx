import { REALMS, gnowebUrl } from "@/lib/config";
import { ONYX_RPC } from "@/lib/gno";
import { SectionHeading, Table, Tr, Td, MonoHash } from "@/components/ui";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Developer Hub — Clearcast" };

const REALM_ROWS = [
  { name: "Registry", path: REALMS.registry, note: "Adoption leaderboard, deploy first" },
  { name: "Beacon", path: REALMS.beacon, note: "Randomness: Request / Fulfill / GetRandomness" },
  { name: "Oracle", path: REALMS.oracle, note: "Price feeds: Submit / GetPrice / ListFeeds" },
  { name: "Demo: Dice", path: REALMS.dice, note: "Example consumer realm" },
  { name: "Demo: Resolver", path: REALMS.resolver, note: "Example consumer realm" },
];

export default function DevelopersPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-16">
      <SectionHeading
        eyebrow="Build on Clearcast"
        title="Developer Hub"
        body="Every realm below is a normal Gno import — no SDK, no API key, no off-chain relayer. Call its exported functions the same way you'd call any other package."
      />

      <Reveal>
        <div className="card mb-10 p-2">
          <Table columns={["Realm", "Path", "Notes"]}>
            {REALM_ROWS.map((r) => (
              <Tr key={r.path}>
                <Td>{r.name}</Td>
                <Td>
                  <a
                    href={gnowebUrl(r.path)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--accent-cyan)]"
                  >
                    <MonoHash value={r.path} chars={30} />
                  </a>
                </Td>
                <Td className="text-[var(--muted)]">{r.note}</Td>
              </Tr>
            ))}
          </Table>
        </div>
      </Reveal>

      <div className="grid gap-6 lg:grid-cols-2">
        <Reveal>
          <div className="card p-6">
            <h2 className="font-medium">Request randomness</h2>
            <pre className="scrollbar-thin mono mt-3 overflow-x-auto rounded-lg bg-[var(--surface-raised)] p-4 text-[12.5px] leading-relaxed">
{`import "${REALMS.beacon}"

func Roll(cur realm) (id uint64, fulfillAt int64) {
    return beacon.Request(cross(cur))
}

func Claim(cur realm, id uint64) ([32]byte, bool) {
    beacon.Fulfill(cross(cur), id)
    return beacon.GetRandomness(id)
}`}
            </pre>
          </div>
        </Reveal>

        <Reveal delay={0.08}>
          <div className="card p-6">
            <h2 className="font-medium">Read a price feed</h2>
            <pre className="scrollbar-thin mono mt-3 overflow-x-auto rounded-lg bg-[var(--surface-raised)] p-4 text-[12.5px] leading-relaxed">
{`import "${REALMS.oracle}"

func Resolve(symbol string, strike int64) bool {
    feed, ok := oracle.GetPrice(symbol)
    if !ok {
        panic("no feed yet")
    }
    return feed.Price >= strike
}`}
            </pre>
          </div>
        </Reveal>

        <Reveal delay={0.16}>
          <div className="card p-6">
            <h2 className="font-medium">Self-report on the registry</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Needs your realm&apos;s path added via{" "}
              <code className="mono">AddRecorder</code> first — ask in the
              hackathon Discord or open an issue.
            </p>
            <pre className="scrollbar-thin mono mt-3 overflow-x-auto rounded-lg bg-[var(--surface-raised)] p-4 text-[12.5px] leading-relaxed">
{`import "${REALMS.registry}"

func AfterSettle(cur realm) {
    registry.Record(cross(cur), selfPkgPath, "oracle")
}`}
            </pre>
          </div>
        </Reveal>

        <Reveal delay={0.24}>
          <div className="card p-6">
            <h2 className="font-medium">Query from off-chain</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              This whole site reads the chain this way — a direct JSON-RPC
              POST, base64-encoded, no backend in between.
            </p>
            <pre className="scrollbar-thin mono mt-3 overflow-x-auto rounded-lg bg-[var(--surface-raised)] p-4 text-[11.5px] leading-relaxed">
{`curl -s ${ONYX_RPC} \\
  -H 'Content-Type: application/json' \\
  -d '{"jsonrpc":"2.0","id":1,
       "method":"abci_query",
       "params":{"path":"vm/qrender",
       "data":"<base64 of \\"${REALMS.oracle}:\\">"}}'`}
            </pre>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
