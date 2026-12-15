# Clarion

**Randomness and prices for Gno.land that you can check yourself.**

Almost every interesting app on a chain needs something the chain can't make on its own: a random number nobody could rig, or a real-world price. Usually each project builds its own little version and asks users to trust it. Clarion tries to solve it once, properly, so other realms can just import it. Every result comes with its inputs, so anyone can redo the maths and see whether it holds up. That includes results from other teams' projects.

[**Live site**](https://clarion-ochre.vercel.app) · [**Demo video**](https://youtu.be/cOZoDU2F7sk) · [**Proof Room**](https://clarion-ochre.vercel.app/verify) · [Attack Lab](https://clarion-ochre.vercel.app/attack) · [Certified](https://clarion-ochre.vercel.app/certified) · [Build page](https://dorahacks.io/build/53637) · [Security notes](SECURITY.md)

[![Clarion landing page](media/landing.png)](https://clarion-ochre.vercel.app)

*The landing page. Every number on it is read live from the chain: the current realms from Gno.land mainnet, older history from the Onyx testnet.*

Built for the **Gnome Tavern** hackathon on Gno.land.

## At a glance

| | |
|---|---|
| **Network** | Gno.land mainnet (`gnoland-1`) for the current realms; older versions and the cross-project audits stay on the Onyx testnet (`onyx-1`) |
| **Namespace** | `gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/...` |
| **Current realms** | Beacon v6, Oracle v4, Settle v2, Audit v2, Registry |
| **Randomness** | Bonded commit-reveal where the bond always exceeds the value at stake and a withheld bond is burned, so withholding a reveal is a guaranteed loss |
| **Prices** | Permissionless staked attesters, stake-weighted median, quorum of 3, freshness window, slashing anyone can trigger (90% of a slash is burned) |
| **Cross-project audits** | FairDrop raffles and Tavern21 roulette rounds recomputed in the VM and in your browser: 7 of 7 audited rounds pass |
| **Verification** | Every result re-checkable in the browser, on its own gnoweb page, by another realm (`VerifyReceipt`) and by AI agents (MCP) |
| **Governance** | Parameter changes wait 600 blocks in public before they apply |
| **Tests** | 108 gno tests and 14 MCP tests, all passing, run by CI on every push |
| **License** | MIT |

## Contents

- [Check it before you read further](#check-it-before-you-read-further)
- [Product tour](#product-tour)
- [What's in it](#whats-in-it)
- [How it works](#how-it-works)
- [Using it from your realm](#using-it-from-your-realm)
- [Verification](#verification)
- [Build log](#build-log)
- [Quickstart](#quickstart)
- [Repository layout](#repository-layout)
- [Documentation](#documentation)
- [Credit where it's due](#credit-where-its-due)
- [What's next](#whats-next)
- [Risks](#risks)

## Check it before you read further

You don't have to take this README's word for anything. Open any of these and your browser pulls the raw inputs from Onyx and recomputes the result on your machine:

- A Clarion randomness result: https://clarion-ochre.vercel.app/verify/beacon/v5/1
- Another team's raffle (FairDrop): https://clarion-ochre.vercel.app/verify/fairdrop/1
- Another team's roulette spin (Tavern21): https://clarion-ochre.vercel.app/verify/tavern21/5

No wallet, no install, no gas. If the numbers didn't match, the page would say so.

## Product tour

**Proof Room.** Paste an ID and your browser redoes the maths: Clarion randomness, prices and market resolutions, plus FairDrop and Tavern21 results. Every check has a link that re-runs for whoever opens it.

![Proof Room verifying beacon request #1](media/proof-room.png)

**Attack Lab.** Try to bias a random number, move a price or tamper with a real result, and see what it costs you. Each outcome links to the Gno test proving the realm behaves the same way.

![Attack Lab](media/attack-lab.png)

**Clarion Certified.** Other teams' fair draws, audited twice: once in the Gno VM by `r/clarion/audit/v2`, and again in your browser as the page loads.

![Certified board](media/certified.png)

**Dashboard.** Live beacon requests with their security margin, oracle feeds, attesters, the adoption registry and copy-paste snippets for developers.

![Beacon dashboard](media/beacon.png)

## What's in it

| Piece | Path | What it does | Details |
|---|---|---|---|
| Beacon v6 | `.../clarion/beacon/v6` | Bonded commit-reveal randomness that refuses to be cheap to cheat | [BEACON.md](BEACON.md) |
| Oracle v4 | `.../clarion/oracle/v4` | Prices from staked attesters, with slashing anyone can trigger | [ORACLE.md](ORACLE.md) |
| Settle v2 | `.../clarion/settle/v2` | One call to resolve a prediction market YES/NO from the oracle's history | [ORACLE.md](ORACLE.md#settle-one-call-to-resolve-a-market) |
| Audit v2 | `.../clarion/audit/v2` | Recomputes other projects' fair draws inside the VM and records pass or fail | [CERTIFIED.md](CERTIFIED.md) |
| Registry | `.../clarion/registry` | Counts which realms actually use Clarion | |
| MCP server | `mcp/` | Lets AI agents verify a result before acting on it | [mcp/README.md](mcp/README.md) |
| Website | `web/` | Dashboard, Proof Room, Certified board, Attack Lab | [DEPLOY.md](DEPLOY.md#website-vercel) |

Older generations (`beacon/v1` to `v5`, `oracle` to `oracle/v3`, the first `settle` and `audit`) are still live on-chain because realms can't be removed. They're kept as history. New work should use the paths above.

## How it works

**Randomness.** Gno has no block hash and no `crypto/rand`, so the randomness has to come from people. A realm calls `Request(stakeAtRisk, minRevealers)`. Participants commit to a secret and bond more GNOT than the value at stake. They reveal, and the result is a hash of every secret. Anyone who commits and goes quiet has their bond burned, so a second wallet that did reveal can't win it back. The last revealer can always walk away, as in every commit-reveal design, but here walking away always costs more than the result could be worth. Each result shows its security margin. [More in BEACON.md](BEACON.md).

**Prices.** Anyone can attest by staking 10 GNOT. The realm stamps the block height, only samples from the last 900 blocks count, and nothing is published until 3 fresh attesters agree. The price is a stake-weighted median, so splitting stake across wallets gains nothing. A sample more than 10% from its peers can be slashed by anyone. The liar loses half their stake; the reporter keeps a tenth of that and the rest is burned, so reporting yourself doesn't pay. Samples are judged against their peers, not the last price, so a real market move can't freeze the feed. [More in ORACLE.md](ORACLE.md).

**Audits.** `r/clarion/audit/v2` imports FairDrop's and Tavern21's deployed code and re-runs their draws in the VM with each project's own published rules. A project stays Certified only while every audited round passes. [More in CERTIFIED.md](CERTIFIED.md).

**Agents.** The MCP server's three read-only tools, `verify_randomness`, `get_verified_price` and `verify_settlement`, recompute a result locally and return `verified`, `safe_to_act` and the steps. An agent about to pay out a raffle can check the number first. [More in mcp/README.md](mcp/README.md).

## Using it from your realm

```go
import beacon "gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/beacon/v6"

// 3 GNOT rides on this roll; ask for at least 2 revealers.
id, _, _ := beacon.Request(cross(cur), 3_000_000, 2)
// ...later, once it's fulfilled:
seed, ok := beacon.GetRandomness(id)
```

```go
import oracle "gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/oracle/v4"

price, attesters, ok := oracle.GetPrice("GNOT/USD") // ok is false below quorum
```

```go
import settle "gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/settle/v2"

// Did GNOT close above $1.20 at block 1,710,000?
yes, price, id := settle.Resolve(cross(cur), "GNOT/USD", 120_000_000, 1710000)
```

There's no SDK, no relayer and no API key. Reads are free.

## Verification

| Check | Result |
|---|---|
| Gno tests | 108 pass across every package and realm: beacon v6 14, oracle v4 12, audit v2 8, settle v2 2, plus the shared packages and earlier versions |
| Gno lint | clean on every package and realm |
| MCP server | 14 / 14 pass |
| Web app | eslint and TypeScript clean, production build passes |
| CI | all of the above on every push and pull request ([workflow](.github/workflows/ci.yml)) |
| First live v5 round | request #1: two wallets bonded and revealed, fulfilled at block 1704174, recomputed byte for byte in the browser, `Recheck` on-chain, `Audit("clarion-beacon", 1)` passed |
| Cross-project audits | FairDrop 2 / 2 and Tavern21 5 / 5 rounds pass, in the VM and in the browser |
| Hostile review | four findings on Dec 8 (withheld bonds recycled to a sybil revealer, self-slashing, stale `GetPriceAt` history, `minRevealers` of 1), fixed in beacon v6 and oracle v4 and deployed the same day ([SECURITY.md](SECURITY.md)) |
| Real-chain bugs | four found on Onyx that local tests missed, all fixed and written up in [SECURITY.md](SECURITY.md#bugs-that-only-a-real-chain-caught) |

This is an internal review, not a professional third-party audit.

## Build log

| Date | Milestone |
|---|---|
| 2026-11-30 | First beacon and oracle realms, shared packages and tests |
| 2026-12-01 | Deployed to Onyx; dashboard and landing page |
| 2026-12-02 | Renamed from Clearcast to Clarion |
| 2026-12-04 | New deployer wallet; two bonded-pool bugs found on the real chain and fixed |
| 2026-12-05 | Proof Room: client-side verification of beacon and oracle results |
| 2026-12-08 | Beacon v5, oracle v3, Settle, Audit, Attack Lab, Certified and the MCP server deployed; first live v5 round; site redesign; CI |
| 2026-12-08 | Hostile-judge review; beacon v6, oracle v4, Settle v2 and Audit v2 deployed with the fixes |
| 2026-12-15 | On mainnet: beacon v6, oracle v4, Settle v2 and both demos passed package review; first mainnet rounds, a GNOT/USD price from 3 staked attesters and a settled market |

## Quickstart

Requirements: `gno` v1.8.0 and Node 24+.

```sh
git clone https://github.com/angelraph/clarion.git
cd clarion

scripts/run-checks.sh                 # gno lint + tests for every package and realm
cd mcp && npm test && cd ..           # MCP server
cd web && npm install && npm run dev  # site at http://localhost:3000
```

Read a result straight from the chain, no tools needed beyond `curl`:

```sh
curl -s https://rpc.onyx.testnets.gno.land:443 -d '{"jsonrpc":"2.0","id":1,"method":"abci_query","params":{"path":"vm/qeval","data":"'$(printf 'gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/beacon/v5.GetRequest(1)' | base64 -w0)'"}}' \
  | jq -r .result.response.ResponseBase.Data | base64 -d
# ("1704045|1704105|1704165||fulfilled|bef7f47d…eb552|0|1000000|2|2|2|1000000|1" string)
```

Deploying the realms and the site is covered in [DEPLOY.md](DEPLOY.md).

## Repository layout

```
p/clarion/          pure, stateless packages (beacon maths, feed maths, shared types)
r/clarion/
  beacon_v6/        current beacon (beacon, beacon_v2..v5 kept as history)
  oracle_v4/        current oracle (oracle, oracle_v2, oracle_v3 kept as history)
  settle_v2/        prediction-market resolution (settle kept as history)
  audit_v2/         cross-project fairness auditor (audit kept as history)
  registry/         adoption counter
  demo/             example consumer realms (dice, resolver)
mcp/                MCP server for AI agents
web/                Next.js site: landing, dashboard, Proof Room, Attack Lab, Certified
scripts/            deploy scripts (password from CLARION_KEY_PASS) and run-checks.sh
media/              screenshots used in the docs
.github/workflows/  CI
```

## Documentation

| Document | Contents |
|---|---|
| [BEACON.md](BEACON.md) | Beacon v6: how a round works, why withholding never pays, every call, the first real round |
| [ORACLE.md](ORACLE.md) | Oracle v4 rules, what the review changed, the frozen-feed fix, reading prices, and Settle |
| [CERTIFIED.md](CERTIFIED.md) | The Proof Room, the on-chain auditor, the Certified board and the Attack Lab |
| [SECURITY.md](SECURITY.md) | Threat model, each defence with its test, bugs a real chain caught, reporting |
| [DEPLOY.md](DEPLOY.md) | Deploying the realms and the site, changing parameters, running the checks |
| [SUBMISSION.md](SUBMISSION.md) | The Gnome Tavern hackathon submission text |
| [mcp/README.md](mcp/README.md) | Setting up the MCP server for an AI agent |

## Credit where it's due

- **Tavern21** ([github.com/Syntessa/tavern-21](https://github.com/Syntessa/tavern-21)) shipped roulette and blackjack with a reusable fairness package and browser-verifiable proofs. Its published scheme is what makes Clarion's Tavern21 audit possible.
- **FairDrop** ([github.com/dorithesky/gno-fairdrop](https://github.com/dorithesky/gno-fairdrop)) built a commit-reveal raffle engine as an importable package, with an offline re-verifier. The same goes for its audit.
- **Prism** did careful work on freshness windows and overflow-safe medians in its price feed. Clarion's oracle took that bar seriously.
- **gnorkle** (`p/demo/gnorkle` in gnolang/gno) is the official oracle framework. It needs you to run your own off-chain agent. Clarion is a different trade-off: fully on-chain and ready to call today.

## What's next

- Get other hackathon projects settling on Settle and audited on Certified. Every adopter shows up in the registry.
- Seed a live GNOT/USD feed on oracle v4 with independent attesters.
- Look at a VDF or a validator-level commitment as a stronger baseline than participant randomness, if Gno ever exposes a primitive for it.
- Move parameter proposals from a single admin to GovDAO-style voting, keeping the timelock.

## Risks

The current realms run on Gno.land mainnet with real GNOT; older versions and the audits run on the Onyx testnet, where test GNOT has no value and the chain can reset. All randomness comes from bonded participants, so if every joiner in a round colludes they control the result, and anyone holding more oracle stake than every honest attester combined can move a price. The security margin on each result and feed says what that would cost. The admin can propose parameter changes, but only through a 600-block public timelock. Nothing here is financial advice.

## License

[MIT](LICENSE)
