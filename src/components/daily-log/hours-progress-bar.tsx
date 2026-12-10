import { CalendarDays, CheckCircle2, Clock3 } from "lucide-react";
import type { OjtProgressSummary } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

interface HoursProgressBarProps {
  ownerName: string;
  progress: OjtProgressSummary;
  currentOjtWeek: number | null;
}

export function HoursProgressBar({
  ownerName,
  progress,
  currentOjtWeek,
}: HoursProgressBarProps) {
  return (
    <section
      aria-label="OJT rendered hours progress"
      className="rounded-lg border border-border bg-card px-4 py-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-2">
          {progress.isComplete ? (
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-status-success"
              aria-hidden="true"
            />
          ) : (
            <Clock3
              className="h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
          )}
          <span className="truncate text-sm font-semibold text-foreground">
            {ownerName}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-[11px] font-medium text-foreground tabular-nums">
            <CalendarDays
              className="h-3 w-3 text-muted-foreground"
              aria-hidden="true"
            />
            {currentOjtWeek ? `OJT Week ${currentOjtWeek}` : "Pre-OJT"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs tabular-nums">
          <span className="text-muted-foreground">
            <strong className="font-semibold text-foreground">
              {progress.totalRendered.toFixed(1)}
            </strong>{" "}
            / {progress.requiredHours.toFixed(0)} hrs
          </span>
          <span className="text-border" aria-hidden="true">
            |
          </span>
          <span
            className={cn(
              progress.isComplete
                ? "font-medium text-status-success"
                : "text-muted-foreground",
            )}
          >
            {progress.isComplete
              ? "Target met"
              : `${progress.remainingHours.toFixed(1)} left`}
          </span>
          <span className="rounded bg-secondary px-1.5 py-0.5 font-semibold text-foreground">
            {progress.percentComplete.toFixed(1)}%
          </span>
        </div>
      </div>

      <div
        role="progressbar"
        aria-valuenow={progress.totalRendered}
        aria-valuemin={0}
        aria-valuemax={progress.requiredHours}
        aria-label="Completed OJT hours"
        className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
            progress.isComplete ? "bg-status-success" : "bg-primary",
          )}
          style={{ width: `${progress.percentComplete}%` }}
        />
      </div>
    </section>
  );
}
