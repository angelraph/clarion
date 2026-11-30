"use client";

import { motion } from "framer-motion";

export default function HeroVisual() {
  const rings = [0, 1, 2];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 md:h-[760px] md:w-[760px]">
        {rings.map((i) => (
          <motion.div
            key={i}
            className="absolute inset-0 rounded-full border"
            style={{
              borderColor: "rgba(123,77,255,0.18)",
              inset: `${i * 60}px`,
            }}
            animate={{ rotate: 360 }}
            transition={{
              duration: 40 + i * 20,
              repeat: Infinity,
              ease: "linear",
            }}
          >
            <motion.span
              className="absolute h-2.5 w-2.5 rounded-full"
              style={{
                top: -5,
                left: "50%",
                background:
                  i === 0
                    ? "var(--accent-cyan)"
                    : i === 1
                    ? "var(--accent-blue)"
                    : "var(--accent-magenta)",
                boxShadow: "0 0 16px 2px currentColor",
              }}
            />
          </motion.div>
        ))}
        <motion.div
          className="absolute inset-0 m-auto h-40 w-40 rounded-3xl"
          style={{
            background:
              "linear-gradient(135deg, var(--accent-violet), var(--accent-blue), var(--accent-cyan))",
            filter: "blur(40px)",
            opacity: 0.35,
          }}
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 0%, var(--background) 72%)",
        }}
      />
    </div>
  );
}
