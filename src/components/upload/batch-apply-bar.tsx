"use client";

import { Check, Copy, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { UploadQueueItem } from "@/components/upload/upload-item-card";
import { getTodayInManila, MIN_WORKSPACE_LOG_DATE } from "@/lib/time";
import { cn } from "@/lib/utils";

interface UploadBatchPanelProps {
  targetItems: UploadQueueItem[];
  totalActionableCount: number;
  selectedCount: number;
  presets: readonly string[];
  batchDateDraft: string;
  todayManila?: string;
  onBatchDateDraftChange: (value: string) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onToggleTagTargets: (tag: string) => void;
  onApplyNoteTargets: (caption: string) => void;
  onApplyDateTargets: (date: string) => void;
}

export function UploadBatchPanel({
  targetItems,
  totalActionableCount,
  selectedCount,
  presets,
  batchDateDraft,
  todayManila,
  onBatchDateDraftChange,
  onSelectAll,
  onClearSelection,
  onToggleTagTargets,
  onApplyNoteTargets,
  onApplyDateTargets,
}: UploadBatchPanelProps) {
  const [sharedNote, setSharedNote] = useState("");
  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const [appliedDateFeedback, setAppliedDateFeedback] = useState(false);
  const noteTimerRef = useRef<number | null>(null);
  const dateTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (noteTimerRef.current !== null) window.clearTimeout(noteTimerRef.current);
      if (dateTimerRef.current !== null) window.clearTimeout(dateTimerRef.current);
    };
  }, []);

  const targetCount = targetItems.length;
  const isSelectionScoped = selectedCount > 0;

  const tagCountsByLower = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of targetItems) {
      const seen = new Set<string>();
      for (const t of item.tags) {
        const lower = t.toLowerCase();
        if (seen.has(lower)) continue;
        seen.add(lower);
        counts.set(lower, (counts.get(lower) ?? 0) + 1);
      }
    }
    return counts;
  }, [targetItems]);

  if (targetCount === 0) {
    return null;
  }

  const firstExistingNote =
    targetItems.find((item) => item.caption.trim().length > 0)?.caption ?? "";

  function handleApplyNote(noteText: string) {
    const trimmed = noteText.trim();
    if (!trimmed) return;
    onApplyNoteTargets(trimmed);
    setSharedNote(trimmed);
    setCopiedFeedback(true);
    if (noteTimerRef.current !== null) window.clearTimeout(noteTimerRef.current);
    noteTimerRef.current = window.setTimeout(() => setCopiedFeedback(false), 1600);
  }

  function handleApplyDate(nextDate?: string) {
    const value = nextDate ?? batchDateDraft;
    if (!value) return;
    if (nextDate) {
      onBatchDateDraftChange(nextDate);
    }
    onApplyDateTargets(value);
    setAppliedDateFeedback(true);
    if (dateTimerRef.current !== null) window.clearTimeout(dateTimerRef.current);
    dateTimerRef.current = window.setTimeout(
      () => setAppliedDateFeedback(false),
      1600,
    );
  }

  const scopeLabel = isSelectionScoped
    ? `${selectedCount} of ${totalActionableCount} selected`
    : `All ${totalActionableCount} queued`;

  return (
    <section
      aria-label="Batch edit queued photos"
      className={cn(
        "rounded-xl border px-3.5 py-3 transition-colors",
        isSelectionScoped
          ? "border-primary/35 bg-accent-soft/45"
          : "border-border bg-surface",
      )}
    >
      {/* Row 1: Scope controls + 1-tap tag pills */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-2 text-xs">
          <span
            className={cn(
              "font-mono text-[11px] font-medium uppercase tracking-[0.04em] tabular-nums",
              isSelectionScoped ? "text-primary" : "text-muted-foreground",
            )}
          >
            {scopeLabel}
          </span>

          {isSelectionScoped ? (
            <>
              {selectedCount < totalActionableCount ? (
                <button
                  type="button"
                  onClick={onSelectAll}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  Select all
                </button>
              ) : null}
              <button
                type="button"
                onClick={onClearSelection}
                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                Clear
              </button>
            </>
          ) : null}
        </div>

        <span
          aria-hidden="true"
          className="hidden h-3.5 w-px bg-border sm:inline-block"
        />

        <div className="flex flex-wrap items-center gap-1.5">
          {presets.map((preset) => {
            const matchCount = tagCountsByLower.get(preset.toLowerCase()) ?? 0;
            const allHave = matchCount === targetCount;
            const someHave = matchCount > 0 && !allHave;

            return (
              <button
                key={preset}
                type="button"
                aria-pressed={allHave}
                onClick={() => onToggleTagTargets(preset)}
                className={cn(
                  "inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-xs font-medium transition-[transform,color,background-color,border-color] duration-120 ease-[var(--ease-out)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7",
                  allHave
                    ? "border-primary bg-primary text-primary-foreground"
                    : someHave
                      ? "border-primary/45 bg-accent-soft text-primary"
                      : "border-border bg-canvas text-muted-foreground active:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/30 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                {allHave ? (
                  <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : null}
                <span>{preset}</span>
                {someHave ? (
                  <span className="font-mono text-[10px] opacity-80 tabular-nums">
                    {matchCount}/{targetCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 2: Shared note + single-icon Date override */}
      <div className="mt-2.5 grid grid-cols-1 gap-2 border-t border-border/75 pt-2.5 md:grid-cols-[minmax(0,1fr)_auto]">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <Input
              type="text"
              maxLength={1000}
              value={sharedNote}
              onChange={(e) => setSharedNote(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && sharedNote.trim()) {
                  e.preventDefault();
                  handleApplyNote(sharedNote);
                }
              }}
              placeholder={
                isSelectionScoped
                  ? `Shared note for ${selectedCount} selected…`
                  : `Shared note for all ${totalActionableCount} photos…`
              }
              aria-label="Shared note for targeted photos"
              className="h-9 flex-1 text-base sm:h-8 sm:text-xs"
            />
            <Button
              type="button"
              variant={copiedFeedback ? "secondary" : "outline"}
              size="sm"
              disabled={!sharedNote.trim()}
              onClick={() => handleApplyNote(sharedNote)}
              className="h-9 shrink-0 sm:h-8"
            >
              {copiedFeedback ? (
                <Check
                  className="h-3.5 w-3.5 text-status-success"
                  aria-hidden="true"
                />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copiedFeedback ? "Applied" : "Apply note"}
            </Button>
          </div>
          {!sharedNote.trim() && firstExistingNote ? (
            <button
              type="button"
              onClick={() => handleApplyNote(firstExistingNote)}
              className="inline-flex max-w-full items-center gap-1 text-[11px] font-medium text-primary hover:underline"
            >
              <Copy className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">
                Reuse &ldquo;{firstExistingNote}&rdquo; on{" "}
                {isSelectionScoped
                  ? `${selectedCount} selected`
                  : `all ${targetCount}`}
              </span>
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="date"
            aria-label="Apply date to targeted photos"
            min={MIN_WORKSPACE_LOG_DATE}
            max={todayManila ?? getTodayInManila()}
            value={batchDateDraft}
            onChange={(e) => onBatchDateDraftChange(e.target.value)}
            className="h-9 min-w-0 flex-1 rounded-md border border-input bg-field px-2.5 font-mono text-base text-foreground tabular-nums focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:h-8 sm:text-xs md:w-[144px] md:flex-initial"
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => handleApplyDate(getTodayInManila())}
            className="h-9 shrink-0 px-2.5 text-xs text-muted-foreground hover:text-foreground sm:h-8"
          >
            Today
          </Button>
          <Button
            type="button"
            variant={appliedDateFeedback ? "secondary" : "outline"}
            size="sm"
            disabled={!batchDateDraft}
            onClick={() => handleApplyDate()}
            className="h-9 shrink-0 sm:h-8"
          >
            {appliedDateFeedback ? (
              <Check
                className="h-3.5 w-3.5 text-status-success"
                aria-hidden="true"
              />
            ) : null}
            {appliedDateFeedback ? "Applied" : "Set date"}
          </Button>
        </div>
      </div>
    </section>
  );
}
