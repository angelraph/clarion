"use client";

import Link from "next/link";
import { ReactNode, useRef } from "react";

/** A card whose soft glow follows the cursor. */
export default function Spotlight({
  children,
  className = "",
  href,
}: {
  children: ReactNode;
  className?: string;
  href?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  const body = (
    <div ref={ref} onMouseMove={onMove} className={`card card-hover spotlight h-full overflow-hidden ${className}`}>
      {children}
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}
