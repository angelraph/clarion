# Deploying Clarion

## Realms (Onyx testnet)

Requirements: `gno` and `gnokey` v1.8.0 on your `PATH` (or in `~/.gno/bin`), and a funded key in your gnokey keybase.

```sh
scripts/deploy-v6.sh             # current: beacon v6, oracle v4, settle v2, audit v2, then registry allowlist
scripts/deploy-v5.sh             # previous generation: beacon v5, oracle v3, settle, audit
scripts/deploy-v5.sh realms      # only the realms
scripts/deploy-v5.sh allowlist   # only the registry calls
```

`scripts/deploy.sh` deploys the first generation (shared packages, registry, beacon v1, oracle v1, demo realms). The realms the current ones import are already on Onyx, so you only need it for a fresh chain.

The deploy scripts ask for the key password once (it's never stored in the repo), or read it from `CLARION_KEY_PASS`. They take their settings from [`scripts/env.sh`](scripts/env.sh). Override any of them with environment variables:

| Variable | Default |
|---|---|
| `CLARION_KEY` | `clarion-deployer` |
| `CLARION_CHAINID` | `onyx-1` |
| `CLARION_REMOTE` | `https://rpc.onyx.testnets.gno.land:443` |
| `CLARION_ADDR` | `g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0` |

**Deploying under your own namespace:** change `CLARION_ADDR`, and also update every `gnomod.toml` module path and every `gno.land/...` import. They have to match exactly.

### Changing parameters

Beacon and oracle parameters (v5/v3 and later) change only through the timelock:

1. Call `ProposeParams` with the new values.
2. Wait 600 blocks (about 40 minutes on Onyx). Anyone can read the pending change with `GetParams`.
3. Call `ExecuteParams`. `CancelParams` drops a pending change.

## Website (Vercel)

The site lives in `web/` (Next.js 16). The Vercel project's Root Directory is set to `web`, so every push to `master` builds and deploys it.

To deploy by hand, run the CLI from the **repo root** (not from `web/`):

```sh
vercel deploy --prod --scope angelraphs-projects
```

Running it from `web/` would make Vercel look for `web/web`.

Local development:

```sh
cd web
npm install
npm run dev     # http://localhost:3000
```

## MCP server

See [mcp/README.md](mcp/README.md). It's read-only and needs no keys.

## Checks

```sh
scripts/run-checks.sh   # gno lint and gno test for every package and realm
cd mcp && npm test
cd web && npx eslint . && npm run build
```

`run-checks.sh` first downloads FairDrop's and Tavern21's realms from the Onyx RPC, because `r/clarion/audit` and `r/clarion/audit_v2` import their deployed code. CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs all three on every push and pull request.
