# Submission: Gnome Tavern hackathon

Build page: https://dorahacks.io/build/53637 · Live site: https://clarion-ochre.vercel.app · Demo: https://youtu.be/cOZoDU2F7sk

The text below is what's on the build page.

---

Most oracles ask you to trust the number they give you. I wanted to build one where you don't have to.

Clarion gives Gno.land two things a lot of projects end up needing: random numbers and prices. Instead of every game or prediction market writing its own version, they can call Clarion from their realm. There's no server to run and no API key. It all lives on-chain, and every result comes with what you need to check it yourself.

**Try this first.** Open https://clarion-ochre.vercel.app/verify/beacon/v5/1. Your browser pulls the raw data from the Onyx testnet and redoes the math on your own machine, then tells you whether it matches what's stored on-chain. No wallet, no setup.

**Randomness you can't cheaply cheat (beacon v6).** People join a round by committing to a secret and putting down GNOT, then they reveal, and the secrets are hashed into the result. Every commit-and-reveal design has the same weak spot: the last person to reveal can see the outcome and walk away. Most projects admit that in their docs. Clarion prices it. A realm says how much value rides on the result, and the beacon won't accept anyone whose bond isn't bigger than that. If you go quiet, your whole bond is burned. It doesn't go to anyone, so you can't get it back by also running one of the wallets that revealed. Walking away always costs more than you could win, and every result shows that margin next to it.

**Prices with skin in the game (oracle v4).** Anyone can become an attester by staking 10 GNOT. No price is published until three fresh attesters agree, and the price is a stake-weighted median, so splitting into many wallets gains nothing. If someone submits a price more than 10% away from their peers, anyone can slash them. The liar loses half their stake. Whoever reports it keeps a tenth of that and the rest is burned, so reporting yourself from another wallet doesn't get it back. The old version froze if the market moved more than 5%. This one judges each price against the others, so real moves go through.

**Settle.** One call answers "did GNOT close above $1.20 at block X?" from the oracle's history, and stores the answer for good. There were more than seven prediction markets in this hackathon, and this is meant to be the five lines they don't have to write.

**It checks other teams too (Clarion Certified).** An audit realm imports FairDrop's raffle and Tavern21's roulette straight from the chain and re-runs their draws inside the Gno VM, using their own published rules. The Certified page does the same check again in your browser. Right now all 7 audited rounds pass. Credit to both teams for publishing their schemes openly, which is what makes this possible.

**I tried to break it before you do.** Before calling it done, I went through every realm as if I were a judge hunting for a reason to mark it down. That found four real problems: a liar could slash themselves from a second wallet and get the penalty back, a withholder running several wallets could recover part of their own bond, the price history Settle reads could lean on stale samples, and the timelock allowed a round with a single revealer. All four are fixed, tested and deployed as beacon v6, oracle v4, Settle v2 and Audit v2. The write-up is in SECURITY.md.

**Attack Lab.** A page where you try to cheat: withhold a reveal, push a fake price, split stake across fake wallets, or change a byte in a real result. It shows what each attack costs you and links to the test that proves the contract behaves the same way.

**For AI agents.** A small MCP server gives agents three read-only tools that verify a random number, a price or a market result before they act on it. It never asks for keys.

**What's live.** Everything is deployed on the Onyx testnet. The first real beacon round ran on v5 with two separate wallets: both bonded and revealed, it was fulfilled, re-checked on-chain, recomputed byte for byte in the browser, and passed the audit realm. Parameter changes go through a public 600-block timelock, so the rules can't change mid-round. There are 108 Gno tests and 12 MCP tests, all run by CI on every push. Testing on a real chain also turned up four bugs that never showed up locally. All are fixed, and they're written up in the repo.

**Limits, stated plainly.** Gno has no built-in randomness, so all of it comes from the people who join. If every joiner in a round colludes, they control it. Anyone with more oracle stake than all honest attesters combined could move a price. The security margin on each result tells you what that would cost. It's a testnet, so test GNOT has no value.

**What's next.** Get other projects settling on Settle and listed on Certified, seed a live GNOT/USD feed with independent attesters, and move parameter changes from one admin to proper voting.

Code: https://github.com/angelraph/clarion
