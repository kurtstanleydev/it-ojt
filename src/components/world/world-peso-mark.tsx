"use client";

import { cn } from "@/lib/utils";

/**
 * Crisp geometric Philippine Peso symbol (₱) that matches JetBrains Mono cap-height.
 * Avoids OS symbol-font fallback blobs when rendered inside `font-mono` text on Windows/Android.
 */
export function PesoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 14"
      fill="none"
      aria-hidden="true"
      className={cn("inline-block h-[0.92em] w-auto shrink-0 align-[-0.08em]", className)}
    >
      <path
        d="M3.2 12.2V2.2h3.45a2.65 2.65 0 0 1 0 5.3H3.2M1.5 4.2h7.8M1.5 6.1h7.8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PesoAmount({
  value,
  prefix = "",
  className,
  markClassName,
}: {
  value: number;
  prefix?: string;
  className?: string;
  markClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-baseline gap-[0.12em] tabular-nums", className)}>
      {prefix ? <span>{prefix}</span> : null}
      <PesoMark className={markClassName} />
      <span>{value.toLocaleString()}</span>
    </span>
  );
}
