"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getTodayInManila } from "@/lib/time";
import {
  formatShortCalendarDate,
  type OjtProgressSummary,
} from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

interface SidebarProgressWidgetProps {
  progress: OjtProgressSummary;
  currentOjtWeek: number | null;
  todayManila: string;
  collapsed: boolean;
}

function SidebarProgressRing({
  percent,
  isComplete,
}: {
  percent: number;
  isComplete: boolean;
}) {
  const radius = 14.5;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 36 36"
      className="-rotate-90"
      aria-hidden="true"
    >
      <circle
        cx="18"
        cy="18"
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.25"
        className="text-border"
      />
      <circle
        cx="18"
        cy="18"
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        className={isComplete ? "text-status-success" : "text-primary"}
      />
    </svg>
  );
}

export function SidebarProgressWidget({
  progress,
  currentOjtWeek,
  todayManila,
  collapsed,
}: SidebarProgressWidgetProps) {
  const [liveToday, setLiveToday] = useState(todayManila);
  const roundedPercent = Math.round(progress.percentComplete);

  useEffect(() => {
    function syncToday() {
      const current = getTodayInManila();
      setLiveToday((prev) => (prev === current ? prev : current));
    }
    syncToday();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        syncToday();
      }
    };
    window.addEventListener("focus", syncToday);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("focus", syncToday);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const summaryLabel = `${currentOjtWeek ? `Week ${currentOjtWeek} · ` : ""}${progress.totalRendered.toFixed(1)}/${progress.requiredHours.toFixed(0)}h (${roundedPercent}%)`;

  if (collapsed) {
    return (
      <Link
        href={`/day/${liveToday}`}
        aria-label={`Log today: ${summaryLabel}`}
        className="group relative mx-auto flex h-10 w-10 items-center justify-center rounded-lg transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="relative flex h-[36px] w-[36px] items-center justify-center">
          <SidebarProgressRing
            percent={progress.percentComplete}
            isComplete={progress.isComplete}
          />
          <span className="absolute font-mono text-[9px] font-semibold text-foreground tabular-nums">
            {roundedPercent}%
          </span>
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-[calc(100%+10px)] z-40 hidden whitespace-nowrap rounded-md border border-border bg-surface px-2.5 py-1 font-mono text-[11px] font-medium text-foreground opacity-0 shadow-[var(--shadow-popover)] transition-opacity duration-120 tabular-nums [@media(hover:hover)_and_(pointer:fine)]:block [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
        >
          {summaryLabel}
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={`/day/${liveToday}`}
      title={`Log today · ${summaryLabel}`}
      className="group block rounded-lg border border-border/80 bg-canvas/70 px-2.5 py-2 transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:hover:border-border [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="font-medium text-foreground">
            {currentOjtWeek ? `Week ${currentOjtWeek}` : "OJT Hours"}
          </span>
          <span className="font-mono text-[11px] font-medium text-muted-foreground tabular-nums">
            {progress.percentComplete.toFixed(0)}%
          </span>
        </div>

        <div className="h-[3px] w-full overflow-hidden rounded-full bg-border">
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-300",
              progress.isComplete ? "bg-status-success" : "bg-primary",
            )}
            style={{ width: `${Math.min(100, progress.percentComplete)}%` }}
          />
        </div>

        <div className="flex items-center justify-between font-mono text-[10.5px] text-muted-foreground tabular-nums">
          <span>
            <strong className="font-semibold text-foreground">
              {progress.totalRendered.toFixed(1)}
            </strong>
            /{progress.requiredHours.toFixed(0)}h
          </span>
          <span>
            {progress.isComplete
              ? "Done"
              : `${progress.remainingHours.toFixed(0)}h left`}
          </span>
        </div>

        {!progress.isComplete && progress.pace ? (
          <p className="truncate font-mono text-[10px] text-muted-foreground/85 tabular-nums">
            Est. {formatShortCalendarDate(progress.pace.estimatedCompletionDate)}
          </p>
        ) : null}
      </div>
    </Link>
  );
}
