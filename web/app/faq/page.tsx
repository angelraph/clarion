import { SectionHeading } from "@/components/ui";
import Reveal from "@/components/Reveal";

export const metadata = { title: "FAQ — Clearcast" };

const FAQS: { q: string; a: string }[] = [
  {
    q: "What is Clearcast, in one sentence?",
    a: "A randomness beacon and a multi-attester price oracle that live entirely on Gno.land — other realms call them directly, with no off-chain agent, API key, or separate frontend required.",
  },
  {
    q: "Is the randomness actually secure?",
    a: "Be precise about what v1 claims: Gno exposes no block-hash or system-entropy accessor at all, so folding in block height alone buys liveness, not unpredictability. The real security comes from the bonded commit-reveal pool — anyone can join a round and reveal a secret, and every honest participant only adds entropy, never removes it. With zero pool participants, don't call a result unpredictable.",
  },
  {
    q: "Why not use Gno's existing oracle framework, gnorkle?",
    a: "gnorkle is real and official, but it's a generic framework you build your own oracle on top of, and it needs an off-chain 'agent' process to feed it data. It was built for GitHub metrics, not price or randomness, and nothing built on it for those use cases appears deployed anywhere live. Clearcast is the opposite trade: fully on-chain, zero off-chain infrastructure, ready to call today.",
  },
  {
    q: "Who can submit a price?",
    a: "Only wallets the admin has registered as attesters in v1 — see the Attesters page for the current list. A submission outside a 5% deviation band of the current aggregate is rejected before it reaches the median, so one bad or stale attester can only nudge the result, never swing it.",
  },
  {
    q: "How is the price actually computed?",
    a: "A plain median across every accepted submission for that symbol, recomputed on each call. No weighting, no time-decay — simple and auditable over clever and opaque.",
  },
  {
    q: "What stops someone forging another project's adoption numbers on the Registry page?",
    a: "An earlier draft let any caller pass an arbitrary consumer name with no check — a textbook designation-forgery hole. It's fixed: only realms the registry's admin has explicitly allowlisted may write a stat at all, and an unauthorized call is a silent no-op, never a crash for the caller.",
  },
  {
    q: "Is this live on mainnet?",
    a: "No, and that's deliberate. The Gnome Tavern Hackathon requires a testnet deployment for submission, and Onyx testnet tokens cost nothing. Mainnet only becomes relevant for the Builder Retention Prize checkpoints after judging, which require real GNOT with real value — a decision for after there's a prize to protect.",
  },
  {
    q: "What happens if the Onyx testnet resets?",
    a: "State resets, same as any testnet. Every number on this site is a live query, so after a reset the pages will honestly show empty or unreachable states rather than stale cached numbers, until the realms are redeployed.",
  },
  {
    q: "Can I build on this right now?",
    a: "Yes — every realm path is public and the functions are plain exported Gno calls. See the Developer Hub for the exact import paths and call patterns.",
  },
  {
    q: "Where does this site get its data?",
    a: "Direct JSON-RPC queries to the Onyx RPC endpoint, the same way any Gno client talks to the chain — no backend, no cache, no mock data. If a page shows an unavailable state, the chain genuinely didn't answer, not a bug in the display.",
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <SectionHeading
        title="Frequently asked questions"
        body="Straight answers, including where the design still has real limits."
      />
      <div className="space-y-3">
        {FAQS.map((item, i) => (
          <Reveal key={item.q} delay={Math.min(i * 0.04, 0.3)}>
            <details className="card group p-5 open:pb-5">
              <summary className="cursor-pointer list-none font-medium marker:content-none">
                <span className="flex items-center justify-between gap-4">
                  {item.q}
                  <span className="shrink-0 text-[var(--muted)] transition-transform group-open:rotate-45">
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                {item.a}
              </p>
            </details>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
