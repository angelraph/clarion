# Beacon v5: randomness that's expensive to bias

Realm: `gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/beacon/v5` (source in [`r/clarion/beacon_v5`](r/clarion/beacon_v5))

Gno is deliberately deterministic. There's no block hash to read, no `crypto/rand`, nothing secret to pull from. So the randomness has to come from people, and the job of the beacon is to make sure those people can't cheat cheaply.

## How a round works

1. A realm calls `Request(stakeAtRisk, minRevealers)`. `stakeAtRisk` is how much value depends on the result, like the pot of a game.
2. **Commit phase (60 blocks).** Participants call `Join` with the hash of a secret and bond GNOT behind it. The bond has to be more than `stakeAtRisk`, and at least `MinBond` (1 GNOT). In code: `requiredBond = max(MinBond, stakeAtRisk + 1)`.
3. **Reveal phase (60 blocks).** Participants reveal their secrets.
4. **Fulfil.** Anyone calls `Fulfill`. The result is `sha256` over the domain string `clarion-v5|<id>` and every revealed secret, sorted by address, each with a length prefix. If fewer than `minRevealers` revealed, the request fails cleanly instead of publishing a weak result.

Status moves through `commit`, `reveal`, `ready`, then `fulfilled` or `failed`.

## Why withholding never pays

Every commit-reveal scheme lets the last revealer see the outcome and walk away if they don't like it. Most projects mention this in their docs and leave it there. Clarion prices it instead:

- Anyone who commits and doesn't reveal loses their whole bond to the people who did.
- The bond is always bigger than the value riding on the result.
- So the best a withholder can do is choose between two outcomes, and even if that wins them everything at stake, they've paid more than that to do it.

Every result carries its **security margin**: the cheapest attack cost next to the value at stake. You can see it in the Proof Room and on the realm's own gnoweb page.

The Attack Lab ([clarion-ochre.vercel.app/attack](https://clarion-ochre.vercel.app/attack)) lets you try each attack and links to the test that proves the realm behaves the same way.

## Other calls

| Function | What it does |
|---|---|
| `Recheck(id)` | Anyone can ask the realm to re-verify a result on-chain. Keeps a public count of rechecks. |
| `VerifyReceipt(id, result)` | Another realm can check a Clarion result inside its own code. |
| `GetRequest(id)` | Returns `requestBlock\|commitDeadline\|revealDeadline\|consumerPkg\|status\|resultHex\|stakeAtRisk\|requiredBond\|minRevealers\|joined\|revealed\|costToBias\|rechecks`. |
| `GetReveals(id)` | Every revealed secret, enough to recompute the result off-chain. |
| `GetRandomness(id)` | The 32-byte result once fulfilled. |
| `ProposeParams` / `ExecuteParams` | Changes phase lengths, min revealers and min bond, but only after 600 blocks of public waiting. |

## Using it

```go
import beacon "gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/beacon/v5"

// 3 GNOT rides on this roll; ask for at least 2 revealers.
id, _, _ := beacon.Request(cross(cur), 3_000_000, 2)

// ...later, once it's fulfilled:
seed, ok := beacon.GetRandomness(id)
```

No SDK, no relayer, no API key.

## The first real round

Request #1 ran on Dec 8, 2026, opened at block 1704045. Two separate wallets each bonded 1 GNOT and both revealed. It was fulfilled at block 1704174 with result

```
0xbef7f47d7f2a741f1e378cd7fe3cbe993c96fa52b71ba217be8686cb15aeb552
```

One of the wallets then called `Recheck`. The browser recomputes it byte for byte at [/verify/beacon/1](https://clarion-ochre.vercel.app/verify/beacon/1), and `audit.Audit("clarion-beacon", 1)` passed in the VM.

## Tests

13 tests in `r/clarion/beacon_v5`, including:

- `TestBondMustExceedStakeAtRisk`
- `TestWithholderForfeitsToHonestRevealers`
- `TestTooFewRevealersFailsOpenly` and `TestNobodyRevealsCompensatesRequester`
- `TestLateJoinAfterRevealsOpenIsRejected` and `TestRevealWindowIsEnforced`
- `TestParamChangesAreTimelocked`
- `TestRenderSelfVerifies`: the gnoweb page re-runs its own check inside the VM

Run them with `scripts/run-checks.sh` or `cd r/clarion/beacon_v5 && gno test -v .`.

## Earlier versions

`beacon`, `beacon_v2`, `beacon_v3` and `beacon_v4` are still deployed, because realms can't be removed from a chain. They're kept in the repo as history. v3 is where the real-chain banker bugs were fixed (see [SECURITY.md](SECURITY.md)), and v4 introduced bonded pools. Use v5.
