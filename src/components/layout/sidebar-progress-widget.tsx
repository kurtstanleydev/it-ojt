"use client";

import { CheckCircle2, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getTodayInManila } from "@/lib/time";
import type { OjtProgressSummary } from "@/lib/timeline/grouping";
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
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <svg
      width="38"
      height="38"
      viewBox="0 0 38 38"
      className="-rotate-90"
      aria-hidden="true"
    >
      <circle
        cx="19"
        cy="19"
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        className="text-border"
      />
      <circle
        cx="19"
        cy="19"
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        className={cn(
          "transition-[stroke-dashoffset] duration-300 ease-[var(--ease-out)]",
          isComplete ? "text-status-success" : "text-primary",
        )}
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
        "group pressable block rounded-xl border border-border/80 bg-surface/90 shadow-[var(--shadow-card)] transition-colors hover:border-primary/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        collapsed ? "mx-auto p-1.5" : "p-3",
      )}
    >
      {collapsed ? (
        <div className="relative flex h-[38px] w-[38px] items-center justify-center">
          <SidebarProgressRing
            percent={progress.percentComplete}
            isComplete={progress.isComplete}
          />
          <span className="absolute font-mono text-[9px] font-semibold text-foreground tabular-nums">
            {roundedPercent}%
          </span>
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              {progress.isComplete ? (
                <CheckCircle2
                  className="h-3.5 w-3.5 text-status-success"
                  aria-hidden="true"
                />
              ) : null}
              {currentOjtWeek ? `OJT Week ${currentOjtWeek}` : "OJT Progress"}
            </span>
            <span className="font-mono text-[11px] font-semibold text-primary tabular-nums">
              {progress.percentComplete.toFixed(1)}%
            </span>
          </div>

          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-300 ease-[var(--ease-out)] motion-reduce:transition-none",
                progress.isComplete ? "bg-status-success" : "bg-primary",
              )}
              style={{ width: `${progress.percentComplete}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
            <span>
              <strong className="font-semibold text-foreground">
                {progress.totalRendered.toFixed(1)}
              </strong>{" "}
              / {progress.requiredHours.toFixed(0)} hrs
            </span>
            <span className="inline-flex items-center gap-0.5 transition-colors group-hover:text-primary">
              {progress.isComplete
                ? "Complete"
                : `${progress.remainingHours.toFixed(1)} left`}
              <ChevronRight
                className="h-3 w-3 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>
      )}
    </Link>
  );
}
