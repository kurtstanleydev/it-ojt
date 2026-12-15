"use client";

import { Calendar, Check, Copy, Layers, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { UploadQueueItem } from "@/components/upload/upload-item-card";
import { cn } from "@/lib/utils";

export type UploadTagMode = "all" | "individual";

interface UploadBatchPanelProps {
  mode: UploadTagMode;
  onModeChange: (mode: UploadTagMode) => void;
  actionableItems: UploadQueueItem[];
  presets: readonly string[];
  batchDateDraft: string;
  onBatchDateDraftChange: (value: string) => void;
  onToggleTagAll: (tag: string) => void;
  onApplyNoteAll: (caption: string) => void;
  onApplyDateAll: (date: string) => void;
}

export function UploadBatchPanel({
  mode,
  onModeChange,
  actionableItems,
  presets,
  batchDateDraft,
  onBatchDateDraftChange,
  onToggleTagAll,
  onApplyNoteAll,
  onApplyDateAll,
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

  const count = actionableItems.length;
  const tagCountsByLower = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of actionableItems) {
      const seen = new Set<string>();
      for (const t of item.tags) {
        const lower = t.toLowerCase();
        if (seen.has(lower)) continue;
        seen.add(lower);
        counts.set(lower, (counts.get(lower) ?? 0) + 1);
      }
    }
    return counts;
  }, [actionableItems]);
  if (count === 0) {
    return null;
  }

  const firstExistingNote =
    actionableItems.find((item) => item.caption.trim().length > 0)?.caption ??
    "";

  function handleApplyNote(noteText: string) {
    const trimmed = noteText.trim();
    if (!trimmed) return;
    onApplyNoteAll(trimmed);
    setSharedNote(trimmed);
    setCopiedFeedback(true);
    if (noteTimerRef.current !== null) window.clearTimeout(noteTimerRef.current);
    noteTimerRef.current = window.setTimeout(() => setCopiedFeedback(false), 1600);
  }

  function handleApplyDate() {
    if (!batchDateDraft) return;
    onApplyDateAll(batchDateDraft);
    setAppliedDateFeedback(true);
    if (dateTimerRef.current !== null) window.clearTimeout(dateTimerRef.current);
    dateTimerRef.current = window.setTimeout(() => setAppliedDateFeedback(false), 1600);
  }

  return (
    <section
      aria-label="Tagging mode"
      className="rounded-xl border border-border bg-surface p-3 sm:p-3.5"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        {/* Two-mode Frame.io / Lightroom segmented toggle */}
        <div
          role="group"
          aria-label="Metadata edit scope"
          className="grid h-9 w-full grid-cols-2 rounded-lg bg-subtle/80 p-0.5 sm:inline-flex sm:h-8 sm:w-auto"
        >
          <button
            type="button"
            aria-pressed={mode === "all"}
            onClick={() => onModeChange("all")}
            className={cn(
              "inline-flex h-full items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              mode === "all"
                ? "seg-active"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Apply to All ({count})</span>
          </button>
          <button
            type="button"
            aria-pressed={mode === "individual"}
            onClick={() => onModeChange("individual")}
            className={cn(
              "inline-flex h-full items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              mode === "individual"
                ? "seg-active"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Per Photo</span>
          </button>
        </div>

        <p className="text-[11.5px] text-muted-foreground">
          {mode === "all"
            ? "Tap tags or copy one task note across every queued photo."
            : "Tap any photo below to edit its note, date, or tags individually."}
        </p>
      </div>

      {mode === "all" ? (
        <div className="mt-3 space-y-3 border-t border-border/80 pt-3">
          {/* 1-tap preset tag chips with all/partial visual state */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
              Task tags
            </span>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((preset) => {
                const matchCount = tagCountsByLower.get(preset.toLowerCase()) ?? 0;
                const allHave = matchCount === count;
                const someHave = matchCount > 0 && !allHave;

                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={allHave}
                    onClick={() => onToggleTagAll(preset)}
                    className={cn(
                      "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-xs font-medium transition-[transform,color,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:px-2.5",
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
                        {matchCount}/{count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Shared note + Copy note to all */}
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-[minmax(0,1fr)_auto]">
            <div className="space-y-1.5">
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
                  placeholder="Write one task note for all queued photos…"
                  aria-label="Shared note for all queued photos"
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
                  {copiedFeedback ? "Copied" : "Copy note to all"}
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
                    Copy &ldquo;{firstExistingNote}&rdquo; to all {count}
                  </span>
                </button>
              ) : null}
            </div>

            {/* Shared date override */}
            <div className="flex items-center gap-1.5">
              <div className="relative min-w-0 flex-1 md:flex-initial">
                <Calendar
                  className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="date"
                  aria-label="Apply date to all queued photos"
                  value={batchDateDraft}
                  onChange={(e) => onBatchDateDraftChange(e.target.value)}
                  className="h-9 w-full min-w-0 rounded-md border border-input bg-field pr-2.5 pl-8 font-mono text-base text-foreground tabular-nums focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:h-8 sm:text-xs md:w-[148px]"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!batchDateDraft}
                onClick={handleApplyDate}
                className="h-9 shrink-0 sm:h-8"
              >
                {appliedDateFeedback ? (
                  <Check
                    className="h-3.5 w-3.5 text-status-success"
                    aria-hidden="true"
                  />
                ) : null}
                {appliedDateFeedback ? "Applied" : "Apply date"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
