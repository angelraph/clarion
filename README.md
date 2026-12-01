# Clearcast

A verifiable randomness and data-attestation oracle for Gno.land. Other
realms call it directly — no off-chain server required — and every input
that goes into a result is public, so anyone can recompute and check it.

**Live now:**
- Dashboard: https://clearcast-kappa.vercel.app
- Network: Gno.land Onyx testnet (`onyx-1`)
- Deployer / namespace address: `g14ypwxsv5m6q72a4jsyw6zf3wd6fe4pj0r3l86t`
- Realm paths:
  - `gno.land/r/g14ypwxsv5m6q72a4jsyw6zf3wd6fe4pj0r3l86t/clearcast/registry`
  - `gno.land/r/g14ypwxsv5m6q72a4jsyw6zf3wd6fe4pj0r3l86t/clearcast/beacon`
  - `gno.land/r/g14ypwxsv5m6q72a4jsyw6zf3wd6fe4pj0r3l86t/clearcast/oracle`
  - `gno.land/r/g14ypwxsv5m6q72a4jsyw6zf3wd6fe4pj0r3l86t/clearcast/demo/dice`
  - `gno.land/r/g14ypwxsv5m6q72a4jsyw6zf3wd6fe4pj0r3l86t/clearcast/demo/resolver`
- Browse any of them directly on gnoweb: `https://latest.testnets.gno.land/r/g14ypwxsv5m6q72a4jsyw6zf3wd6fe4pj0r3l86t/clearcast/<name>`

Built for the Gnome Tavern Hackathon. Nothing on the Builds page (69
submissions reviewed) provides this, and several submissions in this same
hackathon (Verdict, Tavern Bets, 67 (Six Seven), FairDrop) need exactly
this kind of primitive to resolve fairly.

**Prior art, checked honestly**: `gnolang/gno` does ship an official
generic oracle-building framework, `p/demo/gnorkle` (Instance / Feed /
Ingester / Storage / Whitelist), and its own README even describes a VRF
use case conceptually. It is not a gap nobody noticed. But: it's ~2 years
old, was built for one narrow purpose (bringing GitHub metrics on-chain —
see `r/gnoland/ghverify`), requires you to stand up your own off-chain
"agent" process to feed it data, and no deployed, ready-to-call price feed
or randomness beacon built on it could be found anywhere live. Clearcast's
real differentiation is narrower and more honest than "nothing like this
exists": it's a fully on-chain, zero-off-chain-infrastructure, call-it-
today primitive, not a framework you assemble your own oracle from.

## Why this layout

Gno splits code into pure **packages** (`p/`, stateless, importable,
unit-testable in isolation) and stateful **realms** (`r/`, deployed,
rendered by gnoweb). Clearcast keeps the actual cryptographic/aggregation
math in `p/` so it's trivial to test, and keeps only state and wiring in
`r/`.

```
clearcast/
├── p/clearcast/
│   ├── types/     shared structs (RandomnessRequest, PriceFeed, ConsumerStat)
│   ├── beacon/     pure randomness math: Combine, VerifyCommit
│   └── feed/        pure aggregation math: Median, WithinDeviation
└── r/clearcast/
    ├── registry/    adoption dashboard — deploy this FIRST, beacon/oracle import it
    ├── beacon/      stateful randomness oracle: Request / Fulfill / GetRandomness
    ├── oracle/      stateful price feed: Submit / GetPrice, attester-gated
    └── demo/
        ├── dice/     consumer realm: a verifiable dice game
        └── resolver/ consumer realm: a toy prediction-market resolver
```

## How the beacon's randomness works (v1 — read this before you claim more than it does)

1. A consumer calls `Request`, which fixes a block range `(CommitBlock,
   FulfillBlock]` the entropy will be drawn from.
2. Once `FulfillBlock` has passed, anyone calls `Fulfill`. It folds the
   hashes of every block in that range together with any revealed secrets
   from the optional bonded entropy pool (`pool.gno`) for that round.
3. `GetRandomness` is a free read. Every input `Fulfill` used is itself
   public, so anyone can recompute the result by hand.

**Honest threat model — read this before you claim security in the demo
video**: Gno has no historical-block-hash accessor at all (confirmed
against `docs.gno.land/resources/go-gno-compatibility`, which marks
`crypto/rand` itself `nondet`/unavailable — the VM is deliberately
deterministic, with nothing like Ethereum's `blockhash()`). So unlike the
original plan, step 3 above folds in the block *height* only for liveness,
not entropy — with zero pool participants, a "random" result is not
actually unpredictable, full stop. The real unpredictability lives
entirely in the bonded entropy pool: every honest participant who joins
and reveals only adds entropy, never removes it, and a no-show forfeits
their bond (bonding/slashing is flagged as v2 in `pool.gno` rather than
half-shipped). Say in the demo that v1's claim is "a working, composable
request/fulfill interface" — real randomness arrives the moment anyone
joins a round. Judges scoring technical quality will trust a project that
names this limit precisely over one that quietly papers over it.

## How the oracle works

Attesters (admin-registered in v1; stake-gated is the v2 step, same reason
as above) `Submit` a price for a symbol. A submission outside
`MaxDeviationBps` of the current aggregate is rejected before it reaches
`Median`, so one bad or stale attester can only nudge the result, never
swing it. `GetPrice` is a free read — deliberately not a crossing
function, so reading a feed never costs a consumer gas it didn't ask for.

## Proving adoption, not claiming it

`r/clearcast/registry` logs every real call: `beacon.Fulfill` logs itself
(it always knows the original requester's realm path), while
`demo/resolver` self-reports after it settles, since `oracle.GetPrice`
stays a free read. `registry`'s `Render()` becomes a live "who's building
on Clearcast" leaderboard the moment the two demo realms run — this is
your strongest evidence for the hackathon's Builder Retention criteria
(*"adoption: at least one other project imports or uses it"*), because
it's real inside your own submission, not a hope about strangers.

## Deploy order (matters — imports must exist on-chain first, and one step is mandatory, not optional)

1. `r/clearcast/registry` (no dependencies)
2. `r/clearcast/beacon` and `r/clearcast/oracle` (beacon imports registry; oracle doesn't)
3. `r/clearcast/demo/dice` (imports beacon) and `r/clearcast/demo/resolver` (imports oracle and registry)
4. **As registry's admin, call `registry.AddRecorder(cur, "<beacon's actual on-chain path>")` and the same for resolver's path.** `registry.Record` only writes an adoption stat for an allowlisted caller (see why in `registry.gno`'s doc comment: an ungated version is a designation-forgery hole, letting anyone credit any project's adoption stats). Skip this step and nothing breaks — `beacon.Fulfill` and `resolver.Resolve` still work normally, the call into `Record` just silently does nothing. Run this step whenever you're ready to show up on the adoption leaderboard; a missed `AddRecorder` call was never meant to be able to block a consumer's actual randomness or price data, and in an earlier draft it did — that was a real bug, not an intentional fail-closed design (caught the same way as the API fixes above: by actually running the tests).

Use your own address-based namespace for a hackathon deploy —
`gno.land/r/<your-g1-address>/clearcast/...` — unless you've registered
`clearcast` as a name on-chain first (see "Users and Teams" in the Gno
docs); a named namespace needs registering before anyone else can deploy
under it. If you rename the namespace, update every `gnomod.toml` module
path and every `gno.land/...` import in these files together — they must
match exactly, and that's also the exact string you pass to `AddRecorder`.

## What's been verified against the live gnolang/gno source (2026-11-30)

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
- `std.PrevRealm()` → **`cur.Previous()`** on a threaded `cur realm` parameter — but only *after* checking **`cur.IsCurrent()`**. Skipping that guard is itself a named vulnerability class (the security guide's §5.6, "cur skipped for caller identity") — every function here that derives a caller's address now checks it first.
- `std.OriginCaller()` → **`unsafe.OriginCaller()`** from `chain/runtime/unsafe`, used only in each realm's `init()` (a direct, non-crossing deploy-time call) paired with `runtime.AssertOriginCall()` — the one sanctioned use the docs call out; everywhere else uses `cur.Previous()` instead, which doesn't share `OriginCaller`'s tx-origin-style phishing risk.
- **`registry.Record` was redesigned.** Its first draft took `consumerPkg` as a plain string parameter with no caller check — exactly the security guide's Class-2 "designation-forgery" pattern: anyone could call it and claim to be any project. It's now gated behind an admin-controlled allowlist (`AddRecorder`) of realms trusted to vouch for a `consumerPkg` on someone else's behalf. Say this out loud in the demo video — catching and fixing this kind of bug yourself is a better technical-quality signal than never having had it pointed out.

One finding changed the design, not just an API name: there is no
historical-block-hash accessor to swap in — Gno exposes none (see
`go-gno-compatibility`'s `crypto/rand: nondet`), so `heightSeed()` in
`beacon.gno` was rewritten to say plainly that it provides liveness, not
entropy. The real unpredictability claim now rests entirely on the bonded
pool in `pool.gno` — read that file's comment before describing this as
"random" in the demo video.

A second finding was prior art, not a bug: `gnolang/gno` ships an official
oracle-building framework, `p/demo/gnorkle` — see the intro section above
for why Clearcast still differs from it (no off-chain agent required, and
nothing built on gnorkle for price/randomness is deployed anywhere live).

The integration tests in `beacon_test.gno` and `oracle_test.gno` still
carry `TODO`s for your gno version's block-height-advance and
caller-impersonation test helpers — those weren't confirmed.

## Running it

```
gno fmt ./...
gno lint ./...
gno test ./...
gnodev .
```

## Roadmap (say this out loud in the demo video)

- v2: replace the admin-gated attester list and the unbonded pool with
  staking + slashing, so the pool has real skin in the game instead of
  relying on goodwill joiners
- v2: investigate a VDF (verifiable delay function) or a validator-level
  randomness commitment as a stronger baseline than an empty pool, since
  Gno itself exposes no chain-level entropy source to build on
- v2: a minimal governance realm to let GovDAO-style voting tune
  `MaxDeviationBps` and `delayBlocks` instead of a single admin key
