"use client";

import Link from "next/link";
import { motion } from "framer-motion";

const container = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.12, delayChildren: 0.05 },
  },
};

const item = {
  hidden: { opacity: 0, y: 22 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: [0.21, 0.47, 0.32, 0.98] as const },
  },
};

export default function HeroContent() {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="relative z-10 mx-auto max-w-3xl"
    >
      <motion.div
        variants={item}
        className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)]/80 px-3.5 py-1.5 text-xs text-[var(--muted)]"
      >
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--good)] opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--good)]" />
        </span>
        Live on Gno.land · Onyx testnet
      </motion.div>

      <motion.h1
        variants={item}
        className="text-4xl font-semibold tracking-tight md:text-6xl"
      >
        On-chain randomness and
        <br />
        <span className="brand-gradient-text">price feeds for Gno.land.</span>
      </motion.h1>

      <motion.p
        variants={item}
        className="mx-auto mt-5 max-w-xl text-balance text-[var(--muted)] md:text-lg"
      >
        Clearcast is an on-chain randomness beacon and multi-attester price
        oracle for Gno.land. Every realm calls it directly — no off-chain
        agent, no API key, no separate frontend required.
      </motion.p>

      <motion.div
        variants={item}
        className="mt-8 flex flex-wrap items-center justify-center gap-3"
      >
        <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
          <Link
            href="/beacon"
            className="brand-gradient inline-block rounded-lg px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-[var(--accent-violet)]/20"
          >
            Explore the Beacon
          </Link>
        </motion.div>
        <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
          <Link
            href="/oracle"
            className="inline-block rounded-lg border border-[var(--border)] px-5 py-2.5 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--surface-raised)]"
          >
            View Price Feeds
          </Link>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
