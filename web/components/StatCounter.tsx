"use client";

import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { useEffect } from "react";

export default function StatCounter({ value, suffix = "", label }: { value: number | null; suffix?: string; label: string }) {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) => Math.round(v).toLocaleString());

  useEffect(() => {
    if (value === null) return;
    const controls = animate(count, value, { duration: 1.6, ease: [0.32, 0.72, 0, 1] });
    return controls.stop;
  }, [value, count]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, ease: [0.32, 0.72, 0, 1] }}
      className="px-6 py-8 text-left"
    >
      <div className="font-display text-5xl md:text-6xl">
        {value === null ? (
          <span className="text-[var(--dim)]">—</span>
        ) : (
          <>
            <motion.span>{rounded}</motion.span>
            {suffix}
          </>
        )}
      </div>
      <div className="eyebrow mt-3">{label}</div>
    </motion.div>
  );
}
