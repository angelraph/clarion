import { SectionHeading, TestnetBanner } from "@/components/ui";
import CertifiedBoard from "@/components/CertifiedBoard";
import Reveal from "@/components/Reveal";
import { REALMS, gnowebUrl } from "@/lib/config";

export const metadata = { title: "Clarion Certified | Clarion" };

export default function CertifiedPage() {
  return (
    <div>
      <TestnetBanner />
      <div className="max-w-6xl px-8 py-10">
        <SectionHeading
          eyebrow="Clarion Certified"
          title="Fairness anyone can audit, whoever built it."
          body="Every raffle draw and roulette spin below comes from another team's realm on Onyx. As this page loads, your browser pulls each one's public proof and recomputes it with that project's own published rules. Nobody is asking you to trust them, or us."
        />

        <Reveal>
          <CertifiedBoard />
        </Reveal>

        <Reveal delay={0.05}>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div className="card p-6">
              <h2 className="font-medium">Audited on-chain, too</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                The browser check is one half. The other half is{" "}
                <a href={gnowebUrl(REALMS.auditV2)} className="underline" target="_blank" rel="noreferrer">
                  r/clarion/audit/v2
                </a>
                , a realm that imports FairDrop&apos;s and Tavern21&apos;s deployed code. Anyone can call{" "}
                <span className="mono">Audit(&quot;fairdrop&quot;, 1)</span>, and the Gno VM itself re-runs the draw from that
                project&apos;s own proof and records pass or fail permanently, with the block and who asked. One failed round and
                the badge comes off.
              </p>
            </div>
            <div className="card p-6">
              <h2 className="font-medium">Credit where it&apos;s due</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                FairDrop (github.com/dorithesky/gno-fairdrop) and Tavern21 (github.com/Syntessa/tavern-21) designed these schemes
                and published them openly, which is exactly what makes this possible. Clarion holds its own beacon and Settle
                realms to the same audit. If you&apos;re building something fair on Gno and want it on this board, the check is
                usually 30 lines.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
