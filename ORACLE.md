# Oracle v3 and Settle: prices with skin in the game

Realms:

- `gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/oracle/v3` (source in [`r/clarion/oracle_v3`](r/clarion/oracle_v3))
- `gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/settle` (source in [`r/clarion/settle`](r/clarion/settle))

## The rules

| Rule | Value | Why |
|---|---|---|
| Anyone can attest by staking | `MinStake` 10 GNOT | No admin allowlist. |
| The realm stamps the block height | | Attesters can't backdate a sample. |
| Only fresh samples count | `FreshBlocks` 900 (about an hour on Onyx) | Old prices quietly drop out. |
| Quorum before anything is published | `Quorum` 3 | Below it, `GetPrice` returns `ok = false`. |
| Stake-weighted median | | Splitting stake across wallets gains nothing, and every extra wallet is one more thing to slash. |
| Slashing band | 10% from the median of the other fresh samples | Anyone can call `Slash` and keep half the liar's stake. |
| Slash delay | the full freshness window | Others get time to report a real move, so being early is never punished. |
| Unbonding | 2000 blocks | Longer than any slash window, so nobody can lie and run. |

`SecurityMargin(symbol)` publishes how much stake it would take to move each feed, and what a proven lie costs.

## The bug v3 fixes

Oracle v2 rejected any price more than 5% away from the current published one. A real 6% market move could never be accepted, so the feed would just freeze. v3 judges each sample against its peers, not against the last price, so once most of the stake reports a move, the price follows it. `TestBigMarketMoveIsNotStuck` pushes a 50% move through.

The median and deviation maths are overflow-safe. `TestMathIsOverflowSafe` checks them at the largest allowed price and stake.

## Reading a price

```go
import oracle "gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/oracle/v3"

price, attesters, ok := oracle.GetPrice("GNOT/USD") // ok is false below quorum
then, at, ok := oracle.GetPriceAt("GNOT/USD", 1710000) // the price as it stood at a past block, and when it was set
```

Prices use 8 decimals: `120_000_000` is $1.20.

## Settle: one call to resolve a market

```go
import "gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/settle"

// Did GNOT close above $1.20 at block 1,710,000?
yes, price, id := settle.Resolve(cross(cur), "GNOT/USD", 120_000_000, 1710000)
```

The first answer to a question is final and stored. Anyone can check it later in the Proof Room against the oracle's own history.

This hackathon had more than seven prediction markets, each with its own resolution logic. Settle is meant to be the five lines they don't have to write.

## Tests

- `r/clarion/oracle_v3`: 10 tests, covering the stake-weighted median, overflow, quorum and freshness, a big real move, slashing a liar, not slashing an early mover, unbonding, the timelock, the self-verifying page and `GetPriceAt`.
- `r/clarion/settle`: 2 tests (a resolution is final and verifiable; no price means no answer).

`TestGetPriceAtIgnoresLaterBlocks` covers an off-by-one that turned up while building Settle: `avl.ReverseIterate`'s end bound is inclusive.

## Current state

The realm is deployed with its parameters set through the timelock, but no live GNOT/USD feed is seeded yet. That needs three independent attesters with 10 GNOT each, and it's on the list in the [README](README.md#whats-next).
