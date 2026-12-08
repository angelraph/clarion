# Beacon v6: randomness that's expensive to bias

Realm: `gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/beacon/v6` (source in [`r/clarion/beacon_v6`](r/clarion/beacon_v6))

Gno is deliberately deterministic. There's no block hash to read, no `crypto/rand`, nothing secret to pull from. So the randomness has to come from people, and the job of the beacon is to make sure those people can't cheat cheaply.

## How a round works

1. A realm calls `Request(stakeAtRisk, minRevealers)`. `stakeAtRisk` is how much value depends on the result, like the pot of a game. `minRevealers` has to be between 2 and 64.
2. **Commit phase (60 blocks).** Participants call `Join` with the hash of a secret and bond GNOT behind it. The bond has to be more than `stakeAtRisk`, and at least `MinBond` (1 GNOT). In code: `requiredBond = max(MinBond, stakeAtRisk + 1)`.
3. **Reveal phase (60 blocks).** Participants reveal their secrets.
4. **Fulfil.** Anyone calls `Fulfill`. The result is `sha256` over the domain string `clarion-v6|<id>` and every revealed secret, sorted by address, each with a length prefix. If fewer than `minRevealers` revealed, the request fails cleanly instead of publishing a weak result.

Status moves through `commit`, `reveal`, `ready`, then `fulfilled` or `failed`.

## Why withholding never pays

Every commit-reveal scheme lets the last revealer see the outcome and walk away if they don't like it. Most projects mention this in their docs and leave it there. Clarion prices it instead:

- Anyone who commits and doesn't reveal has their whole bond **burned**. It isn't paid to anyone.
- The bond is always bigger than the value riding on the result.
- So the best a withholder can do is choose between two outcomes, and even if that wins them everything at stake, they've paid more than that to do it.

Why burn it instead of handing it to the people who revealed? Because in v5 it went to the revealers, and an attacker who also controlled one of the revealing wallets got part of their own bond back. The hostile review on Dec 8 caught that (see [SECURITY.md](SECURITY.md)). Burning makes the loss the full bond no matter how many wallets the attacker runs. Revealers get their bond back plus a share of any reward the requester attached. If nobody reveals, the requester gets their reward back.

Every result carries its **security margin**: the cheapest attack cost next to the value at stake. You can see it in the Proof Room and on the realm's own gnoweb page, along with the total burned so far.

The Attack Lab ([clarion-ochre.vercel.app/attack](https://clarion-ochre.vercel.app/attack)) lets you try each attack and links to the test that proves the realm behaves the same way.

## Other calls

| Function | What it does |
|---|---|
| `Recheck(id)` | Anyone can ask the realm to re-verify a result on-chain. Keeps a public count of rechecks. |
| `VerifyReceipt(id, result)` | Another realm can check a Clarion result inside its own code. |
| `GetRequest(id)` | Returns `requestBlock\|commitDeadline\|revealDeadline\|consumerPkg\|status\|resultHex\|stakeAtRisk\|requiredBond\|minRevealers\|joined\|revealed\|costToBias\|rechecks`. |
| `GetReveals(id)` | Every revealed secret, enough to recompute the result off-chain. |
| `GetRandomness(id)` | The 32-byte result once fulfilled. |
| `Burned()` | Total ugnot burned from withheld bonds. |
| `ProposeParams` / `ExecuteParams` | Changes phase lengths, min revealers and min bond, but only after 600 blocks of public waiting. |

## Using it

```go
import beacon "gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/beacon/v6"

// 3 GNOT rides on this roll; ask for at least 2 revealers.
id, _, _ := beacon.Request(cross(cur), 3_000_000, 2)

// ...later, once it's fulfilled:
seed, ok := beacon.GetRandomness(id)
```

No SDK, no relayer, no API key.

## The first real round (on v5)

Request #1 ran on beacon v5 on Dec 8, 2026, opened at block 1704045. Two separate wallets each bonded 1 GNOT and both revealed. It was fulfilled at block 1704174 with result

```
0xbef7f47d7f2a741f1e378cd7fe3cbe993c96fa52b71ba217be8686cb15aeb552
```

One of the wallets then called `Recheck`. The browser recomputes it byte for byte at [/verify/beacon/v5/1](https://clarion-ochre.vercel.app/verify/beacon/v5/1), and `audit.Audit("clarion-beacon", 1)` passed in the VM. v5 is still live, so that proof keeps working. Plain IDs in the Proof Room check v6 first and fall back to v5, so older links like `/verify/beacon/1` still land on the right round.

## Tests

14 tests in `r/clarion/beacon_v6`, including:

- `TestBondMustExceedStakeAtRisk`
- `TestWithholderBondIsBurned`
- `TestSybilWithholderStillLosesFullBond`: an attacker with a second, revealing wallet still loses the full bond
- `TestTooFewRevealersFailsOpenly` and `TestNobodyRevealsBurnsBondAndRefundsReward`
- `TestLateJoinAfterRevealsOpenIsRejected` and `TestRevealWindowIsEnforced`
- `TestParamChangesAreTimelocked`, which also checks that `minRevealers` can't be set below 2
- `TestRenderSelfVerifies`: the gnoweb page re-runs its own check inside the VM

Run them with `scripts/run-checks.sh` or `cd r/clarion/beacon_v6 && gno test -v .`.

## Earlier versions

`beacon` and `beacon_v2` through `beacon_v5` are still deployed, because realms can't be removed from a chain. They're kept in the repo as history. v3 is where the real-chain banker bugs were fixed (see [SECURITY.md](SECURITY.md)), v4 introduced bonded pools, and v5 added the stake-at-risk guarantee. Use v6.
