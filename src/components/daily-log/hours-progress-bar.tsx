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
      className="rounded-lg border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {progress.isComplete ? (
            <CheckCircle2
              className="h-4 w-4 text-status-success"
              aria-hidden="true"
            />
          ) : (
            <Clock3 className="h-4 w-4 text-primary" aria-hidden="true" />
          )}
          <span className="text-sm font-semibold text-foreground">
            {ownerName} · OJT Progress
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs font-medium text-foreground tabular-nums">
            <CalendarDays
              className="h-3.5 w-3.5 text-primary"
              aria-hidden="true"
            />
            {currentOjtWeek ? `OJT Week ${currentOjtWeek}` : "Pre-OJT"}
          </span>
          <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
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
        className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-secondary"
      >
        <div
          className={cn(
            "h-full rounded-full transition-all",
            progress.isComplete ? "bg-status-success" : "bg-primary",
          )}
          style={{ width: `${progress.percentComplete}%` }}
        />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="font-mono tabular-nums">
          <strong className="font-semibold text-foreground">
            {progress.totalRendered.toFixed(2)}
          </strong>{" "}
          / {progress.requiredHours.toFixed(2)} hrs rendered
        </span>
        <span className="font-mono tabular-nums">
          {progress.isComplete
            ? "Target hours reached"
            : `${progress.remainingHours.toFixed(2)} hrs remaining`}
        </span>
      </div>
    </section>
  );
}
