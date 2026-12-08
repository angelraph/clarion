"use client";

import { motion } from "framer-motion";

const draw = {
  hidden: { pathLength: 0, opacity: 0 },
  show: (i: number) => ({
    pathLength: 1,
    opacity: 1,
    transition: { pathLength: { delay: 0.15 * i, duration: 1.1, ease: [0.32, 0.72, 0, 1] as const }, opacity: { delay: 0.15 * i, duration: 0.2 } },
  }),
};

function Art({ kind }: { kind: number }) {
  const s = { stroke: "currentColor", strokeWidth: 1.2, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <motion.svg viewBox="0 0 120 90" className="h-24 w-full text-white/70" initial="hidden" whileInView="show" viewport={{ once: true, margin: "-80px" }}>
      {kind === 0 && (
        <>
          {/* sealed envelope, isometric */}
          <motion.path {...s} variants={draw} custom={0} d="M20 40 L60 20 L100 40 L60 60 Z" />
          <motion.path {...s} variants={draw} custom={1} d="M20 40 L20 62 L60 82 L100 62 L100 40" />
          <motion.path {...s} variants={draw} custom={2} d="M60 60 L60 82" />
          <motion.path {...s} variants={draw} custom={3} d="M52 44 L60 40 L68 44 L60 48 Z" className="text-[var(--accent-violet)]" stroke="var(--accent-violet)" />
        </>
      )}
      {kind === 1 && (
        <>
          {/* stacked coins */}
          {[62, 50, 38].map((y, i) => (
            <g key={y}>
              <motion.ellipse {...s} variants={draw} custom={i} cx="60" cy={y} rx="30" ry="10" />
              <motion.path {...s} variants={draw} custom={i + 0.5} d={`M30 ${y} L30 ${y + 8} A30 10 0 0 0 90 ${y + 8} L90 ${y}`} />
            </g>
          ))}
          <motion.path variants={draw} custom={3} d="M52 38 L68 38" stroke="var(--accent-cyan)" strokeWidth={1.4} fill="none" />
        </>
      )}
      {kind === 2 && (
        <>
          {/* opened envelope with secret lifting out */}
          <motion.path {...s} variants={draw} custom={0} d="M20 50 L20 72 L60 88 L100 72 L100 50" />
          <motion.path {...s} variants={draw} custom={1} d="M20 50 L60 30 L100 50" />
          <motion.path {...s} variants={draw} custom={2} d="M40 46 L40 14 L80 6 L80 38" />
          <motion.path variants={draw} custom={3} d="M48 20 L72 15 M48 28 L66 24" stroke="var(--accent-cyan)" strokeWidth={1.4} fill="none" strokeLinecap="round" />
        </>
      )}
      {kind === 3 && (
        <>
          {/* shield with check */}
          <motion.path {...s} variants={draw} custom={0} d="M60 8 L92 20 L92 46 C92 66 78 78 60 86 C42 78 28 66 28 46 L28 20 Z" />
          <motion.path {...s} variants={draw} custom={1} d="M60 18 L82 26 L82 46 C82 60 72 70 60 76 C48 70 38 60 38 46 L38 26 Z" opacity={0.4} />
          <motion.path variants={draw} custom={2} d="M47 46 L56 55 L74 36" stroke="var(--good)" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </motion.svg>
  );
}

const STEPS = [
  { n: "01", t: "Commit", b: "Each participant locks in a hash of a secret. Nobody, including us, can see what's inside." },
  { n: "02", t: "Bond", b: "They put real GNOT behind it. The beacon won't finish until bonds outweigh what the result is worth." },
  { n: "03", t: "Reveal", b: "Secrets open and get combined. Go quiet after committing and your bond goes to the people who showed up." },
  { n: "04", t: "Verify", b: "Every input is public. Your browser, any realm, or an AI agent can redo the math and compare." },
];

export default function HowItWorks() {
  return (
    <div className="relative grid gap-px overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2 lg:grid-cols-4">
      {STEPS.map((s, i) => (
        <motion.div
          key={s.n}
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, delay: i * 0.1, ease: [0.32, 0.72, 0, 1] }}
          className="group relative bg-[var(--background)] p-6 transition-colors hover:bg-[var(--surface)]"
        >
          <div className="mb-6 flex items-center justify-between">
            <span className="mono text-[11px] text-[var(--dim)]">{s.n}</span>
            {i < 3 && <span className="mono text-[11px] text-[var(--dim)] transition-transform group-hover:translate-x-1">→</span>}
          </div>
          <Art kind={i} />
          <h3 className="mt-6 text-lg font-medium tight">{s.t}</h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{s.b}</p>
        </motion.div>
      ))}
    </div>
  );
}
