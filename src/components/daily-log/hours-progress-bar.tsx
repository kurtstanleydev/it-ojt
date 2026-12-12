import type { OjtProgressSummary } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

interface HoursProgressBarProps {
  ownerName: string;
  progress: OjtProgressSummary;
  currentOjtWeek: number | null;
  showOwner?: boolean;
}

export function HoursProgressBar({
  ownerName,
  progress,
  currentOjtWeek,
  showOwner = false,
}: HoursProgressBarProps) {
  return (
    <section
      aria-label="OJT rendered hours progress"
      className="space-y-2 rounded-xl border border-border bg-surface px-4 py-3"
    >
      <div className="flex items-baseline justify-between gap-3 text-xs tabular-nums">
        <div className="flex min-w-0 items-baseline gap-2">
          {showOwner ? (
            <span className="truncate font-semibold text-foreground">
              {ownerName}
            </span>
          ) : null}
          <span className="shrink-0 font-mono text-muted-foreground">
            <strong className="font-semibold text-foreground">
              {progress.totalRendered.toFixed(1)}
            </strong>{" "}
            / {progress.requiredHours.toFixed(0)}h
          </span>
          {currentOjtWeek ? (
            <span className="hidden rounded-full bg-subtle px-2 py-0.5 font-mono text-[10.5px] text-muted-foreground sm:inline">
              OJT Week {currentOjtWeek}
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-baseline gap-2 font-mono text-muted-foreground">
          <span
            className={cn(
              progress.isComplete
                ? "font-medium text-status-success"
                : "text-muted-foreground",
            )}
          >
            {progress.isComplete
              ? "Complete"
              : `${progress.remainingHours.toFixed(1)}h left`}
          </span>
          <span className="font-semibold text-foreground">
            {progress.percentComplete.toFixed(0)}%
          </span>
        </div>
      </div>

      <div
        role="progressbar"
        aria-valuenow={progress.totalRendered}
        aria-valuemin={0}
        aria-valuemax={progress.requiredHours}
        aria-label="Completed OJT hours"
        className="h-1.5 w-full overflow-hidden rounded-full bg-subtle"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-300",
            progress.isComplete ? "bg-status-success" : "bg-primary",
          )}
          style={{ width: `${Math.min(100, progress.percentComplete)}%` }}
        />
      </div>
    </section>
  );
}
