import { CheckCircle2 } from "lucide-react";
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
      className="surface-card px-5 py-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[15px] font-semibold tracking-[-0.01em] text-foreground">
            {ownerName}
          </span>
          <span className="inline-flex shrink-0 items-center rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium text-primary tabular-nums">
            {currentOjtWeek ? `OJT Week ${currentOjtWeek}` : "Pre-OJT"}
          </span>
        </div>

        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs tabular-nums">
          <span className="text-muted-foreground">
            <strong className="font-mono text-sm font-semibold text-foreground">
              {progress.totalRendered.toFixed(1)}
            </strong>{" "}
            / {progress.requiredHours.toFixed(0)} hrs
          </span>

          <span
            className={cn(
              "inline-flex items-center gap-1 font-medium",
              progress.isComplete
                ? "text-status-success"
                : "text-muted-foreground",
            )}
          >
            {progress.isComplete ? (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : null}
            {progress.isComplete
              ? "Target reached"
              : `${progress.remainingHours.toFixed(1)} hrs left`}
          </span>

          <span className="font-mono font-semibold text-foreground">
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
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-subtle"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-300 ease-[var(--ease-out)] motion-reduce:transition-none",
            progress.isComplete ? "bg-status-success" : "bg-primary",
          )}
          style={{ width: `${progress.percentComplete}%` }}
        />
      </div>
    </section>
  );
}
