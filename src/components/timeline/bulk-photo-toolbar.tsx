"use client";

import {
  AlertCircle,
  Calendar,
  Loader2,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getTodayInManila, MIN_WORKSPACE_LOG_DATE } from "@/lib/time";
import { toast } from "@/lib/ui/toast";
import type { TimelinePhotoItem } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";
import type { Database } from "@/types/database.types";

type PhotoRow = Database["public"]["Tables"]["photos"]["Row"];

interface BulkPhotoToolbarProps {
  currentDate: string;
  selectedIds: string[];
  ownedCount: number;
  presetTags?: readonly string[];
  onSelectAll: () => void;
  onClearSelection: () => void;
  onExit: () => void;
  onBulkUpdated: (updated: TimelinePhotoItem[]) => void;
  onBulkDeleted: (deletedIds: string[]) => void;
  photoById: Map<string, TimelinePhotoItem>;
}

type ActivePanel = null | "tags" | "date" | "delete";

export function BulkPhotoToolbar({
  currentDate,
  selectedIds,
  ownedCount,
  presetTags = [],
  onSelectAll,
  onClearSelection,
  onExit,
  onBulkUpdated,
  onBulkDeleted,
  photoById,
}: BulkPhotoToolbarProps) {
  const router = useRouter();
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [tagMode, setTagMode] = useState<"add" | "replace">("add");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTag, setCustomTag] = useState("");
  const [targetDate, setTargetDate] = useState(currentDate);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const count = selectedIds.length;
  const allSelected = ownedCount > 0 && count === ownedCount;

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  }

  function addCustomTag() {
    const trimmed = customTag.trim();
    if (!trimmed) return;
    if (!selectedTags.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setSelectedTags((prev) => [...prev, trimmed].slice(0, 10));
    }
    setCustomTag("");
  }

  async function handleApplyTags() {
    if (count === 0) return;
    if (tagMode === "add" && selectedTags.length === 0) {
      setErrorMessage("Choose at least one tag to add.");
      return;
    }

    setIsBusy(true);
    setErrorMessage("");
    try {
      const response = await fetch("/api/photos/bulk", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photoIds: selectedIds,
          tagMode,
          tags: selectedTags,
        }),
      });
      const payload = (await response.json()) as {
        photos?: PhotoRow[];
        error?: string;
      };
      if (!response.ok || !payload.photos) {
        setErrorMessage(payload.error ?? "Unable to update tags.");
        setIsBusy(false);
        return;
      }

      const merged: TimelinePhotoItem[] = payload.photos.map((row) => {
        const prev = photoById.get(row.id);
        return {
          ...row,
          authorName: prev?.authorName,
          thumbUrl: prev?.thumbUrl,
          fullUrl: prev?.fullUrl,
        };
      });
      onBulkUpdated(merged);
      setActivePanel(null);
      setSelectedTags([]);
      setIsBusy(false);
      toast.success(
        `Updated tags on ${merged.length} photo${merged.length === 1 ? "" : "s"}`,
        { id: "bulk-photos" },
      );
      router.refresh();
    } catch {
      setErrorMessage("Network error while updating tags.");
      setIsBusy(false);
    }
  }

  async function handleMoveDate() {
    if (count === 0 || !targetDate) return;
    if (targetDate === currentDate) {
      setErrorMessage("Pick a different date to move selected photos.");
      return;
    }

    setIsBusy(true);
    setErrorMessage("");
    try {
      const response = await fetch("/api/photos/bulk", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photoIds: selectedIds,
          targetDate,
        }),
      });
      const payload = (await response.json()) as {
        photos?: PhotoRow[];
        error?: string;
      };
      if (!response.ok || !payload.photos) {
        setErrorMessage(payload.error ?? "Unable to move selected photos.");
        setIsBusy(false);
        return;
      }

      const merged: TimelinePhotoItem[] = payload.photos.map((row) => {
        const prev = photoById.get(row.id);
        return {
          ...row,
          authorName: prev?.authorName,
          thumbUrl: prev?.thumbUrl,
          fullUrl: prev?.fullUrl,
        };
      });
      onBulkUpdated(merged);
      setActivePanel(null);
      setIsBusy(false);
      toast.success(
        `Moved ${merged.length} photo${merged.length === 1 ? "" : "s"} to ${targetDate}`,
        { id: "bulk-photos" },
      );
      router.refresh();
    } catch {
      setErrorMessage("Network error while moving photos.");
      setIsBusy(false);
    }
  }

  async function handleBulkDelete() {
    if (count === 0) return;
    setIsBusy(true);
    setErrorMessage("");
    try {
      const response = await fetch("/api/photos/bulk", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoIds: selectedIds }),
      });
      const payload = (await response.json()) as {
        deletedIds?: string[];
        error?: string;
      };
      if (!response.ok || !payload.deletedIds) {
        setErrorMessage(payload.error ?? "Unable to delete selected photos.");
        setIsBusy(false);
        return;
      }

      onBulkDeleted(payload.deletedIds);
      setActivePanel(null);
      setIsBusy(false);
      toast.info(
        `Deleted ${payload.deletedIds.length} photo${payload.deletedIds.length === 1 ? "" : "s"}`,
        { id: "bulk-photos" },
      );
      router.refresh();
    } catch {
      setErrorMessage("Network error while deleting photos.");
      setIsBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-primary/30 bg-surface p-3 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono font-semibold text-foreground tabular-nums">
            {count} selected
          </span>
          <button
            type="button"
            onClick={allSelected ? onClearSelection : onSelectAll}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {allSelected ? "Clear" : `Select all (${ownedCount})`}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={activePanel === "tags" ? "default" : "outline"}
            disabled={count === 0 || isBusy}
            onClick={() => {
              setErrorMessage("");
              setActivePanel((prev) => (prev === "tags" ? null : "tags"));
            }}
            className="h-7.5 px-2.5 text-xs"
          >
            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
            Tags
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activePanel === "date" ? "default" : "outline"}
            disabled={count === 0 || isBusy}
            onClick={() => {
              setErrorMessage("");
              setActivePanel((prev) => (prev === "date" ? null : "date"));
            }}
            className="h-7.5 px-2.5 text-xs"
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            Move date
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activePanel === "delete" ? "destructive" : "outline"}
            disabled={count === 0 || isBusy}
            onClick={() => {
              setErrorMessage("");
              setActivePanel((prev) => (prev === "delete" ? null : "delete"));
            }}
            className={cn(
              "h-7.5 px-2.5 text-xs",
              activePanel !== "delete" && "text-destructive hover:text-destructive",
            )}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete
          </Button>
          <button
            type="button"
            onClick={onExit}
            aria-label="Exit selection mode"
            className="inline-flex h-7.5 w-7.5 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {activePanel === "tags" ? (
        <div className="space-y-3 border-t border-border pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex h-7 items-center rounded-md bg-subtle/80 p-0.5 text-xs">
              {(["add", "replace"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTagMode(mode)}
                  className={cn(
                    "h-full rounded px-2.5 font-medium capitalize transition-colors",
                    tagMode === mode
                      ? "seg-active"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {mode === "add" ? "Add tags" : "Replace tags"}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-muted-foreground">
              {tagMode === "replace"
                ? "Empty selection clears tags"
                : "Appends without duplicates"}
            </span>
          </div>

          {presetTags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {presetTags.map((tag) => {
                const selected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleTag(tag)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-canvas text-foreground hover:bg-subtle",
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            <Input
              type="text"
              value={customTag}
              onChange={(e) => setCustomTag(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustomTag();
                }
              }}
              maxLength={32}
              placeholder="Custom tag…"
              className="h-8 text-xs"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={addCustomTag}
              className="h-8 shrink-0"
            >
              Add
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isBusy}
              onClick={() => void handleApplyTags()}
              className="h-8 shrink-0"
            >
              {isBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              Apply ({count})
            </Button>
          </div>

          {selectedTags.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {selectedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-primary"
                >
                  {tag}
                  <X className="h-2.5 w-2.5" aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {activePanel === "date" ? (
        <div className="flex flex-col gap-2.5 border-t border-border pt-3 sm:flex-row sm:items-end">
          <label className="min-w-0 flex-1 space-y-1">
            <span className="block text-xs text-muted-foreground">
              New date (preserves each photo&apos;s capture time)
            </span>
            <Input
              type="date"
              min={MIN_WORKSPACE_LOG_DATE}
              max={getTodayInManila()}
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="h-8 font-mono tabular-nums"
            />
          </label>
          <Button
            type="button"
            size="sm"
            disabled={isBusy || !targetDate}
            onClick={() => void handleMoveDate()}
            className="h-8 shrink-0"
          >
            {isBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : null}
            Move {count} photo{count === 1 ? "" : "s"}
          </Button>
        </div>
      ) : null}

      {activePanel === "delete" ? (
        <div className="flex flex-col gap-2.5 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-destructive">
            Permanently delete{" "}
            <strong className="font-mono tabular-nums">{count}</strong> photo
            {count === 1 ? "" : "s"}? This cannot be undone.
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBusy}
              onClick={() => setActivePanel(null)}
              className="h-8"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              disabled={isBusy}
              onClick={() => void handleBulkDelete()}
              className="h-8"
            >
              {isBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              Confirm delete
            </Button>
          </div>
        </div>
      ) : null}

      {errorMessage ? (
        <p
          role="alert"
          className="inline-flex items-center gap-1.5 text-xs text-destructive"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
