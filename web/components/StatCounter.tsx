"use client";

import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { useEffect } from "react";

export default function StatCounter({
  value,
  suffix = "",
  label,
}: {
  value: number | null;
  suffix?: string;
  label: string;
}) {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) => Math.round(v).toLocaleString());

  useEffect(() => {
    if (value === null) return;
    const controls = animate(count, value, { duration: 1.4, ease: "easeOut" });
    return controls.stop;
  }, [value, count]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
      className="text-center"
    >
      <div className="text-3xl font-semibold md:text-4xl">
        {value === null ? (
          <span className="text-[var(--muted)]">—</span>
        ) : (
          <>
            <motion.span>{rounded}</motion.span>
            {suffix}
          </>
        )}
      </div>
      <div className="mt-1 text-sm text-[var(--muted)]">{label}</div>
    </motion.div>
  );
}
