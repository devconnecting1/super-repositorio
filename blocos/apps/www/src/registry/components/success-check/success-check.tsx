"use client";

import { cn } from "cn";
import { useEffect, useState } from "react";

export function SuccessCheck({ label = "Tudo certo", className }: { label?: string; className?: string }) {
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const stroke = cn(
    "transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none",
    drawn ? "[stroke-dashoffset:0]" : "[stroke-dashoffset:1]",
  );

  return (
    <svg
      viewBox="0 0 52 52"
      role="img"
      aria-label={label}
      fill="none"
      className={cn("size-16 text-emerald-600 dark:text-emerald-400", className)}
    >
      <circle
        cx="26"
        cy="26"
        r="23"
        pathLength={1}
        strokeDasharray={1}
        stroke="currentColor"
        strokeWidth="3"
        className={stroke}
      />
      <path
        d="M15 27l7.5 7.5L38 19"
        pathLength={1}
        strokeDasharray={1}
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn(stroke, "delay-300")}
      />
    </svg>
  );
}
