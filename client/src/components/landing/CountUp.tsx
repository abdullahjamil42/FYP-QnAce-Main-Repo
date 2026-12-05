"use client";

import { useEffect, useState } from "react";
import { prefersReducedMotion, useInView } from "./useReveal";

/** Counts from 0 to `to` the first time it scrolls into view. */
export default function CountUp({ to, ms = 900 }: { to: number; ms?: number }) {
  const [ref, seen] = useInView<HTMLSpanElement>(0.6);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen) return;
    if (prefersReducedMotion()) {
      setN(to);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, to, ms]);
  return (
    <span ref={ref} className="tabular-nums">
      {n}
    </span>
  );
}
