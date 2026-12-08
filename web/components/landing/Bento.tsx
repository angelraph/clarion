"use client";

import { motion } from "framer-motion";
import Spotlight from "./Spotlight";

const ease = [0.32, 0.72, 0, 1] as const;
const inView = { initial: "hidden", whileInView: "show", viewport: { once: true, margin: "-60px" } } as const;

function Head({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return (
    <div className="p-6 pb-0">
      <div className="eyebrow mb-3">{eyebrow}</div>
      <h3 className="text-xl font-medium tight">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--dim)]">{body}</p>
    </div>
  );
}

/** Cost to bias grows past the value at stake; only then can it fulfill. */
function MarginViz() {
  return (
    <motion.div {...inView} className="relative mx-6 mb-6 mt-8 h-40 rounded-xl border border-[var(--border)] bg-black/30 p-5">
      <div className="mono flex justify-between text-[10px] text-[var(--dim)]">
        <span>BONDED · COST TO BIAS</span>
        <span>STAKE AT RISK 3.0 GNOT</span>
      </div>
      <div className="relative mt-6 h-3 rounded-full bg-white/5">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full brand-gradient"
          variants={{ hidden: { width: "4%" }, show: { width: "86%", transition: { duration: 2.4, ease, delay: 0.3 } } }}
        />
        <div className="absolute -top-2 bottom-[-8px] left-[58%] w-px bg-[var(--warn)]" />
        <div className="mono absolute -bottom-6 left-[58%] -translate-x-1/2 text-[10px] text-[var(--warn)]">stake</div>
      </div>
      <motion.div
        className="mono absolute bottom-4 right-5 flex items-center gap-2 text-xs text-[var(--good)]"
        variants={{ hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0, transition: { delay: 2.1, duration: 0.5 } } }}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--good)]" /> cheating costs 4.4× what it could win
      </motion.div>
      <motion.div
        className="mono absolute bottom-4 left-5 text-xs text-[var(--dim)]"
        variants={{ hidden: { opacity: 1 }, show: { opacity: 0, transition: { delay: 1.6, duration: 0.3 } } }}
      >
        waiting for bonds…
      </motion.div>
    </motion.div>
  );
}

/** Seven submissions, a weighted median, one liar slashed. */
function OracleViz() {
  const pts = [48, 52, 50, 47, 51, 18, 49];
  return (
    <motion.svg viewBox="0 0 300 110" className="mx-6 mb-6 mt-6 w-[calc(100%-3rem)]" {...inView}>
      <motion.line
        x1="10" x2="290" y1="55" y2="55" stroke="var(--accent-cyan)" strokeDasharray="3 4" strokeWidth="1"
        variants={{ hidden: { pathLength: 0 }, show: { pathLength: 1, transition: { duration: 1.2, ease } } }}
      />
      <text x="290" y="48" textAnchor="end" className="mono" fontSize="9" fill="var(--accent-cyan)">weighted median</text>
      {pts.map((p, i) => {
        const liar = p < 30;
        const x = 30 + i * 40;
        const y = 105 - p;
        return (
          <g key={i}>
            <motion.circle
              cx={x} cy={y} r={liar ? 5 : 4}
              fill={liar ? "var(--bad)" : "#eceef4"}
              variants={{
                hidden: { opacity: 0, scale: 0 },
                show: { opacity: liar ? [0, 1, 1, 0.25] : 1, scale: 1, transition: { delay: 0.2 + i * 0.12, duration: liar ? 2.6 : 0.4, ease } },
              }}
            />
            {liar && (
              <motion.text
                x={x + 10} y={y + 3} fontSize="9" className="mono" fill="var(--bad)"
                variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { delay: 1.8 } } }}
              >
                slashed 50%
              </motion.text>
            )}
          </g>
        );
      })}
    </motion.svg>
  );
}

function Terminal() {
  const lines = [
    { t: "› verify_randomness(id: 1)", c: "text-white/80" },
    { t: "  reading 2 reveals from beacon/v5…", c: "text-[var(--dim)]" },
    { t: "  recomputed  3f9a…e21c", c: "text-[var(--dim)]" },
    { t: "  on-chain    3f9a…e21c", c: "text-[var(--dim)]" },
    { t: "  ✓ verified — safe to act on", c: "text-[var(--good)]" },
  ];
  return (
    <motion.div {...inView} className="mono mx-6 mb-6 mt-6 rounded-xl border border-[var(--border)] bg-black/40 p-4 text-[11.5px] leading-6">
      {lines.map((l, i) => (
        <motion.div
          key={i}
          className={l.c}
          variants={{ hidden: { opacity: 0, x: -6 }, show: { opacity: 1, x: 0, transition: { delay: 0.25 + i * 0.35, duration: 0.4 } } }}
        >
          {l.t}
        </motion.div>
      ))}
    </motion.div>
  );
}

function CertifiedViz() {
  const rows = [
    ["FairDrop raffles", "recomputed"],
    ["Tavern21 roulette", "recomputed"],
    ["Clarion beacon & Settle", "recomputed"],
  ];
  return (
    <motion.div {...inView} className="mx-6 mb-6 mt-6 space-y-2">
      {rows.map(([n, v], i) => (
        <motion.div
          key={n}
          className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-black/25 px-3 py-2 text-sm"
          variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { delay: 0.15 + i * 0.15, duration: 0.5, ease } } }}
        >
          <span>{n}</span>
          <span className="mono flex items-center gap-2 text-[11px] text-[var(--good)]">✓ {v}</span>
        </motion.div>
      ))}
    </motion.div>
  );
}

function AttackViz() {
  return (
    <motion.div {...inView} className="mx-6 mb-6 mt-6 rounded-xl border border-[var(--border)] bg-black/30 p-4">
      <div className="mono text-[11px] text-[var(--dim)]">ATTACK · withhold my reveal</div>
      <div className="mt-3 flex items-baseline gap-3">
        <motion.span
          className="mono text-2xl"
          variants={{ hidden: { color: "#eceef4" }, show: { color: "#ff6b85", transition: { delay: 1, duration: 0.4 } } }}
        >
          −1.00 GNOT
        </motion.span>
        <span className="text-xs text-[var(--dim)]">bond burned</span>
      </div>
      <motion.div
        className="mt-2 text-xs text-[var(--dim)]"
        variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { delay: 1.4 } } }}
      >
        Nobody gets it back, not even your other wallets. The result still lands.
      </motion.div>
    </motion.div>
  );
}

function ProofViz() {
  return (
    <motion.div {...inView} className="mx-6 mb-6 mt-6 flex items-center gap-3">
      {["inputs", "sha-256", "compare"].map((s, i) => (
        <motion.div
          key={s}
          className="flex flex-1 items-center gap-3"
          variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { delay: 0.2 + i * 0.3 } } }}
        >
          <div className={`mono flex-1 rounded-lg border px-2 py-2 text-center text-[11px] ${i === 2 ? "border-[var(--good)]/40 text-[var(--good)]" : "border-[var(--border)] text-[var(--dim)]"}`}>
            {i === 2 ? "✓ match" : s}
          </div>
          {i < 2 && <span className="text-[var(--dim)]">→</span>}
        </motion.div>
      ))}
    </motion.div>
  );
}

export default function Bento() {
  return (
    <div className="grid gap-4 md:grid-cols-6">
      <div className="md:col-span-4">
        <Spotlight href="/beacon">
          <Head
            eyebrow="Guaranteed fairness"
            title="Randomness that refuses to be cheap to cheat"
            body="Every commit-reveal scheme lets the last revealer walk away. Clarion prices that in: a request says what's riding on it, and the beacon won't fulfill until withholding would cost more than it could ever win."
          />
          <MarginViz />
        </Spotlight>
      </div>
      <div className="md:col-span-2">
        <Spotlight href="/verify">
          <Head eyebrow="Proof Room" title="Your browser does the math" body="Paste an ID. No wallet, no gas, no trust in this website." />
          <ProofViz />
        </Spotlight>
      </div>
      <div className="md:col-span-2">
        <Spotlight href="/certified">
          <Head eyebrow="Clarion Certified" title="It audits other teams too" body="Real draws from other projects, recomputed with their own rules." />
          <CertifiedViz />
        </Spotlight>
      </div>
      <div className="md:col-span-2">
        <Spotlight href="/attack">
          <Head eyebrow="Attack Lab" title="Try to cheat. Watch it cost you." body="Pick an attack and see exactly what you'd lose." />
          <AttackViz />
        </Spotlight>
      </div>
      <div className="md:col-span-2">
        <Spotlight href="/developers">
          <Head eyebrow="For AI agents" title="Agents check before they act" body="An MCP server so any agent can verify a number instead of believing it." />
          <Terminal />
        </Spotlight>
      </div>
      <div className="md:col-span-6">
        <Spotlight href="/oracle" className="grid md:grid-cols-2">
          <Head
            eyebrow="Staked oracle + Settle"
            title="Prices with skin in the game"
            body="Anyone can attest by staking GNOT. The realm stamps each sample with the block it arrived in, takes a stake-weighted median of fresh ones, and lets anyone prove a lie and collect the slashed stake. Settle turns that into a one-line YES/NO for prediction markets."
          />
          <OracleViz />
        </Spotlight>
      </div>
    </div>
  );
}
