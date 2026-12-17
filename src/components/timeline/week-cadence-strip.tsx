"use client";

import type { DayBucketModel } from "@/lib/timeline/grouping";
import type { TimelineScope } from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";

const DOW_LABELS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
const DAILY_TARGET_HOURS = 8;

interface WeekCadenceStripProps {
  days: DayBucketModel[];
  scope: TimelineScope;
  todayManila: string;
}

export function WeekCadenceStrip({
  days,
  scope,
  todayManila,
}: WeekCadenceStripProps) {
  function scrollToDay(date: string) {
    const el = document.getElementById(`day-card-${date}`);
    if (!el) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "start",
    });
  }

  return (
    <nav
      aria-label="Week days overview"
      className="grid grid-cols-7 gap-1 sm:gap-2"
    >
      {days.map((day, idx) => {
        const isToday = day.date === todayManila;
        const hasActivity = day.logs.length > 0 || day.photoCount > 0;
        const fillPct = Math.min(
          100,
          Math.round((day.renderedHours / DAILY_TARGET_HOURS) * 100),
        );
        const hasRejected =
          scope === "mine" && day.photos.some((p) => p.status === "rejected");
        const hasPending =
          scope === "mine" &&
          !hasRejected &&
          day.photos.some((p) => p.status === "pending");

        return (
          <button
            key={day.date}
            type="button"
            onClick={() => scrollToDay(day.date)}
            className={cn(
              "relative flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-center font-mono tabular-nums transition-[transform,border-color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-2 sm:py-2.5",
              isToday
                ? "border-primary/50 bg-accent-soft"
                : hasActivity
                  ? "border-border bg-surface [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/25"
                  : "border-border/60 bg-surface/40 opacity-65 [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-100",
            )}
          >
            <span
              className={cn(
                "text-[9px] font-semibold tracking-[0.04em] sm:text-[10px]",
                isToday ? "text-primary" : "text-muted-foreground",
              )}
            >
              {DOW_LABELS[idx] ?? "DAY"}
            </span>

            <span className="text-[13px] font-bold leading-none text-foreground sm:text-[15px]">
              {Number(day.date.slice(8, 10))}
            </span>

            <span className="text-[10px] font-medium leading-none text-muted-foreground sm:text-[11px]">
              {day.renderedHours > 0 ? `${day.renderedHours.toFixed(1)}h` : "—"}
            </span>

            <span
              aria-hidden="true"
              className="mt-0.5 h-1 w-full max-w-[44px] overflow-hidden rounded-full bg-subtle"
            >
              <span
                className={cn(
                  "block h-full rounded-full",
                  hasRejected
                    ? "bg-destructive"
                    : hasPending
                      ? "bg-amber-500"
                      : "bg-primary",
                )}
                style={{ width: `${hasActivity ? Math.max(18, fillPct) : 0}%` }}
              />
            </span>
          </button>
        );
      })}
    </nav>
  );
}
