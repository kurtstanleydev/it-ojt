"use client";

import { Button } from "@/components/ui/button";

interface BatchApplyBarProps {
  actionableCount: number;
  presets: readonly string[];
  batchDateDraft: string;
  onBatchDateDraftChange: (value: string) => void;
  onApplyTag: (tag: string) => void;
  onApplyDate: (date: string) => void;
}

export function BatchApplyBar({
  actionableCount,
  presets,
  batchDateDraft,
  onBatchDateDraftChange,
  onApplyTag,
  onApplyDate,
}: BatchApplyBarProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-border bg-subtle/35 px-3 py-3 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 font-medium text-muted-foreground">
          Tag all ({actionableCount}):
        </span>
        {presets.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => onApplyTag(preset)}
            className="inline-flex h-9 items-center rounded-md border border-border bg-canvas px-2.5 text-xs font-medium text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:px-2 [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/30 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
          >
            + {preset}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5">
        <input
          type="date"
          aria-label="Apply date to all queued photos"
          value={batchDateDraft}
          onChange={(e) => onBatchDateDraftChange(e.target.value)}
          className="h-9 min-w-0 flex-1 rounded-md border border-input bg-field px-2.5 font-mono text-base text-foreground tabular-nums focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:h-7 sm:flex-initial sm:text-xs"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!batchDateDraft}
          onClick={() => onApplyDate(batchDateDraft)}
          className="h-9 shrink-0 sm:h-7"
        >
          Apply date
        </Button>
      </div>
    </div>
  );
}
