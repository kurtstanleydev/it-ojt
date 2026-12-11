"use client";

import { CalendarDays, Lock, Sparkles } from "lucide-react";

export function UploadEmptyHighlights() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div className="surface-card flex items-start gap-3 p-3.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-primary">
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground">
            Auto-dated in PHT
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Reads camera capture time automatically, with manual edits before
            saving.
          </p>
        </div>
      </div>

      <div className="surface-card flex items-start gap-3 p-3.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-primary">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground">
            Fast mobile uploads
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Resizes photos cleanly on your device so batches finish quickly on
            data.
          </p>
        </div>
      </div>

      <div className="surface-card flex items-start gap-3 p-3.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-primary">
          <Lock className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground">
            Private team archive
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Visible only to your OJT teammates and approved adviser share links.
          </p>
        </div>
      </div>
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
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 font-medium text-muted-foreground">
          Tag all ({actionableCount}):
        </span>
        {presets.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => onApplyTag(preset)}
            className="pressable h-10 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-muted-foreground shadow-[var(--shadow-card)] hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7"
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
          className="h-10 rounded-lg border border-input bg-field px-2 text-xs text-foreground tabular-nums focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 sm:h-7"
        />
        <button
          type="button"
          disabled={!batchDateDraft}
          onClick={() => onApplyDate(batchDateDraft)}
          className="pressable h-10 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45 sm:h-7"
        >
          Apply date
        </button>
      </div>
    </div>
  );
}
