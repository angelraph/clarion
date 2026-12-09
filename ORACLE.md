# Oracle v4 and Settle v2: prices with skin in the game

Realms:

- `gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/oracle/v4` (source in [`r/clarion/oracle_v4`](r/clarion/oracle_v4))
- `gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/settle/v2` (source in [`r/clarion/settle_v2`](r/clarion/settle_v2))

## The rules

| Rule | Value | Why |
|---|---|---|
| Anyone can attest by staking | `MinStake` 10 GNOT | No admin allowlist. |
| The realm stamps the block height | | Attesters can't backdate a sample. |
| Only fresh samples count | `FreshBlocks` 900 (about an hour on Onyx) | Old prices quietly drop out. |
| Quorum before anything is published | `Quorum` 3 | Below it, `GetPrice` returns `ok = false`. |
| Stake-weighted median | | Splitting stake across wallets gains nothing, and every extra wallet is one more thing to slash. |
| Slashing band | 10% from the median of the other fresh samples | Anyone can call `Slash`. The liar loses half their stake (`SlashBps` 5000). The reporter keeps a tenth of that and the rest is burned. |
| Slash delay | the full freshness window | Others get time to report a real move, so being early is never punished. |
| Unbonding | 2000 blocks | Longer than any slash window, so nobody can lie and run. |

`SecurityMargin(symbol)` publishes how much stake it would take to move each feed, and what a proven lie costs. `Burned()` shows the total burned from slashes.

## What v4 changed

The hostile review on Dec 8 found two problems in oracle v3 (details in [SECURITY.md](SECURITY.md)):

- **Self-slashing.** v3 paid the whole slashed amount to whoever reported it. A liar could report themselves from a second wallet and get it all back, so a lie cost nothing. v4 pays the reporter 10% of the slash and burns the rest, so the liar loses at least 90% of the penalty even when reporting themselves. `TestSelfSlashStillCostsTheLiar` checks it.
- **Stale history.** `GetPriceAt` returned the snapshot taken at the last submission, even if the samples behind it had gone stale long before. v4 stores the age of the oldest sample with each snapshot and refuses to answer when it's past the freshness window. `TestGetPriceAtRejectsStaleSamplesBehindASnapshot` checks it. Settle relies on `GetPriceAt`, so this matters for every market.

## The bug v3 fixed

Oracle v2 rejected any price more than 5% away from the current published one. A real 6% market move could never be accepted, so the feed would just freeze. Since v3 each sample is judged against its peers, not against the last price, so once most of the stake reports a move, the price follows it. `TestBigMarketMoveIsNotStuck` pushes a 50% move through.

The median and deviation maths are overflow-safe. `TestMathIsOverflowSafe` checks them at the largest allowed price and stake.

## Reading a price

```go
import oracle "gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/oracle/v4"

price, attesters, ok := oracle.GetPrice("GNOT/USD") // ok is false below quorum
then, at, ok := oracle.GetPriceAt("GNOT/USD", 1710000) // the price as it stood at a past block, and when it was set
```

Prices use 8 decimals: `120_000_000` is $1.20.

## Settle: one call to resolve a market

```go
import settle "gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/settle/v2"

// Did GNOT close above $1.20 at block 1,710,000?
yes, price, id := settle.Resolve(cross(cur), "GNOT/USD", 120_000_000, 1710000)
```

The first answer to a question is final and stored. Anyone can check it later in the Proof Room against the oracle's own history. Settle v2 is the same code as Settle, pointed at oracle v4.

This hackathon had more than seven prediction markets, each with its own resolution logic. Settle is meant to be the five lines they don't have to write.

## Tests

- `r/clarion/oracle_v4`: 12 tests, covering the stake-weighted median, overflow, quorum and freshness, a big real move, slashing a liar, self-slashing, stale history behind a snapshot, not slashing an early mover, unbonding, the timelock, the self-verifying page and `GetPriceAt`.
- `r/clarion/settle_v2`: 2 tests (a resolution is final and verifiable; no price means no answer).

`TestGetPriceAtIgnoresLaterBlocks` covers an off-by-one that turned up while building Settle: `avl.ReverseIterate`'s end bound is inclusive.

## Current state

Oracle v3 has a live GNOT/USD feed: three attesters with 10 GNOT staked each. Oracle v4 and Settle v2 are deployed but have no feed of their own yet. Until v4 reaches a quorum for a symbol, the Proof Room and the MCP server check v3's feed instead and say so (write `v4/GNOT/USD` to check v4 only). `scripts/live-v6.sh` can seed a demo feed on v4 from the project's own three test wallets (see [DEPLOY.md](DEPLOY.md#live-activity-on-v6)). That shows the mechanics working end to end. It isn't three independent attesters, since one person controls all three wallets.
