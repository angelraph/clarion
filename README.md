# Clarion

**Randomness and prices for Gno.land that you can check yourself.**

Almost every interesting app on a chain needs something the chain can't make on its own: a random number nobody could rig, or a real-world price. Usually each project builds its own little version and asks users to trust it. Clarion tries to solve it once, properly, so other realms can just import it. Every result comes with its inputs, so anyone can redo the math and see whether it holds up.

- **Live site:** https://clarion-ochre.vercel.app
- **Demo video:** https://youtu.be/cOZoDU2F7sk
- **Hackathon build page:** https://dorahacks.io/build/53637
- **Network:** Gno.land Onyx testnet (`onyx-1`)
- **Namespace:** `gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/...`

[![Clarion landing page](media/landing.png)](https://clarion-ochre.vercel.app)

## Check it before you read further

You don't have to take this README's word for anything. Open any of these and your browser pulls the raw inputs from Onyx and recomputes the result on your machine:

- A Clarion randomness result: https://clarion-ochre.vercel.app/verify/beacon/1
- Another team's raffle (FairDrop): https://clarion-ochre.vercel.app/verify/fairdrop/1
- Another team's roulette spin (Tavern21): https://clarion-ochre.vercel.app/verify/tavern21/5

No wallet, no install, no gas. If the numbers didn't match, the page would say so.

## What's in it

| Piece | Path | What it does |
|---|---|---|
| Beacon v5 | `r/clarion/beacon_v5` → `.../clarion/beacon/v5` | Bonded commit-reveal randomness that refuses to be cheap to cheat |
| Oracle v3 | `r/clarion/oracle_v3` → `.../clarion/oracle/v3` | Prices from staked attesters, with slashing anyone can trigger |
| Settle | `r/clarion/settle` → `.../clarion/settle` | One call to resolve a prediction market YES/NO from the oracle's history |
| Audit | `r/clarion/audit` → `.../clarion/audit` | Recomputes other projects' fair draws inside the VM and records pass/fail |
| Registry | `r/clarion/registry` → `.../clarion/registry` | Counts which realms actually use Clarion |
| MCP server | `mcp/` | Lets AI agents verify a result before acting on it |
| Website | `web/` | Dashboard, Proof Room, Certified board, Attack Lab |

Older generations (`beacon/v1`–`v4`, `oracle`, `oracle/v2`) are still live on-chain because realms can't be un-deployed. The site still shows v4 as history, but new work should use the paths above.

## The beacon: randomness that's expensive to bias

Gno is deliberately deterministic. There's no block hash, no `crypto/rand`, nothing secret to pull from. So the randomness has to come from people.

1. A realm calls `Request(stakeAtRisk, minRevealers)`. `stakeAtRisk` is how much value depends on the result, like the pot of a game.
2. During the commit phase, participants call `Join` with a hash of a secret, and bond GNOT behind it. The bond has to be **more than `stakeAtRisk`**, and at least `MinBond` (1 GNOT).
3. During the reveal phase, they reveal their secrets.
4. After that, anyone calls `Fulfill`. The result is `sha256` over the domain string `clarion-v5|<id>` and every revealed secret, in address order, with length prefixes. If fewer than `minRevealers` showed up, the request fails cleanly instead of publishing a weak result.

Anyone who commits and then goes quiet loses their bond to the people who revealed. That's the core idea: commit-reveal always lets the last revealer walk away if they don't like the outcome, and every project in this space admits it. Clarion doesn't just admit it, it prices it. Walking away always costs more than the result could be worth, so it never pays. Each result shows its security margin, the cheapest attack cost next to the value at stake.

A few more things:

- `Recheck(id)` lets anyone ask the realm to re-verify a result on-chain, and it keeps a public count.
- `VerifyReceipt(id, result)` lets another realm check a Clarion result inside its own code.
- `GetRequest` and `GetReveals` return everything needed to recompute a result off-chain.
- Phase lengths, minimum revealers and minimum bond can only change through a public timelock: `ProposeParams`, then 600 blocks of waiting, then `ExecuteParams`. The admin can't change the rules mid-game.

**The first real round on v5** ran on Dec 8, 2026: request #1, opened at block 1704045. Two separate wallets each bonded 1 GNOT, both revealed, it was fulfilled at block 1704174, and one of the wallets then re-checked it on-chain with `Recheck`. The browser recomputed it byte for byte, and `audit.Audit("clarion-beacon", 1)` passed in the VM.

## The oracle: prices with skin in the game

- **Anyone can attest** by staking at least `MinStake` (10 GNOT). No admin allowlist.
- **The realm stamps the block height** on every sample. Attesters can't backdate anything.
- **Fresh samples only.** A sample older than `FreshBlocks` (900, about an hour on Onyx) doesn't count.
- **Quorum first.** No price is published until at least `Quorum` (3) fresh attesters agree. Below that, `GetPrice` returns `ok = false`.
- **Stake-weighted median.** Splitting stake across many wallets gains nothing, and every extra wallet is one more thing that can be slashed.
- **Slashing anyone can trigger.** If a sample ends up more than 10% from the stake-weighted median of its peers, anyone can call `Slash` and keep half the liar's stake. Slashing only opens after the whole freshness window has passed, so the other attesters had time to report a real market move. Being early on a real move is never punished.
- **History.** `GetPriceAt(symbol, height)` returns the price as it stood at any past block, which is what Settle uses.
- `SecurityMargin(symbol)` publishes how much stake it would take to move each feed, and how much a proven lie costs.
- Unbonding takes 2000 blocks, longer than any slashing window, so nobody can lie and run.

The old oracle rejected any price more than 5% away from the current one. That meant a real 6% market move could freeze the feed forever. v3 fixes it by judging each sample against its peers, not against the last published price.

## Settle: resolving prediction markets

```go
import "gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/settle"

// Did GNOT close above $1.20 at block 1,710,000?
yes, price, id := settle.Resolve(cross(cur), "GNOT/USD", 120_000_000, 1710000)
```

The first answer for a question is final and stored. Anyone can verify it later in the Proof Room against the oracle's own history. There were more than seven prediction markets in this hackathon, each with its own resolution logic. This is meant to be the five lines they don't have to write.

## Audit and Clarion Certified

`r/clarion/audit` imports FairDrop's and Tavern21's deployed code from Onyx and re-runs their draws inside the Gno VM, using each project's own published rules:

```
Audit("fairdrop", 1)        → pass: 3 seals, seed and 3 winner(s) recomputed
Audit("tavern21", 5)        → pass
Audit("clarion-beacon", 1)  → pass: result recomputed from its reveals
```

Each verdict is stored with the block and who asked. A project stays Certified only while every audited round passes. The site's Certified page does the same check in your browser as the page loads, so you get two independent checks: one in the VM, one on your machine.

## Attack Lab

https://clarion-ochre.vercel.app/attack

This page is for trying to cheat. Withhold a reveal, collude with other joiners, split stake into sybil wallets, push a fake price, or tamper with a real FairDrop or Tavern21 result. The first two panels run Clarion's exact rules in the browser, and each outcome links to the Gno test that proves the realm does the same. The third panel is fully live against chain data.

## MCP server: agents check, they don't trust

`mcp/` is a zero-dependency MCP server with three read-only tools:

- `verify_randomness`
- `get_verified_price`
- `verify_settlement`

Each one pulls the raw inputs from Onyx, recomputes the result locally, and returns `verified`, `safe_to_act`, and a step-by-step explanation. An agent about to pay out a raffle or settle a bet can check the number first. It never asks for keys. See [mcp/README.md](mcp/README.md) for setup.

## Using it from your realm

```go
import beacon "gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/beacon/v5"

// 3 GNOT rides on this roll; ask for at least 2 revealers.
id, _, _ := beacon.Request(cross(cur), 3_000_000, 2)
// ...later, once it's fulfilled:
seed, ok := beacon.GetRandomness(id)
```

```go
import oracle "gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/oracle/v3"

price, attesters, ok := oracle.GetPrice("GNOT/USD") // ok is false below quorum
```

There's no SDK, no relayer and no API key. Reads are free.

## The honest threat model

These are stated up front so nobody has to dig for them:

- **No chain entropy.** All unpredictability comes from the bonded participants. A request needs at least two revealers, and a single participant could pick their own result. Bigger `minRevealers` means more people would have to collude.
- **Collusion is expensive, not impossible.** If every joiner in a round colludes, they control the result. If an attacker holds more oracle stake than every honest attester combined, they can move the price. The security margin on every result and feed tells you exactly what that would cost.
- **The admin can still propose parameter changes**, but only through the 600-block public timelock, so everyone sees them coming.
- **Testnet.** Onyx test GNOT has no value and the chain can reset.

## Credit where it's due

- **Tavern21** (github.com/Syntessa/tavern-21) shipped roulette and blackjack with a reusable fairness package and browser-verifiable proofs. It's a polished project, and its published scheme is what makes Clarion's Tavern21 audit possible.
- **FairDrop** (github.com/dorithesky/gno-fairdrop) built a commit-reveal raffle engine as an importable package, with an offline re-verifier. The same goes for its audit.
- **Prism** did careful work on freshness windows and overflow-safe medians in its price feed. Clarion's oracle v3 took that bar seriously.
- **gnorkle** (`p/demo/gnorkle` in gnolang/gno) is the official oracle framework. It needs you to run your own off-chain agent, and nothing built on it for prices or randomness was live. Clarion is a different trade-off: fully on-chain, ready to call today.

## Bugs that only a real chain caught

Local tests passing and a real chain agreeing are two different claims. These turned up on Onyx, and they're why some paths have version numbers:

1. **A payment has to be "observed", not just read.** Calling `GetCoin` on a `BankerTypeOriginSend` banker shows how much was sent. The chain's stranded-funds guard only clears once something calls `SendCoins` on that banker, though. Every real bonded join reverted until the realm started doing a tiny self-transfer. (Fixed in beacon v3, kept in v5's `takeDeposit`.)
2. **`GetCoin` returns the realm's whole balance, not this message's deposit.** A second joiner would have been credited with the first joiner's bond. The realms now track an `escrowed` baseline. Any contract bonding funds through this banker type on this version of gno.land needs the same fix.
3. **`GetPriceAt` was off by one block.** `avl.ReverseIterate`'s end bound is inclusive, so asking for the price "at block N" could pick up a sample from block N+1. Caught while testing Settle, fixed before deploy, and covered by `TestGetPriceAtIgnoresLaterBlocks`.
4. **5-block phases were too short.** Onyx averages about 3.9 seconds a block, so a 5-block commit window closed before a second wallet could join. The timelock was used for exactly what it's for: v5's phases went to 60 blocks through `ProposeParams` and `ExecuteParams`.

## Repo layout

```
p/clarion/        pure, stateless packages (beacon math, feed math, shared types)
r/clarion/
  beacon_v5/      current beacon (+ beacon, beacon_v2..v4 kept as history)
  oracle_v3/      current oracle (+ oracle, oracle_v2 kept as history)
  settle/         prediction-market resolution
  audit/          cross-project fairness auditor
  registry/       adoption counter
  demo/           example consumer realms (dice, resolver)
mcp/              MCP server for AI agents
web/              Next.js site
scripts/          deploy scripts (password from CLARION_KEY_PASS) and run-checks.sh
media/            screenshots used in the docs
```

## Running the checks

```
scripts/run-checks.sh   # gno lint + gno test for every package and realm
cd mcp && npm test      # MCP server tests
cd web && npm run build
```

72 gno tests and 11 MCP tests, all passing, and CI runs them on every push. Beacon v5 has 13, oracle v3 has 10, audit has 8 and settle has 2.

## Documentation

| Document | Contents |
|---|---|
| [BEACON.md](BEACON.md) | Beacon v5: how a round works, why withholding never pays, the first real round |
| [ORACLE.md](ORACLE.md) | Oracle v3 rules, the frozen-feed fix, and Settle |
| [CERTIFIED.md](CERTIFIED.md) | Proof Room, the on-chain auditor, the Certified board, Attack Lab |
| [SECURITY.md](SECURITY.md) | Threat model, defences with their tests, bugs a real chain caught |
| [DEPLOY.md](DEPLOY.md) | Deploying the realms and the site, changing parameters, running checks |
| [mcp/README.md](mcp/README.md) | Setting up the MCP server |

## License

[MIT](LICENSE)

## What's next

- Get other hackathon projects settling on Settle and audited on Certified. Every adopter shows up in the registry.
- Seed a live GNOT/USD feed on oracle v3 with independent attesters.
- Look at a VDF or a validator-level commitment as a stronger baseline than participant randomness, if Gno ever exposes a primitive for it.
- Move parameter proposals from a single admin to GovDAO-style voting, keeping the timelock.
