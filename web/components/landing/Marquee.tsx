const ITEMS = [
  "Bonded commit-reveal",
  "Stake-weighted median",
  "Slashing with proof",
  "Timelocked parameters",
  "Recheck on-chain",
  "Audits FairDrop",
  "Audits Tavern21",
  "MCP for AI agents",
  "Settle for prediction markets",
  "Zero off-chain servers",
];

export default function Marquee() {
  const row = [...ITEMS, ...ITEMS];
  return (
    <div className="fade-x overflow-hidden border-y border-[var(--border)] py-4">
      <div className="marquee flex w-max gap-10">
        {row.map((t, i) => (
          <span key={i} className="mono flex items-center gap-10 whitespace-nowrap text-xs uppercase tracking-[0.14em] text-[var(--dim)]">
            {t}
            <span className="text-[var(--accent-violet)]">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
