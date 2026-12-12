"use client";

import { AlertCircle, Loader2, Plus, Save, X } from "lucide-react";
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const MAX_TAGS = 10;

interface PhotoEditFormProps {
  logDate: string;
  timeValue: string;
  caption: string;
  tags: string[];
  customTagInput: string;
  effectivePresets: readonly string[];
  isMutating: boolean;
  isResubmit?: boolean;
  errorMessage?: string;
  onLogDateChange: (value: string) => void;
  onTimeValueChange: (value: string) => void;
  onCaptionChange: (value: string) => void;
  onToggleTag: (label: string) => void;
  onCustomTagInputChange: (value: string) => void;
  onAddCustomTag: () => void;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function PhotoEditForm({
  logDate,
  timeValue,
  caption,
  tags,
  customTagInput,
  effectivePresets,
  isMutating,
  isResubmit = false,
  errorMessage,
  onLogDateChange,
  onTimeValueChange,
  onCaptionChange,
  onToggleTag,
  onCustomTagInputChange,
  onAddCustomTag,
  onCancel,
  onSubmit,
}: PhotoEditFormProps) {
  const customTags = tags.filter(
    (item) =>
      !effectivePresets.some((p) => p.toLowerCase() === item.toLowerCase()),
  );

  function handleCustomTagKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      onAddCustomTag();
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3.5">
      <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-2.5 sm:grid-cols-2 sm:gap-3">
        <div className="min-w-0 space-y-1">
          <Label htmlFor="lb-date">Date</Label>
          <Input
            id="lb-date"
            type="date"
            required
            value={logDate}
            onChange={(e) => onLogDateChange(e.target.value)}
            className="px-2.5 font-mono tabular-nums sm:px-3 sm:text-xs"
          />
        </div>
        <div className="min-w-0 space-y-1">
          <Label htmlFor="lb-time">Time</Label>
          <Input
            id="lb-time"
            type="time"
            required
            value={timeValue}
            onChange={(e) => onTimeValueChange(e.target.value)}
            className="px-2.5 font-mono tabular-nums sm:px-3 sm:text-xs"
          />
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="lb-caption">Photo note</Label>
        <textarea
          id="lb-caption"
          rows={2}
          maxLength={1000}
          value={caption}
          onChange={(e) => onCaptionChange(e.target.value)}
          placeholder="Note what you worked on in this photo..."
          className="block min-h-16 max-h-28 w-full min-w-0 resize-none rounded-md border border-input bg-field px-3 py-2 text-base leading-snug text-foreground transition-[border-color,background-color] duration-120 [field-sizing:content] placeholder:text-muted-foreground/75 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:text-[13px]"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="lb-custom-tag">
          Tags ({tags.length}/{MAX_TAGS})
        </Label>
        <div className="flex flex-wrap gap-1.5">
          {effectivePresets.map((preset) => {
            const selected = tags.some(
              (t) => t.toLowerCase() === preset.toLowerCase(),
            );
            return (
              <button
                key={preset}
                type="button"
                aria-pressed={selected}
                onClick={() => onToggleTag(preset)}
                className={cn(
                  "inline-flex h-9 items-center rounded-md border px-2.5 text-xs font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-canvas text-muted-foreground active:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                {preset}
              </button>
            );
          })}
          {customTags.map((custom) => (
            <button
              key={custom}
              type="button"
              onClick={() => onToggleTag(custom)}
              aria-label={`Remove tag ${custom}`}
              className="inline-flex h-9 max-w-full items-center gap-1 rounded-md border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7"
            >
              <span className="min-w-0 truncate">{custom}</span>
              <X className="h-3 w-3 shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Input
            id="lb-custom-tag"
            type="text"
            maxLength={32}
            value={customTagInput}
            onChange={(e) => onCustomTagInputChange(e.target.value)}
            onKeyDown={handleCustomTagKeyDown}
            disabled={tags.length >= MAX_TAGS}
            placeholder="Custom tag..."
            className="h-9 text-base sm:h-8 sm:text-xs"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={tags.length >= MAX_TAGS || !customTagInput.trim()}
            onClick={onAddCustomTag}
            className="shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </Button>
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2 pt-1 sm:flex sm:items-center sm:justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          disabled={isMutating}
          className="h-10 w-full sm:h-7.5 sm:w-auto"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={isMutating}
          className="h-10 w-full sm:h-7.5 sm:w-auto"
        >
          {isMutating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {isResubmit ? "Save & resubmit" : "Save"}
        </Button>
      </div>
    </form>
  );
}
