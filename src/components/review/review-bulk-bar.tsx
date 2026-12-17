"use client";

import { Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ReviewBulkBarProps {
  selectedCount: number;
  totalVisible: number;
  canApprove: boolean;
  canReject: boolean;
  isBusy: boolean;
  onSelectAll: () => void;
  onClear: () => void;
  onApproveSelected: () => void;
  onRejectSelected: () => void;
}

export function ReviewBulkBar({
  selectedCount,
  totalVisible,
  canApprove,
  canReject,
  isBusy,
  onSelectAll,
  onClear,
  onApproveSelected,
  onRejectSelected,
}: ReviewBulkBarProps) {
  if (selectedCount === 0) {
    return null;
  }

  const allSelected = totalVisible > 0 && selectedCount >= totalVisible;

  return (
    <div
      role="region"
      aria-label="Bulk review actions"
      className="toast-enter fixed inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-lg items-center justify-between gap-2 rounded-2xl border border-border bg-surface/95 px-3 py-2 shadow-[var(--shadow-popover)] backdrop-blur-md md:bottom-6"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-accent-soft px-2 font-mono text-xs font-semibold text-primary tabular-nums">
          {selectedCount}
        </span>
        <span className="truncate text-xs font-medium text-foreground">
          selected
        </span>
        <button
          type="button"
          disabled={isBusy}
          onClick={allSelected ? onClear : onSelectAll}
          className="hidden text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline sm:inline"
        >
          {allSelected ? "Clear" : "Select all"}
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          disabled={isBusy}
          onClick={onClear}
          aria-label="Clear selection"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground sm:h-8 sm:w-8"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {canReject ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={onRejectSelected}
            className="h-9 text-destructive hover:border-destructive/40 hover:text-destructive sm:h-8"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Reject
          </Button>
        ) : null}

        {canApprove ? (
          <Button
            type="button"
            size="sm"
            disabled={isBusy}
            onClick={onApproveSelected}
            className="h-9 sm:h-8"
          >
            {isBusy ? (
              <Loader2
                className="h-3.5 w-3.5 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Approve
          </Button>
        ) : null}
      </div>
    </div>
  );
}
