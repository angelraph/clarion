# Clarion Certified, the Proof Room and the Attack Lab

These three pieces carry Clarion's main idea: don't ask anyone to trust a number when you can let them check it. That includes numbers produced by other teams.

## The Proof Room

[clarion-ochre.vercel.app/verify](https://clarion-ochre.vercel.app/verify)

Pick a kind and an ID. Your browser reads the raw inputs from the Onyx RPC and redoes the maths with Web Crypto, then tells you whether it matches what's stored on-chain. No wallet, no install, no gas. Every check has a shareable link that re-runs on whoever opens it.

| Kind | What gets recomputed | Example |
|---|---|---|
| Clarion randomness | a beacon v6 result from its reveals, plus the security margin (prefix `v5/` for the previous generation) | [/verify/beacon/v5/1](https://clarion-ochre.vercel.app/verify/beacon/v5/1) |
| Clarion price | the oracle's stake-weighted median from its samples | `/verify/oracle/<symbol>` |
| Clarion market resolution | a Settle answer against the oracle's history | `/verify/settle/<id>` |
| FairDrop raffle (another team) | seals, seed and winners, using FairDrop's published rules | [/verify/fairdrop/1](https://clarion-ochre.vercel.app/verify/fairdrop/1) |
| Tavern21 roulette (another team) | the spin from the round's revealed seeds | [/verify/tavern21/5](https://clarion-ochre.vercel.app/verify/tavern21/5) |

Source: [`web/lib/universal.ts`](web/lib/universal.ts) and [`web/lib/verify.ts`](web/lib/verify.ts).

## The on-chain auditor

Realm: `gno.land/r/g1sp8hfpueqz79vydmjya3kzk5rx7pen2pu5nwt0/clarion/audit/v2` (source in [`r/clarion/audit_v2`](r/clarion/audit_v2))

Audit v2 is the same auditor pointed at beacon v6 and Settle v2. The first audit realm (`r/clarion/audit`) is still live and holds the verdicts recorded so far. The Certified board shows the v2 record once it has audits, and the v1 record (labelled) until then.

The audit realm imports FairDrop's and Tavern21's deployed code from Onyx and re-runs their draws inside the Gno VM, using each project's own published rules:

```
Audit("fairdrop", 1)        → pass: 3 seals, seed and 3 winner(s) recomputed
Audit("tavern21", 5)        → pass
Audit("clarion-beacon", 1)  → pass: result recomputed from its reveals (beacon v5, on audit v1)
```

Every verdict is stored with the block and who asked. `Certified(name)` is true only while every audited round for that project passes. One failed round and the badge comes off.

Tests (8 in each version): real FairDrop draws pass, tampered ones fail, real Tavern21 rounds pass, tampered ones fail, garbage input is a failure and not a pass, unrevealed rounds aren't audited, certification follows the latest verdict per round, and the JSON parser.

## The Certified board

[clarion-ochre.vercel.app/certified](https://clarion-ochre.vercel.app/certified)

![Certified board](media/certified.png)

When the page loads, your browser re-checks every audited round itself and shows it next to the on-chain record. That gives two independent checks: one in the VM, one on your machine. At the time of writing, FairDrop has 2 of 2 audited rounds passing and Tavern21 has 5 of 5.

If you're building something fair on Gno and want it on this board, the check is usually about 30 lines in `r/clarion/audit_v2`. Open an issue.

## The Attack Lab

[clarion-ochre.vercel.app/attack](https://clarion-ochre.vercel.app/attack)

![Attack Lab](media/attack-lab.png)

Security claims are easy to write, so this page lets you try the attacks instead:

1. **Bias a random number.** Withhold a reveal, join late, publish a different result, or get everyone to stay silent. Each outcome shows what it costs you in GNOT and links to the Gno test proving the realm does the same thing.
2. **Move a price.** Pick a fake price, a stake and how many wallets to split it across. See whether the median moves and how much gets slashed.
3. **Tamper with a real result.** This panel is fully live: it takes a real FairDrop or Tavern21 result from the chain, lets you change a byte, and shows the check failing.

The first two panels run Clarion's exact rules in the browser. The third reads the chain directly.
