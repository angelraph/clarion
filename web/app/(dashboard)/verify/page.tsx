import { SectionHeading, TestnetBanner } from "@/components/ui";
import VerifyPanel from "@/components/VerifyPanel";
import UniversalVerifier from "@/components/UniversalVerifier";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Proof Room | Clarion" };

export default function VerifyPage() {
  return (
    <div>
      <TestnetBanner />
      <div className="max-w-6xl px-8 py-10">
        <SectionHeading
          eyebrow="Proof Room"
          title="Don't trust it. Check it."
          body="Paste an ID and your browser pulls the raw inputs from the chain and redoes the math itself. It works for Clarion's randomness, prices and market resolutions, and for other teams' fairness systems too. If a result is honest, you'll see it recomputed. If it isn't, you'll see exactly where it breaks."
        />

        <Reveal>
          <UniversalVerifier />
        </Reveal>

        <Reveal delay={0.05}>
          <div className="mt-6 card p-6">
            <h2 className="font-medium">Checking other projects, not just ours</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              FairDrop and Tavern21 are other teams in this hackathon, and both published their fairness math openly. Clarion reads
              their on-chain data and recomputes their raffle draws and roulette spins independently. Credit for those schemes
              goes to their teams. The point is that fairness on Gno should be something anyone can check, whoever built it.
              Try FairDrop event <span className="mono">1</span> or Tavern21 round <span className="mono">5</span>.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="mt-10">
            <h2 className="mb-1 font-medium">Earlier Clarion realms (beacon v4, oracle v2)</h2>
            <p className="mb-4 text-sm text-[var(--muted)]">
              The first live generation, kept so its history stays checkable.
            </p>
            <VerifyPanel />
          </div>
        </Reveal>

        <Reveal delay={0.15}>
          <div className="mt-10 card p-6">
            <h2 className="font-medium">What a match does and doesn&apos;t prove</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              A match proves the published number is exactly what its public inputs produce, not something swapped in later.
              Unpredictability is a separate question, and it&apos;s the one beacon v5 is built around. In any commit-reveal
              scheme the last revealer can choose to stay silent. In v5 that choice costs them a bond larger than everything
              riding on the result, joins close before anyone reveals, and a request without enough honest reveals fails openly
              instead of publishing a weak number. Each beacon proof above shows its own numbers: the value at stake, and the
              cheapest attack.
            </p>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
