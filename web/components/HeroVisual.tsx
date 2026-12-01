"use client";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useEffect } from "react";

export default function HeroVisual() {
  const rings = [0, 1, 2];

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 20 });
  const sy = useSpring(my, { stiffness: 60, damping: 20 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [8, -8]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-8, 8]);
  const translateX = useTransform(sx, [-0.5, 0.5], [-18, 18]);
  const translateY = useTransform(sy, [-0.5, 0.5], [-18, 18]);

  useEffect(() => {
    function onMove(e: MouseEvent) {
      mx.set(e.clientX / window.innerWidth - 0.5);
      my.set(e.clientY / window.innerHeight - 0.5);
    }
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [mx, my]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ perspective: 1000 }}>
      <motion.div
        className="absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 md:h-[760px] md:w-[760px]"
        style={{ rotateX, rotateY, x: translateX, y: translateY }}
      >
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
            opacity: 0.4,
          }}
          animate={{ scale: [1, 1.2, 1], rotate: [0, 45, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        />
      </motion.div>

      {/* drifting accent particles for a livelier backdrop */}
      {[...Array(5)].map((_, i) => (
        <motion.span
          key={i}
          className="absolute h-1 w-1 rounded-full"
          style={{
            left: `${15 + i * 18}%`,
            top: `${20 + ((i * 29) % 60)}%`,
            background: i % 2 === 0 ? "var(--accent-cyan)" : "var(--accent-violet)",
            boxShadow: "0 0 8px 1px currentColor",
          }}
          animate={{ y: [0, -24, 0], opacity: [0.2, 0.8, 0.2] }}
          transition={{
            duration: 5 + i,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.6,
          }}
        />
      ))}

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
