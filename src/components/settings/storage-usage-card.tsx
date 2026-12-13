"use client";

import { AlertCircle, Check, HardDrive, Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { confirmAction } from "@/lib/ui/confirm";
import type { WorkspaceStorageUsage } from "@/lib/workspace/storage-usage";
import { cn } from "@/lib/utils";

interface StorageUsageCardProps {
  usage: WorkspaceStorageUsage;
}

const PRUNE_WINDOWS = [30, 60, 90] as const;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function StorageUsageCard({ usage }: StorageUsageCardProps) {
  const router = useRouter();
  const [pruneOpen, setPruneOpen] = useState(false);
  const [selectedDays, setSelectedDays] = useState<30 | 60 | 90>(60);
  const [preview, setPreview] = useState<{
    olderThanDays: number;
    mediaCount: number;
    estimatedBytes: number;
  } | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isPruning, setIsPruning] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const barTone =
    usage.percentUsed >= 90
      ? "bg-destructive"
      : usage.percentUsed >= 80
        ? "bg-amber-500"
        : "bg-primary";

  const pillTone =
    usage.percentUsed >= 90
      ? "bg-destructive/10 text-destructive"
      : usage.percentUsed >= 80
        ? "bg-amber-500/12 text-amber-700 dark:text-amber-300"
        : "bg-subtle text-muted-foreground";

  async function loadPreview(days: 30 | 60 | 90) {
    setSelectedDays(days);
    setIsLoadingPreview(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const res = await fetch(`/api/workspace/storage/prune-feed?days=${days}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        olderThanDays?: number;
        mediaCount?: number;
        estimatedBytes?: number;
        error?: string;
      };
      if (!res.ok) {
        setErrorMessage(data.error ?? "Unable to check feed media.");
      } else {
        setPreview({
          olderThanDays: data.olderThanDays ?? days,
          mediaCount: data.mediaCount ?? 0,
          estimatedBytes: data.estimatedBytes ?? 0,
        });
      }
    } catch {
      setErrorMessage("Network error checking feed storage.");
    } finally {
      setIsLoadingPreview(false);
    }
  }

  function handleTogglePrune() {
    if (!pruneOpen) {
      setPruneOpen(true);
      void loadPreview(selectedDays);
    } else {
      setPruneOpen(false);
    }
  }

  async function handleConfirmPrune() {
    const count = preview?.mediaCount ?? 0;
    const confirmed = await confirmAction({
      title: `Prune ${count} old feed photo${count === 1 ? "" : "s"}?`,
      description:
        "Permanently deletes feed photos older than the selected window. Post text and official OJT documentation stay untouched.",
      meta: `>${selectedDays} days · ${count} photo${count === 1 ? "" : "s"} (~${formatBytes(preview?.estimatedBytes ?? 0)})`,
      confirmLabel: `Prune ${count}`,
      tone: "destructive",
    });
    if (!confirmed) return;

    setIsPruning(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const res = await fetch("/api/workspace/storage/prune-feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ olderThanDays: selectedDays }),
      });
      const data = (await res.json()) as {
        deletedCount?: number;
        freedBytes?: number;
        error?: string;
      };
      if (!res.ok) {
        setErrorMessage(data.error ?? "Unable to prune old feed media.");
      } else {
        const count = data.deletedCount ?? 0;
        setStatusMessage(
          count > 0
            ? `Removed ${count} feed photo${count === 1 ? "" : "s"} (~${formatBytes(data.freedBytes ?? 0)} freed)`
            : "No feed photos matched that window.",
        );
        setPreview({
          olderThanDays: selectedDays,
          mediaCount: 0,
          estimatedBytes: 0,
        });
        router.refresh();
      }
    } catch {
      setErrorMessage("Network error while pruning feed media.");
    } finally {
      setIsPruning(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex items-center justify-between gap-2 border-b border-border/80 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <HardDrive
            className="h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-foreground">Storage</h2>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums",
            pillTone,
          )}
        >
          {usage.percentUsed.toFixed(1)}%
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
            style={{
              width: `${Math.max(usage.totalBytes > 0 ? 1.5 : 0, usage.percentUsed)}%`,
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 pt-0.5 sm:grid-cols-3">
          <div className="rounded-lg bg-subtle/50 px-3 py-2">
            <p className="text-[11px] text-muted-foreground">Official docs</p>
            <p className="mt-0.5 font-mono text-xs font-medium text-foreground tabular-nums">
              {usage.officialCount} · {formatBytes(usage.officialBytes)}
            </p>
          </div>
          <div className="rounded-lg bg-subtle/50 px-3 py-2">
            <p className="text-[11px] text-muted-foreground">Team feed</p>
            <p className="mt-0.5 font-mono text-xs font-medium text-foreground tabular-nums">
              {usage.feedCount} · {formatBytes(usage.feedBytes)}
            </p>
          </div>
          <div className="col-span-2 rounded-lg bg-subtle/50 px-3 py-2 sm:col-span-1">
            <p className="text-[11px] text-muted-foreground">PDFs &amp; avatars</p>
            <p className="mt-0.5 font-mono text-xs font-medium text-foreground tabular-nums">
              {usage.docsCount + usage.avatarCount} ·{" "}
              {formatBytes(usage.docsBytes + usage.avatarBytes)}
            </p>
          </div>
        </div>

        {usage.feedCount > 0 ? (
          <div className="border-t border-border/70 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleTogglePrune}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {pruneOpen ? "Hide feed cleanup" : "Reclaim space from old feed photos"}
              </button>
            </div>

            {pruneOpen ? (
              <div className="mt-3 space-y-2.5 rounded-lg border border-border bg-subtle/35 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="group"
                    aria-label="Feed media age threshold"
                    className="inline-flex rounded-md border border-border bg-canvas p-0.5"
                  >
                    {PRUNE_WINDOWS.map((days) => (
                      <button
                        key={days}
                        type="button"
                        disabled={isLoadingPreview || isPruning}
                        onClick={() => void loadPreview(days)}
                        className={cn(
                          "h-7 rounded px-2.5 font-mono text-[11px] font-medium tabular-nums transition-colors",
                          selectedDays === days
                            ? "bg-subtle text-foreground"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        &gt;{days}d
                      </button>
                    ))}
                  </div>

                  {isLoadingPreview ? (
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      Scanning…
                    </span>
                  ) : preview ? (
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {preview.mediaCount} photo{preview.mediaCount === 1 ? "" : "s"} ·{" "}
                      {formatBytes(preview.estimatedBytes)}
                    </span>
                  ) : null}
                </div>

                {preview && preview.mediaCount > 0 ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                    <span className="text-[11px] text-muted-foreground">
                      Removes feed photos only. Post text &amp; official docs stay intact.
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={isPruning}
                      onClick={() => void handleConfirmPrune()}
                      className="h-8"
                    >
                      {isPruning ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : null}
                      Prune {preview.mediaCount}
                    </Button>
                  </div>
                ) : null}

                {errorMessage ? (
                  <p role="alert" className="inline-flex items-center gap-1.5 text-xs text-destructive">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {errorMessage}
                  </p>
                ) : statusMessage ? (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-status-success">
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {statusMessage}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
