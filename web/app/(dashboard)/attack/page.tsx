import { SectionHeading, TestnetBanner } from "@/components/ui";
import AttackLab from "@/components/AttackLab";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Attack Lab | Clarion" };

export default function AttackPage() {
  return (
    <div>
      <TestnetBanner />
      <div className="max-w-5xl px-8 py-10">
        <SectionHeading
          eyebrow="Attack Lab"
          title="Try to cheat. See what it costs you."
          body="Security claims are easy to write. So instead of another paragraph, here are the attacks. Pick one and watch what happens. The first two panels run Clarion's exact rules in your browser, and each outcome links to the on-chain test that proves the realm behaves the same way. The third panel is fully live: it tampers with real results from the chain."
        />
        <Reveal>
          <AttackLab />
        </Reveal>
      </div>
    </div>
  );
}
