import { REALMS, gnowebUrl } from "@/lib/config";
import { LIVE_RPC } from "@/lib/gno";
import { SectionHeading, Table, Tr, Td, MonoHash } from "@/components/ui";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Developer Hub — Clarion" };

const REALM_ROWS = [
  { name: "Beacon v6", path: REALMS.beaconV6, note: "Bonded randomness: Request / Join / Reveal / Fulfill / GetRandomness. Withheld bonds are burned" },
  { name: "Oracle v4", path: REALMS.oracleV4, note: "Staked prices: Stake / Submit / GetPrice / GetPriceAt / Slash. 90% of a slash is burned" },
  { name: "Settle v2", path: REALMS.settleV2, note: "YES/NO for markets: Resolve(symbol, threshold, closeHeight), reads oracle v4" },
  { name: "Audit v2", path: REALMS.auditV2, note: "Fairness auditor: Audit(target, round) / Certified" },
  { name: "Registry", path: REALMS.registry, note: "Adoption leaderboard" },
  { name: "Beacon v5 (history)", path: REALMS.beaconV5, note: "Previous generation; holds the first real round, request #1" },
  { name: "Oracle v3 (history)", path: REALMS.oracleV3, note: "Previous generation, still readable" },
  { name: "Beacon v4 (history)", path: REALMS.beacon, note: "Earlier generation, still readable" },
  { name: "Oracle v2 (history)", path: REALMS.oracle, note: "Earlier generation, still readable" },
  { name: "Demo: Dice", path: REALMS.dice, note: "Example consumer realm" },
  { name: "Demo: Resolver", path: REALMS.resolver, note: "Example consumer realm" },
];

export default function DevelopersPage() {
  return (
    <div className="max-w-6xl px-8 py-10">
      <SectionHeading
        eyebrow="Build on Clarion"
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
{`import beacon "${REALMS.beaconV6}"

// stakeAtRisk: what a cheater could win from this roll.
// The beacon won't fulfill until bonds outweigh it.
func Roll(cur realm) uint64 {
    id, _, _ := beacon.Request(cross(cur), 3_000_000, 2)
    return id
}

func Claim(id uint64) ([32]byte, bool) {
    return beacon.GetRandomness(id)
}`}
            </pre>
          </div>
        </Reveal>

        <Reveal delay={0.08}>
          <div className="card p-6">
            <h2 className="font-medium">Read a price feed</h2>
            <pre className="scrollbar-thin mono mt-3 overflow-x-auto rounded-lg bg-[var(--surface-raised)] p-4 text-[12.5px] leading-relaxed">
{`import oracle "${REALMS.oracleV4}"

// ok is false below quorum or if every sample is stale.
func Above(symbol string, strike int64) bool {
    price, _, ok := oracle.GetPrice(symbol)
    if !ok {
        panic("no fresh price yet")
    }
    return price >= strike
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
{`curl -s ${LIVE_RPC} \\
  -H 'Content-Type: application/json' \\
  -d '{"jsonrpc":"2.0","id":1,
       "method":"abci_query",
       "params":{"path":"vm/qrender",
       "data":"<base64 of \\"${REALMS.beaconV6}:\\">"}}'`}
            </pre>
          </div>
        </Reveal>
        <Reveal>
          <div className="card p-6">
            <h2 className="font-medium">Settle a prediction market</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              The first answer for a question is final and anyone can re-check it in the Proof Room.
            </p>
            <pre className="scrollbar-thin mono mt-3 overflow-x-auto rounded-lg bg-[var(--surface-raised)] p-4 text-[12.5px] leading-relaxed">
{`import settle "${REALMS.settleV2}"

func Close(cur realm) bool {
    yes, _, _ := settle.Resolve(cross(cur),
        "GNOT/USD", 120_000_000, 1710000)
    return yes
}`}
            </pre>
          </div>
        </Reveal>

        <Reveal delay={0.08}>
          <div className="card p-6">
            <h2 className="font-medium">Let an AI agent check results</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              The <code className="mono">mcp/</code> folder is a zero-dependency MCP server with three read-only tools:
              verify_randomness, get_verified_price and verify_settlement. No keys needed.
            </p>
            <pre className="scrollbar-thin mono mt-3 overflow-x-auto rounded-lg bg-[var(--surface-raised)] p-4 text-[12.5px] leading-relaxed">
{`{
  "mcpServers": {
    "clarion": {
      "command": "node",
      "args": ["clarion/mcp/src/index.mjs"]
    }
  }
}`}
            </pre>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
