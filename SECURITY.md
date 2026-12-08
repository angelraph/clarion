# Security notes

This is an internal review, not a professional third-party audit. It lists the trust assumptions, what each realm defends against, the bugs a real chain caught, and how to report a problem.

## Reporting a problem

Open an issue on [github.com/angelraph/clarion](https://github.com/angelraph/clarion/issues). Everything is on the Onyx testnet, so there's no real value at risk, and public reports are fine.

## Threat model

Stated up front so nobody has to dig for them:

- **No chain entropy.** Gno exposes no block hash or randomness source. All unpredictability in the beacon comes from the bonded participants. A request needs at least two revealers, since a single participant could choose their own result. A larger `minRevealers` means more people would have to collude.
- **The last revealer can still walk away.** That's true of every commit-reveal design. Beacon v5 makes it a guaranteed loss: the bond is always larger than the value riding on the result, and a withholder forfeits all of it. See [BEACON.md](BEACON.md).
- **Collusion is expensive, not impossible.** If every joiner in a round colludes, they control the result. If one party holds more oracle stake than every honest attester combined, they can move the price. The security margin on every result and every feed says exactly what that would cost.
- **The admin can propose parameter changes** (phase lengths, quorum, stake, slash band), but only through a 600-block public timelock: `ProposeParams`, wait, then `ExecuteParams`. Rules can't change mid-round.
- **Testnet.** Onyx test GNOT has no value, and the chain can reset.

## What each realm defends against

| Attack | Defence | Test |
|---|---|---|
| Withholding a reveal to bias a result | Bond exceeds stake at risk; withholders forfeit to revealers | `TestBondMustExceedStakeAtRisk`, `TestWithholderForfeitsToHonestRevealers` |
| Joining after seeing reveals | Joins close when reveals open | `TestLateJoinAfterRevealsOpenIsRejected` |
| Publishing with too few participants | Request fails openly; requester is compensated if nobody reveals | `TestTooFewRevealersFailsOpenly`, `TestNobodyRevealsCompensatesRequester` |
| Double joins, bad reveals, double fulfil | Rejected; fulfil is idempotent | `TestBadRevealsAndDoubleActionsAreRejected`, `TestFulfillIsIdempotent` |
| Lying about a price | Anyone can slash a sample more than 10% from its peers and keep half the stake | `TestLiarIsSlashedAndReporterPaid` |
| Punishing an honest early mover | Slashing waits a full freshness window | `TestEarlyMoverIsNotSlashed` |
| Sybil attesters | Stake-weighted median; head count doesn't matter | `TestWeightedMedianIgnoresHeadCount` |
| Stale prices | Samples expire after 900 blocks; quorum of 3 fresh attesters | `TestQuorumAndFreshness` |
| A frozen feed after a real move | Samples judged against peers, not the last price | `TestBigMarketMoveIsNotStuck` |
| Integer overflow | Overflow-safe median and deviation | `TestMathIsOverflowSafe` |
| Lie then run | 2000-block unbonding, longer than any slash window | `TestStakeRulesAndUnbonding` |
| Changing rules mid-round | 600-block timelock | `TestParamChangesAreTimelocked`, `TestParamsAreTimelocked` |
| A forged audit pass | Tampered and malformed rounds fail | `TestTamperedFairdropFails`, `TestTamperedTavernFails`, `TestGarbageIsAFailureNotAPass` |

## Bugs that only a real chain caught

Local tests passing and a real chain agreeing are two different claims. These four turned up on Onyx, and they're the reason some realm paths have version numbers:

1. **A payment has to be "observed", not just read.** Calling `GetCoin` on a `BankerTypeOriginSend` banker shows how much was sent, but the chain's stranded-funds guard only clears once something calls `SendCoins` on that banker. Every real bonded join reverted until the realm started doing a tiny self-transfer. Fixed in beacon v3 and kept in v5's `takeDeposit`.
2. **`GetCoin` returns the realm's whole balance, not this message's deposit.** A second joiner would have been credited with the first joiner's bond. The realms now track an `escrowed` baseline. Any contract that bonds funds through this banker type on this version of gno.land needs the same fix.
3. **`GetPriceAt` was off by one block.** `avl.ReverseIterate`'s end bound is inclusive, so asking for the price "at block N" could pick up a sample from block N+1. Caught while building Settle, fixed before deploy, and covered by `TestGetPriceAtIgnoresLaterBlocks`.
4. **5-block phases were too short.** Onyx averages about 3.9 seconds a block, so a 5-block commit window closed before a second wallet could join. The timelock was used for exactly what it's for: v5's phases went to 60 blocks through `ProposeParams` and `ExecuteParams`.

## Keys

The deploy scripts never store the key password. They read it from `CLARION_KEY_PASS` (see [DEPLOY.md](DEPLOY.md)). An older version of `deploy.sh` had a testnet-only password in plain text. It's in the git history, so that key should be treated as public and used for testnet only.
