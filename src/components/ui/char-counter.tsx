"use client";

import { cn } from "@/lib/utils";

interface CharCounterProps {
  current: number;
  max: number;
  className?: string;
  alwaysShow?: boolean;
}

export function CharCounter({
  current,
  max,
  className,
  alwaysShow = false,
}: CharCounterProps) {
  if (!alwaysShow && current === 0) return null;
  const ratio = max > 0 ? current / max : 0;
  const tone =
    ratio >= 0.98
      ? "text-destructive font-medium"
      : ratio >= 0.85
        ? "text-amber-600 dark:text-amber-400 font-medium"
        : "text-muted-foreground/80";

  return (
    <span
      aria-live="polite"
      className={cn(
        "font-mono text-[10.5px] tabular-nums transition-colors duration-120",
        tone,
        className,
      )}
    >
      {current.toLocaleString()}/{max.toLocaleString()}
    </span>
  );
}
