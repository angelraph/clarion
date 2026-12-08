# Security notes

This is an internal review, not a professional third-party audit. It lists the trust assumptions, what each realm defends against, the bugs a real chain caught, and how to report a problem.

## Reporting a problem

Open an issue on [github.com/angelraph/clarion](https://github.com/angelraph/clarion/issues). Everything is on the Onyx testnet, so there's no real value at risk, and public reports are fine.

## Threat model

Stated up front so nobody has to dig for them:

- **No chain entropy.** Gno exposes no block hash or randomness source. All unpredictability in the beacon comes from the bonded participants. A request needs at least two revealers, since a single participant could choose their own result. A larger `minRevealers` means more people would have to collude.
- **The last revealer can still walk away.** That's true of every commit-reveal design. Beacon v6 makes it a guaranteed loss: the bond is always larger than the value riding on the result, and a withholder's whole bond is burned, so it can't be won back through a second wallet. See [BEACON.md](BEACON.md).
- **Collusion is expensive, not impossible.** If every joiner in a round colludes, they control the result. If one party holds more oracle stake than every honest attester combined, they can move the price. The security margin on every result and every feed says exactly what that would cost.
- **The admin can propose parameter changes** (phase lengths, quorum, stake, slash band), but only through a 600-block public timelock: `ProposeParams`, wait, then `ExecuteParams`. Rules can't change mid-round.
- **Testnet.** Onyx test GNOT has no value, and the chain can reset.

## What each realm defends against

| Attack | Defence | Test |
|---|---|---|
| Withholding a reveal to bias a result | Bond exceeds stake at risk; a withheld bond is burned | `TestBondMustExceedStakeAtRisk`, `TestWithholderBondIsBurned`, `TestSybilWithholderStillLosesFullBond` |
| Joining after seeing reveals | Joins close when reveals open | `TestLateJoinAfterRevealsOpenIsRejected` |
| Publishing with too few participants | Request fails openly; the requester's reward comes back if nobody reveals | `TestTooFewRevealersFailsOpenly`, `TestNobodyRevealsBurnsBondAndRefundsReward` |
| Double joins, bad reveals, double fulfil | Rejected; fulfil is idempotent | `TestBadRevealsAndDoubleActionsAreRejected`, `TestFulfillIsIdempotent` |
| Lying about a price | Anyone can slash a sample more than 10% from its peers; the liar loses half their stake, the reporter keeps a tenth of that and the rest is burned | `TestLiarIsSlashedAndReporterPaid`, `TestSelfSlashStillCostsTheLiar` |
| Punishing an honest early mover | Slashing waits a full freshness window | `TestEarlyMoverIsNotSlashed` |
| Sybil attesters | Stake-weighted median; head count doesn't matter | `TestWeightedMedianIgnoresHeadCount` |
| Stale prices | Samples expire after 900 blocks; quorum of 3 fresh attesters; `GetPriceAt` refuses history built on stale samples | `TestQuorumAndFreshness`, `TestGetPriceAtRejectsStaleSamplesBehindASnapshot` |
| A frozen feed after a real move | Samples judged against peers, not the last price | `TestBigMarketMoveIsNotStuck` |
| Integer overflow | Overflow-safe median and deviation | `TestMathIsOverflowSafe` |
| Lie then run | 2000-block unbonding, longer than any slash window | `TestStakeRulesAndUnbonding` |
| Changing rules mid-round | 600-block timelock | `TestParamChangesAreTimelocked`, `TestParamsAreTimelocked` |
| A forged audit pass | Tampered and malformed rounds fail | `TestTamperedFairdropFails`, `TestTamperedTavernFails`, `TestGarbageIsAFailureNotAPass` |

## Hostile review, Dec 8 2026

A full review of the current realms, done as if we were a judge looking for reasons to mark Clarion down. Realms can't be patched in place, so each fix lives in a new version. The older versions stay deployed as history. All four fixes were deployed to Onyx the same day as beacon v6, oracle v4, Settle v2 (reads oracle v4) and Audit v2 (audits beacon v6 and Settle v2), and the website, MCP server and docs now point at them.

| # | Severity | Finding | Fix | Test |
|---|---|---|---|---|
| 1 | Critical | **Oracle v3: a liar could slash itself for free.** `Slash` paid the whole slashed stake to the caller, so a liar could report its own bad sample from a second wallet and get the full penalty back. | Oracle v4 pays the reporter 10% and burns the rest. Self-reporting still loses 90% of the penalty. | `TestSelfSlashStillCostsTheLiar` |
| 2 | High | **Beacon v5: a sybil withholder got most of its bond back.** Withheld bonds were split among the revealers, so an attacker running several joiners collected part of its own forfeit, and `SecurityMargin` overstated the real cost. | Beacon v6 burns withheld bonds. Withholding costs the full bond whoever else is in the round, and `SecurityMargin` is exact. | `TestSybilWithholderStillLosesFullBond`, `TestWithholderBondIsBurned` |
| 3 | Medium | **Oracle v3: `GetPriceAt` could return a price built on stale samples.** It checked only the snapshot's age, so a snapshot built from old samples could answer for a block where those samples had expired (up to twice the freshness window). Settle relies on it. | Oracle v4 stores the oldest sample's height with each snapshot and refuses a height where it's stale. | `TestGetPriceAtRejectsStaleSamplesBehindASnapshot` |
| 4 | Low | **Beacon v5: the timelock allowed `minRevealers = 1`**, which would let a single participant pick the result. | Beacon v6 requires at least 2. | `TestParamChangesAreTimelocked` |

Noted, not changed:

- **Commits aren't bound to the joiner's address**, so someone could copy another joiner's commit. The copier can't reveal until the original secret is public, and choosing whether to reveal then is just another withhold option that burns a bond. It adds no new attack.
- **`stakeAtRisk` is declared by the consumer realm.** The beacon can't check it. A game that understates its pot weakens its own guarantee, and the declared value is shown on every result.
- **Oracle v4's gnoweb page still says the reporter keeps 50%.** The header text in `render.gno` wasn't updated with the slashing change before deploy, and a deployed realm can't be edited. The code pays 10% and burns the rest, as `TestSelfSlashStillCostsTheLiar` shows. The next oracle version will carry the corrected text.
- **Certified covers audited rounds only.** Anyone can audit any round, and one failure removes the badge, but rounds nobody has audited aren't covered.

## Bugs that only a real chain caught

Local tests passing and a real chain agreeing are two different claims. These four turned up on Onyx, and they're the reason some realm paths have version numbers:

1. **A payment has to be "observed", not just read.** Calling `GetCoin` on a `BankerTypeOriginSend` banker shows how much was sent, but the chain's stranded-funds guard only clears once something calls `SendCoins` on that banker. Every real bonded join reverted until the realm started doing a tiny self-transfer. Fixed in beacon v3 and kept in every version since (`takeDeposit`).
2. **`GetCoin` returns the realm's whole balance, not this message's deposit.** A second joiner would have been credited with the first joiner's bond. The realms now track an `escrowed` baseline. Any contract that bonds funds through this banker type on this version of gno.land needs the same fix.
3. **`GetPriceAt` was off by one block.** `avl.ReverseIterate`'s end bound is inclusive, so asking for the price "at block N" could pick up a sample from block N+1. Caught while building Settle, fixed before deploy, and covered by `TestGetPriceAtIgnoresLaterBlocks`.
4. **5-block phases were too short.** Onyx averages about 3.9 seconds a block, so a 5-block commit window closed before a second wallet could join. The timelock was used for exactly what it's for: v5's phases went to 60 blocks through `ProposeParams` and `ExecuteParams`.

## Keys

The deploy scripts never store the key password. They read it from `CLARION_KEY_PASS` (see [DEPLOY.md](DEPLOY.md)). An older version of `deploy.sh` had a testnet-only password in plain text. It's in the git history, so that key should be treated as public and used for testnet only.
