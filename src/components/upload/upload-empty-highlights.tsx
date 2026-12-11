"use client";

import { CalendarDays, Lock, Sparkles } from "lucide-react";

export function UploadEmptyHighlights() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 px-2 py-1 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        Camera EXIF time preserved
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        Sized cleanly on device
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Lock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        Private to your OJT team
      </span>
    </div>
  );
}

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
    <div className="flex flex-col gap-2.5 rounded-xl border border-border/80 bg-subtle/45 px-3.5 py-2.5 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0">
        <span className="mr-1 font-medium text-muted-foreground">
          Tag all ({actionableCount}):
        </span>
        {presets.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => onApplyTag(preset)}
            className="inline-flex min-h-11 items-center py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0 sm:py-0"
          >
            <span className="pressable inline-flex h-8 items-center rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-muted-foreground shadow-[var(--shadow-card)] hover:border-primary/40 hover:text-primary sm:h-7">
              + {preset}
            </span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          type="date"
          aria-label="Apply date to all queued photos"
          value={batchDateDraft}
          onChange={(e) => onBatchDateDraftChange(e.target.value)}
          className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-field px-2.5 text-base text-foreground tabular-nums focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 sm:h-7 sm:flex-initial sm:text-xs"
        />
        <button
          type="button"
          disabled={!batchDateDraft}
          onClick={() => onApplyDate(batchDateDraft)}
          className="pressable h-11 shrink-0 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45 sm:h-7"
        >
          Apply date
        </button>
      </div>
    </div>
  );
}
