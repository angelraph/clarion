import { SectionHeading, TestnetBanner } from "@/components/ui";
import VerifyPanel from "@/components/VerifyPanel";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Proof Room — Clarion" };

export default function VerifyPage() {
  return (
    <div>
      <TestnetBanner />
      <div className="max-w-6xl px-8 py-10">
        <SectionHeading
          eyebrow="Proof Room"
          title="Don't trust it. Check it."
          body="Every claim Clarion makes is built from inputs that are already public on-chain. This page doesn't ask a server to tell you a result is correct — it re-derives it from scratch, right here in your own browser, using the exact same math the realm used, and shows you whether the two agree."
        />

        <Reveal>
          <VerifyPanel />
        </Reveal>

        <Reveal delay={0.1}>
          <div className="mt-10 card p-6">
            <h2 className="font-medium">What this isn&apos;t</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              This doesn&apos;t make Clarion&apos;s randomness unpredictable —
              that claim rests entirely on the bonded pool having real
              participants (see the Beacon page). What this does prove is
              narrower and just as important: that the number the beacon or
              oracle published is exactly what its own public inputs produce,
              not something swapped in afterward. And like every commit-reveal
              scheme — including the few other projects in this hackathon
              that ship one — a round&apos;s last revealer can still see
              everyone else&apos;s reveal before deciding whether to reveal
              their own, which is a one-bit bias no commit-reveal design
              removes without a validator-anchored beacon Gno doesn&apos;t
              yet expose. Said plainly here instead of left for someone else
              to find.
            </p>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
