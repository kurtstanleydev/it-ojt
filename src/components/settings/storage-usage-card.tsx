import { HardDrive } from "lucide-react";
import type { WorkspaceStorageUsage } from "@/lib/workspace/storage-usage";
import { cn } from "@/lib/utils";

interface StorageUsageCardProps {
  usage: WorkspaceStorageUsage;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function StorageUsageCard({ usage }: StorageUsageCardProps) {
  const barTone =
    usage.percentUsed >= 90
      ? "bg-destructive"
      : usage.percentUsed >= 75
        ? "bg-amber-500"
        : "bg-primary";

  const pillTone =
    usage.percentUsed >= 90
      ? "bg-destructive/10 text-destructive"
      : usage.percentUsed >= 75
        ? "bg-amber-500/12 text-amber-700 dark:text-amber-300"
        : "bg-subtle text-muted-foreground";

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2">
          <HardDrive
            className="h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Storage usage
            </h2>
            <p className="text-xs text-muted-foreground">
              Tracked photo uploads against the 1 GB free storage tier.
            </p>
          </div>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums",
            pillTone,
          )}
        >
          {usage.percentUsed.toFixed(1)}% used
        </span>
      </div>

      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-2 font-mono text-xs tabular-nums">
          <span className="font-semibold text-foreground">
            {formatBytes(usage.totalBytes)}
          </span>
          <span className="text-muted-foreground">
            of {formatBytes(usage.quotaBytes)}
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Storage quota used"
          aria-valuenow={usage.percentUsed}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 w-full overflow-hidden rounded-full bg-subtle"
        >
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-300",
              barTone,
            )}
            style={{ width: `${Math.max(usage.totalBytes > 0 ? 1.5 : 0, usage.percentUsed)}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11.5px] text-muted-foreground">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums">
            <span>
              Official docs:{" "}
              <strong className="font-medium text-foreground">
                {usage.officialCount}
              </strong>{" "}
              ({formatBytes(usage.officialBytes)})
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Team feed:{" "}
              <strong className="font-medium text-foreground">
                {usage.feedCount}
              </strong>{" "}
              ({formatBytes(usage.feedBytes)})
            </span>
          </div>
          <span className="text-[11px]">
            Excludes ~10–15% WebP thumbnail overhead
          </span>
        </div>
      </div>
    </section>
  );
}
