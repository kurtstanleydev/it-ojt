import { CheckCircle2 } from "lucide-react";
import type { OjtProgressSummary } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

interface HoursProgressBarProps {
  ownerName: string;
  progress: OjtProgressSummary;
  currentOjtWeek: number | null;
  compactMobile?: boolean;
}

export function HoursProgressBar({
  ownerName,
  progress,
  currentOjtWeek,
  compactMobile = false,
}: HoursProgressBarProps) {
  return (
    <section
      aria-label="OJT rendered hours progress"
      className={cn(
        "rounded-xl border border-border/80 bg-surface/90 shadow-[var(--shadow-card)] sm:rounded-[0.875rem] sm:px-5 sm:py-4",
        compactMobile ? "px-3 py-2" : "px-3.5 py-2.5",
      )}
    >
      <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              "truncate font-semibold tracking-[-0.01em] text-foreground sm:text-[15px]",
              compactMobile ? "hidden sm:inline" : undefined,
            )}
          >
            {ownerName}
          </span>
          <span
            className={cn(
              "shrink-0 items-center rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-primary tabular-nums",
              compactMobile ? "hidden sm:inline-flex" : "inline-flex",
            )}
          >
            {currentOjtWeek ? `OJT Week ${currentOjtWeek}` : "Pre-OJT"}
          </span>
          {compactMobile ? (
            <span className="truncate font-mono text-xs text-muted-foreground sm:hidden">
              <strong className="font-semibold text-foreground">
                {progress.totalRendered.toFixed(1)}
              </strong>{" "}
              / {progress.requiredHours.toFixed(0)} hrs
              <span className="ml-1.5 text-[11px]">
                {progress.isComplete
                  ? "· Done"
                  : `· ${progress.remainingHours.toFixed(0)}h left`}
              </span>
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-baseline gap-x-4">
          <span className="hidden text-muted-foreground sm:inline">
            <strong className="font-mono text-sm font-semibold text-foreground">
              {progress.totalRendered.toFixed(1)}
            </strong>{" "}
            / {progress.requiredHours.toFixed(0)} hrs
          </span>

          <span
            className={cn(
              "hidden items-center gap-1 font-medium sm:inline-flex",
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

          <span className="font-mono font-semibold text-primary sm:text-foreground">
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
        className={cn(
          "h-1.5 w-full overflow-hidden rounded-full bg-subtle sm:mt-3 sm:h-2",
          compactMobile ? "mt-1.5" : "mt-2",
        )}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-300 ease-[var(--ease-out)] motion-reduce:transition-none",
            progress.isComplete ? "bg-status-success" : "bg-primary",
          )}
          style={{ width: `${progress.percentComplete}%` }}
        />
      </div>

      {!compactMobile ? (
        <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-muted-foreground tabular-nums sm:hidden">
          <span>
            <strong className="font-semibold text-foreground">
              {progress.totalRendered.toFixed(1)}
            </strong>{" "}
            / {progress.requiredHours.toFixed(0)} hrs
          </span>
          <span>
            {progress.isComplete
              ? "Target reached"
              : `${progress.remainingHours.toFixed(1)} hrs left`}
          </span>
        </div>
      ) : null}
    </section>
  );
}
