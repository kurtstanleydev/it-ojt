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
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 34 34"
      className="-rotate-90"
      aria-hidden="true"
    >
      <circle
        cx="17"
        cy="17"
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="text-border"
      />
      <circle
        cx="17"
        cy="17"
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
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

  return (
    <Link
      href={`/day/${liveToday}`}
      title={`Log today · ${progress.totalRendered.toFixed(1)} / ${progress.requiredHours.toFixed(0)} hrs (${progress.percentComplete.toFixed(1)}%)`}
      className={cn(
        "group block border-t border-border pt-2.5 transition-opacity duration-120 hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        collapsed ? "mx-auto" : "px-1.5",
      )}
    >
      {collapsed ? (
        <div className="relative flex h-[34px] w-[34px] items-center justify-center">
          <SidebarProgressRing
            percent={progress.percentComplete}
            isComplete={progress.isComplete}
          />
          <span className="absolute font-mono text-[8.5px] font-semibold text-foreground tabular-nums">
            {roundedPercent}%
          </span>
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-medium text-foreground">
              {currentOjtWeek ? `Week ${currentOjtWeek}` : "OJT Hours"}
            </span>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {progress.percentComplete.toFixed(0)}%
            </span>
          </div>

          <div className="h-1 w-full overflow-hidden rounded-sm bg-border">
            <div
              className={cn(
                "h-full",
                progress.isComplete ? "bg-status-success" : "bg-primary",
              )}
              style={{ width: `${Math.min(100, progress.percentComplete)}%` }}
            />
          </div>

          <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
            <span>
              <strong className="font-medium text-foreground">
                {progress.totalRendered.toFixed(1)}
              </strong>{" "}
              / {progress.requiredHours.toFixed(0)}h
            </span>
            <span>
              {progress.isComplete
                ? "Done"
                : `${progress.remainingHours.toFixed(0)}h left`}
            </span>
          </div>
          {!progress.isComplete && progress.pace ? (
            <p className="truncate font-mono text-[10px] text-muted-foreground tabular-nums">
              Est. {formatShortCalendarDate(progress.pace.estimatedCompletionDate)}
            </p>
          ) : null}
        </div>
      )}
    </Link>
  );
}
