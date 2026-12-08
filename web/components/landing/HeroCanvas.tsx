"use client";

import { motion } from "framer-motion";
import { useEffect, useRef } from "react";

// Floating data labels around the headline, joined to the centre by dotted
// lines that carry small "packets" inward: inputs flowing into a result.
// Positions are fractions of the hero box so canvas lines and DOM labels
// line up at any size.
const NODES = [
  { x: 0.1, y: 0.22, label: "COMMIT", value: "7aca01eb…c09893" },
  { x: 0.2, y: 0.62, label: "BOND", value: "1.00 GNOT" },
  { x: 0.08, y: 0.84, label: "REVEAL", value: "2 of 2" },
  { x: 0.88, y: 0.2, label: "GNOT/USD", value: "stake-weighted" },
  { x: 0.8, y: 0.58, label: "SECURITY MARGIN", value: "cost > stake" },
  { x: 0.92, y: 0.84, label: "PROOF", value: "✓ recomputed" },
];
const CENTER = { x: 0.5, y: 0.52 };

const BLOBS = [
  { x: 0.22, y: 0.3, r: 0.5, c: "138,99,255", s: 1.0 },
  { x: 0.78, y: 0.25, r: 0.45, c: "76,125,255", s: 1.3 },
  { x: 0.62, y: 0.82, r: 0.42, c: "90,216,255", s: 0.8 },
  { x: 0.3, y: 0.85, r: 0.36, c: "214,107,255", s: 1.6 },
];

export default function HeroCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = true;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);

      // Slow-moving colour field.
      ctx.globalCompositeOperation = "lighter";
      BLOBS.forEach((b, i) => {
        const cx = (b.x + 0.07 * Math.sin(t * 0.00011 * b.s + i * 1.7)) * w;
        const cy = (b.y + 0.06 * Math.cos(t * 0.00013 * b.s + i)) * h;
        const r = b.r * Math.max(w, h) * (0.92 + 0.08 * Math.sin(t * 0.0004 + i));
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, `rgba(${b.c},0.20)`);
        g.addColorStop(0.5, `rgba(${b.c},0.06)`);
        g.addColorStop(1, `rgba(${b.c},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      });
      ctx.globalCompositeOperation = "source-over";

      // Network: only on wide screens, where the labels are shown.
      if (w < 1280) return;
      const cx = CENTER.x * w;
      const cy = CENTER.y * h;
      NODES.forEach((n, i) => {
        const nx = n.x * w;
        const ny = n.y * h;
        const grad = ctx.createLinearGradient(nx, ny, cx, cy);
        grad.addColorStop(0, "rgba(255,255,255,0.22)");
        grad.addColorStop(0.55, "rgba(255,255,255,0.05)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 5]);
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.lineTo(cx, cy);
        ctx.stroke();

        // Packet travelling inward, fading as it nears the result.
        const p = (t / 3200 + i * 0.29) % 1;
        const px = nx + (cx - nx) * p * 0.6;
        const py = ny + (cy - ny) * p * 0.6;
        const a = Math.sin(p * Math.PI) * 0.9;
        ctx.setLineDash([]);
        ctx.fillStyle = `rgba(90,216,255,${a})`;
        ctx.shadowColor = "rgba(90,216,255,0.9)";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });
    };

    const loop = (t: number) => {
      if (visible) draw(t);
      raf = requestAnimationFrame(loop);
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduce) draw(0);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    if (reduce) draw(0);
    else raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="dot-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,#000_20%,transparent_75%)]" />
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
      {NODES.map((n, i) => (
        <motion.div
          key={n.label}
          className="absolute hidden -translate-x-1/2 -translate-y-1/2 xl:block"
          style={{ left: `${n.x * 100}%`, top: `${n.y * 100}%` }}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1, y: [0, -6, 0] }}
          transition={{
            opacity: { delay: 0.6 + i * 0.12, duration: 0.6 },
            scale: { delay: 0.6 + i * 0.12, duration: 0.6, ease: [0.32, 0.72, 0, 1] },
            y: { duration: 5 + i * 0.7, repeat: Infinity, ease: "easeInOut", delay: i * 0.4 },
          }}
        >
          <div className="relative border border-white/15 bg-white/[0.04] px-3 py-1.5 backdrop-blur-sm">
            {[
              "-left-[3px] -top-[3px]",
              "-right-[3px] -top-[3px]",
              "-left-[3px] -bottom-[3px]",
              "-right-[3px] -bottom-[3px]",
            ].map((pos) => (
              <span key={pos} className={`absolute h-[5px] w-[5px] bg-[var(--accent-violet)] ${pos}`} />
            ))}
            <div className="eyebrow !text-[9.5px] !text-white/70">{n.label}</div>
            <div className="mono text-[11px] text-white/90">{n.value}</div>
          </div>
        </motion.div>
      ))}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[var(--background)]" />
    </div>
  );
}
