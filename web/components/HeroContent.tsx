"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import LiveBlock from "@/components/landing/LiveBlock";

const ease = [0.32, 0.72, 0, 1] as const;
const container = { hidden: {}, show: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } } };
const item = {
  hidden: { opacity: 0, y: 24, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.9, ease } },
};

export default function HeroContent() {
  return (
    <motion.div variants={container} initial="hidden" animate="show" className="relative z-10 mx-auto max-w-3xl text-center">
      <motion.div variants={item} className="mb-8 flex justify-center">
        <LiveBlock />
      </motion.div>

      <motion.h1 variants={item} className="font-display text-[56px] sm:text-[76px] md:text-[96px]">
        Don&apos;t trust the number.
        <br />
        <span className="italic text-white/45">Check it.</span>
      </motion.h1>

      <motion.p variants={item} className="mx-auto mt-7 max-w-xl text-balance text-[17px] leading-relaxed text-[var(--dim)]">
        Randomness and prices for Gno.land that come with their own proof. A bonded beacon, a staked oracle, and an
        auditor that checks other teams&apos; results too. Anyone can recompute any answer, right in the browser.
      </motion.p>

      <motion.div variants={item} className="mt-10 flex flex-wrap items-center justify-center gap-3">
        <Link href="/verify" className="btn-primary">
          Open the Proof Room <span aria-hidden>→</span>
        </Link>
        <Link href="/attack" className="btn-ghost">
          Try to cheat it
        </Link>
      </motion.div>
    </motion.div>
  );
}
