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

### Mainnet

The hackathon requires the build on Gno.land mainnet (`gnoland-1`), deployed by the same key as on testnet. `scripts/deploy-mainnet.sh` deploys the current generation at the same paths as on testnet, so the code on mainnet is exactly what was tested here:

```sh
scripts/deploy-mainnet.sh check      # no password: balance and what's already on mainnet
scripts/deploy-mainnet.sh simulate   # signs and simulates each deploy, sends nothing
scripts/deploy-mainnet.sh            # deploys what's missing, then the registry allowlist
scripts/deploy-mainnet.sh allowlist  # the registry allowlist, once the registry is enabled
scripts/deploy-mainnet.sh demos      # the dice (demo/dice/v5) and market (demo/resolver/v2) demos
scripts/deploy-mainnet.sh audit      # audit v2, once FairDrop and Tavern21 are on mainnet
```

Mainnet paths are permanent, so anything already there is skipped. Mainnet reviews every new package before enabling it (status at https://gpas.gno.land): a deploy that says `OK!` only queues the package, so don't rerun the full deploy while packages are pending. The storage deposit (100 ugnot per byte of code and state, capped at 20 GNOT per package by `-max-deposit`) is charged when a package is enabled, so keep that much in the deployer key until review is done.

Audit v2 imports FairDrop's and Tavern21's realms, which aren't on mainnet yet, so it waits for them. Until then the Certified board keeps reading audit v2 on testnet, where those realms live; on mainnet, beacon v6 and settle v2 re-verify themselves (`Recheck`, `Verify`, and the self-checking `Render`).

The two demos on mainnet are new versions of the testnet ones, pointed at the current generation: `demo/dice/v5` opens beacon v6 requests and `demo/resolver/v2` settles markets through settle v2. Each is credited in the registry as a Clarion consumer when it is used.

### Live activity on mainnet

```sh
scripts/live-mainnet.sh check   # no password, no transactions: realms, keys, balances, real price
scripts/live-mainnet.sh         # the full run, about 45 minutes, once beacon v6, oracle v4 and settle v2 are enabled
```

With real GNOT, it funds alice and bob from the deployer, rolls the dice demo (a beacon v6 round alice and the deployer reveal), runs a second round where bob stays silent and his 1 GNOT bond is burned, and has bob recheck the first round on-chain. Oracle v4's default stake is 10 GNOT per attester, more than the deployer key holds for three, so the script proposes 5 GNOT through the oracle's own timelock, waits the 600 blocks, and applies it. Then the three wallets stake, report the real GNOT/USD price from CoinGecko, and the market demo settles "GNOT/USD >= 0.03" through settle v2. Steps run one by one too (`fund`, `propose`, `open`, `join`, `reveal`, `fulfill`, `execute`, `feed`, `market`, `show`); state is kept in `.live-mainnet/`. Stakes come back after `Unbond` and the unbond wait; only bob's bond is burned.

The site and the MCP server read the current generation from mainnet when `NEXT_PUBLIC_CLARION_NETWORK=mainnet` (site) or `CLARION_NETWORK=mainnet` (MCP) is set, or once the default in `web/lib/config.ts` and `mcp/src/clarion.mjs` says so. Older generations and other teams' realms only exist on testnet and are always read there.

### Live activity on v6

```sh
scripts/live-v6.sh check   # no password, no transactions: keys, balances, commit maths
scripts/live-v6.sh         # the full run, about 10 minutes
```

It uses the `clarion-deployer`, `clarion-alice` and `clarion-bob` keys (one shared password) to run two beacon v6 rounds: an honest one, and one where bob joins and stays silent so his bond is burned. Then it stakes the three wallets on oracle v4 as a demo GNOT/USD feed, resolves a Settle v2 market from it, and runs audit v2 over both rounds, the resolution, FairDrop and Tavern21. If it stops halfway, run the remaining steps by name (`open`, `join`, `reveal`, `fulfill`, `feed`, `settle`, `audit`, `show`); state is kept in `.live-v6/`.

The demo feed comes from three wallets one person controls, so it shows the mechanics, not independent price discovery.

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
