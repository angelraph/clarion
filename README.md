# Clarion

A verifiable randomness beacon and multi-attester price oracle for
Gno.land. Other realms call it directly — no off-chain server required —
and every input that goes into a result is public, so anyone can
recompute and check it instead of trusting it.

**Live now:**
- Dashboard: https://clearcast-kappa.vercel.app
- Network: Gno.land Onyx testnet (`onyx-1`)
- Deployer / namespace address: `g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0`
- Realm paths:
  - `gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/registry`
  - `gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/beacon/v3` — see "What's been verified" below for why `/v3`, not `/beacon`
  - `gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/oracle`
  - `gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/demo/dice/v3`
  - `gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/demo/resolver`
- Browse any of them directly on gnoweb: `https://latest.testnets.gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/<name>`

Built for the Gnome Tavern Hackathon. Checked against the Builds page
directly (162 submissions as of this writing, not the smaller count an
earlier draft of this README cited — that page grows daily, so treat any
specific count here as a snapshot, not a current fact): nothing else
ships a general-purpose, importable randomness beacon or price oracle
other realms can call into. Several submissions solve a version of the
same underlying problem for themselves — Verdict and Meridian both build
bonded optimistic-resolution prediction markets, Tavern Wagers and Tavern
Duel Arena both settle wagers, GuessDaily/Tavern Dice/Rock-Paper-Scissors
vs the House all need unpredictable outcomes — but each reinvents its own
one-off resolution logic rather than depending on a shared primitive.
That's Clarion's actual bet: be the layer those projects (and the next
ones) import, rather than another app solving fairness alone.

**Prior art, checked honestly**: `gnolang/gno` does ship an official
generic oracle-building framework, `p/demo/gnorkle` (Instance / Feed /
Ingester / Storage / Whitelist), and its own README even describes a VRF
use case conceptually. It is not a gap nobody noticed. But: it's ~2 years
old, was built for one narrow purpose (bringing GitHub metrics on-chain —
see `r/gnoland/ghverify`), requires you to stand up your own off-chain
"agent" process to feed it data, and no deployed, ready-to-call price feed
or randomness beacon built on it could be found anywhere live. Clarion's
real differentiation is narrower and more honest than "nothing like this
exists": it's a fully on-chain, zero-off-chain-infrastructure, call-it-
today primitive, not a framework you assemble your own oracle from.

## Why this layout

Gno splits code into pure **packages** (`p/`, stateless, importable,
unit-testable in isolation) and stateful **realms** (`r/`, deployed,
rendered by gnoweb). Clarion keeps the actual cryptographic/aggregation
math in `p/` so it's trivial to test, and keeps only state and wiring in
`r/`.

```
clarion/
├── p/clarion/
│   ├── types/      shared structs (RandomnessRequest, PriceFeed, ConsumerStat)
│   ├── beacon/      pure randomness math: Combine, VerifyCommit
│   └── feed/        pure aggregation math: Median, WithinDeviation
└── r/clarion/
    ├── registry/    adoption dashboard — deploy this FIRST, beacon/oracle import it
    ├── beacon/      stateful randomness oracle: Request / Fulfill / GetRandomness,
    │                plus a real bonded commit-reveal pool (pool.gno)
    ├── oracle/      stateful price feed: Submit / GetPrice, attester-gated
    └── demo/
        ├── dice/     consumer realm: a verifiable dice game
        └── resolver/ consumer realm: a toy prediction-market resolver
```

## How the beacon's randomness works

1. A consumer calls `Request`, which fixes a block range `(CommitBlock,
   FulfillBlock]` the entropy will be drawn from.
2. Once `FulfillBlock` has passed, anyone calls `Fulfill`. It folds the
   hashes of every block in that range together with any revealed secrets
   from the bonded entropy pool (`pool.gno`) for that round.
3. `GetRandomness` is a free read. Every input `Fulfill` used is itself
   public, so anyone can recompute the result by hand.

**Honest threat model — read this before you claim security in the demo
video**: Gno has no historical-block-hash accessor at all (confirmed
against `docs.gno.land/resources/go-gno-compatibility`, which marks
`crypto/rand` itself `nondet`/unavailable — the VM is deliberately
deterministic, with nothing like Ethereum's `blockhash()`). So step 3
above folds in the block *height* only for liveness, not entropy — with
zero pool participants, a "random" result is only as unpredictable as the
fulfill block itself, which is not at all. The real unpredictability lives
entirely in the bonded entropy pool, and that pool now has real money
behind it, not just goodwill: joining a round requires attaching at least
`BondAmount` (1 GNOT, enforced through `chain/banker`'s
`BankerTypeOriginSend`) via `-send`, and a participant who commits but
never reveals forfeits that bond — split evenly among everyone in the
round who actually did reveal, paid out for real through
`BankerTypeRealmSend`. Staying silent now costs money; revealing honestly
now earns a share of whatever the silent ones forfeited. Say in the demo
that this is what makes joining a round a real economic claim, not a
courtesy — and that with zero joiners, the beacon still works end to end
for liveness, it just isn't unpredictable yet. This isn't a claim taken
on faith: a real two-wallet round ran end to end against `beacon/v3` on
Onyx — one joined and revealed, one joined and never showed, and
`CloseRound` paid the revealer both bonds back for real, confirmed with
a direct `bank/balances` query, not a log line.

## How the oracle works

Attesters (admin-registered in v1; stake-gated is the v2 step, same reason
as above) `Submit` a price for a symbol. A submission outside
`MaxDeviationBps` of the current aggregate is rejected before it reaches
`Median`, so one bad or stale attester can only nudge the result, never
swing it. `GetPrice` is a free read — deliberately not a crossing
function, so reading a feed never costs a consumer gas it didn't ask for.

## Proving adoption, not claiming it

`r/clarion/registry` logs every real call: `beacon.Fulfill` logs itself
(it always knows the original requester's realm path), while
`demo/resolver` self-reports after it settles, since `oracle.GetPrice`
stays a free read. `registry`'s `Render()` becomes a live "who's building
on Clarion" leaderboard the moment the two demo realms run — this is your
strongest evidence for the hackathon's Builder Retention criteria
(*"adoption: at least one other project imports or uses it"*), because
it's real inside your own submission, not a hope about strangers.

## Deploy order (matters — imports must exist on-chain first, and one step is mandatory, not optional)

1. `r/clarion/registry` (no dependencies)
2. `r/clarion/beacon` and `r/clarion/oracle` (beacon imports registry; oracle doesn't)
3. `r/clarion/demo/dice` (imports beacon) and `r/clarion/demo/resolver` (imports oracle and registry)
4. **As registry's admin, call `registry.AddRecorder(cur, "<beacon's actual on-chain path>")` and the same for resolver's path.** `registry.Record` only writes an adoption stat for an allowlisted caller (see why in `registry.gno`'s doc comment: an ungated version is a designation-forgery hole, letting anyone credit any project's adoption stats). Skip this step and nothing breaks — `beacon.Fulfill` and `resolver.Resolve` still work normally, the call into `Record` just silently does nothing. Run this step whenever you're ready to show up on the adoption leaderboard; a missed `AddRecorder` call was never meant to be able to block a consumer's actual randomness or price data, and in an earlier draft it did — that was a real bug, not an intentional fail-closed design (caught the same way as the API fixes above: by actually running the tests).

Use your own address-based namespace for a hackathon deploy —
`gno.land/r/<your-g1-address>/clarion/...` — unless you've registered
`clarion` as a name on-chain first (see "Users and Teams" in the Gno
docs); a named namespace needs registering before anyone else can deploy
under it. If you rename the namespace, update every `gnomod.toml` module
path and every `gno.land/...` import in these files together — they must
match exactly, and that's also the exact string you pass to `AddRecorder`.

## What's been verified against the live gnolang/gno source

The first draft of this scaffold flagged three std-library calls as
unconfirmed. All three turned out to be wrong in a specific way — the
`std` package itself was recently split apart (`gnolang/gno#4040`,
"interrealm Phase 3") — and reading the actual source
(`gnovm/stdlibs/chain/runtime/{native,frame}.gno`,
`chain/runtime/unsafe/unsafe.gno`) plus
`docs.gno.land/resources/gno-security-guide` turned up a real bug in the
first draft, now fixed:

- `std.GetHeight()` → **`runtime.ChainHeight()`**, `import "chain/runtime"`
- `std.Address` → doesn't exist anymore; it's the **builtin `address` type**, no import
- `std.PrevRealm()` → **`cur.Previous()`** on a threaded `cur realm` parameter — but only *after* checking **`cur.IsCurrent()`**. Skipping that guard is itself a named vulnerability class (the security guide's §5.6, "cur skipped for caller identity") — every function here that derives a caller's address checks it first.
- `std.OriginCaller()` → **`unsafe.OriginCaller()`** from `chain/runtime/unsafe`, used only in each realm's `init()` (a direct, non-crossing deploy-time call); everywhere else uses `cur.Previous()` instead, which doesn't share `OriginCaller`'s tx-origin-style phishing risk.
- **`registry.Record` was redesigned.** Its first draft took `consumerPkg` as a plain string parameter with no caller check — exactly the security guide's Class-2 "designation-forgery" pattern: anyone could call it and claim to be any project. It's now gated behind an admin-controlled allowlist (`AddRecorder`) of realms trusted to vouch for a `consumerPkg` on someone else's behalf. Say this out loud in the demo video — catching and fixing this kind of bug yourself is a better technical-quality signal than never having had it pointed out.

One finding changed the design, not just an API name: there is no
historical-block-hash accessor to swap in — Gno exposes none (see
`go-gno-compatibility`'s `crypto/rand: nondet`), so `heightSeed()` in
`beacon.gno` was rewritten to say plainly that it provides liveness, not
entropy. The real unpredictability claim rests on the bonded pool in
`pool.gno` — read that file's comment for exactly how the bond and slash
work before describing this as "random" in the demo video.

A second finding was prior art, not a bug: `gnolang/gno` ships an official
oracle-building framework, `p/demo/gnorkle` — see the intro section above
for why Clarion still differs from it (no off-chain agent required, and
nothing built on gnorkle for price/randomness is deployed anywhere live).

## Two real bugs no local test caught — why `beacon` is deployed at `/v3`

`gno test` passing and a real chain agreeing are not the same claim.
`r/clarion/beacon`'s bonded pool (`pool.gno`) passed every local test on
its first two deploys (`/beacon` with no version, then `/beacon/v2`) and
still failed the moment a real second wallet called `JoinRound` against
it on Onyx. Both bugs are in `chain/banker`'s `BankerTypeOriginSend`
path, and both are now fixed and locally test-covered (see
`pool_test.gno`'s `TestJoinRoundTwoRealParticipants`), but realms are
immutable once deployed — the fix could only ship at a new path, which
is why `beacon`'s live path is `/v3`, not `/beacon`. `/beacon` and
`/beacon/v2` are still live on-chain (nothing can un-deploy them) but
unlinked everywhere in this repo and the dashboard; `demo/dice` moved to
`/v3` alongside it purely because it imports beacon's path directly.

1. **Reading a payment is not the same as banker-observing it.** `GetCoin`
   on an `OriginSend` banker tells you how much was sent, but the chain's
   own stranded-funds guard (`gno.land/pkg/sdk/vm/keeper.go`'s
   `OriginSendObserved` check) only clears once something calls
   `SendCoins` on that banker — `chain/banker`'s `X_bankerSendCoins` is
   the only code path that marks it observed, and `X_bankerGetCoin`
   never does. `JoinRound` only ever called `GetCoin`, so every real
   `-send` to it reverted with `UnobservedSendError`, "which never read
   the send-envelope" — even though it manifestly had. Fixed with a
   same-address `SendCoins` self-transfer purely to trip that check.
2. **`GetCoin` on `BankerTypeOriginSend` returns the realm's whole
   balance, not this message's own envelope — on real Onyx, not only in
   `gnovm/tests/stdlibs`'s local mock.** The doc comment this scaffold
   shipped with claimed otherwise. A second real joiner's `GetCoin` saw
   the first joiner's still-held bond too, and would have recorded it as
   their own. Fixed with `escrowed`, a package-level running baseline;
   see `pool.gno`'s comment on it for the exact mechanism.

Bug 2 is the more interesting one to say out loud in the demo video: it
is not a Clarion-specific mistake so much as evidence that
`BankerTypeOriginSend`'s "scoped to this message" framing in its own doc
comment does not hold the way it reads, on the version of `gno.land`
Onyx is running. Any other contract bonding funds per-call through this
exact banker type, on this exact version, inherits the same bug unless
it also tracks its own baseline.

## Running it

```
gno fmt ./...
gno lint ./...
gno test ./...
gnodev .
```

## Roadmap (say this out loud in the demo video)

- v2: replace the admin-gated attester list with staking + slashing, so
  the oracle side has the same real skin-in-the-game property the
  randomness pool already does
- v2: investigate a VDF (verifiable delay function) or a validator-level
  randomness commitment as a stronger baseline than an unjoined pool,
  since Gno itself exposes no chain-level entropy source to build on
- v2: a minimal governance realm to let GovDAO-style voting tune
  `MaxDeviationBps` and `delayBlocks` instead of a single admin key
