# Clarion MCP server

An MCP server that lets AI agents check Clarion results before acting on them.

If an agent is about to pay out a raffle, settle a bet, or trade on a price, it shouldn't have to take anyone's word for the number. Not mine, not the oracle's, not the website's. So these tools don't just look up a value. They pull the raw inputs from the chain, redo the math on your machine, and tell the agent whether the result holds up.

## Tools

| tool | what it checks |
|---|---|
| `verify_randomness` | Fetches the revealed secrets for a beacon request, recomputes the sha256 result locally, and compares it with the stored one. It also checks that cheating would have cost more than the value at stake. IDs default to beacon v6; write `v5/1` for the previous generation (a plain ID missing on v6 is looked up on v5). |
| `get_verified_price` | Fetches every fresh attester sample and its stake, recomputes the stake-weighted median, and compares it with the published price. If there's no fresh quorum, there's no price. |
| `verify_settlement` | Checks a Settle YES/NO answer against the oracle's own price history at the market's close block. |

Every answer includes `verified`, `safe_to_act`, and a `how` list explaining each step, so the agent can tell the user exactly why it did or didn't act.

## Run it

You need Node 18 or newer. There are no dependencies to install.

```
node src/index.mjs
```

Claude Desktop / Claude Code config:

```json
{
  "mcpServers": {
    "clarion": { "command": "node", "args": ["/path/to/clarion/mcp/src/index.mjs"] }
  }
}
```

Optional environment variables:

- `CLARION_NETWORK`: `mainnet` or `testnet`. On `mainnet`, beacon v6, oracle v4 and settle v2 are read from Gno.land mainnet (gnoland-1). Older generations (`v5/…`, the oracle v3 fallback) only exist on the Onyx testnet and are always read there.
- `CLARION_RPC`: comma-separated RPC endpoints, tried in order. Overrides the routing above and sends every query there.
- `CLARION_BEACON`, `CLARION_ORACLE`, `CLARION_SETTLE`: override the realm paths (defaults: beacon v6, oracle v4, settle v2).

It's read-only. It never asks for keys and never signs anything.

## Tests

```
npm test
```

The hash test uses a vector produced by Clarion's Gno `Combine`, so the local math is checked against the on-chain implementation rather than against itself.
