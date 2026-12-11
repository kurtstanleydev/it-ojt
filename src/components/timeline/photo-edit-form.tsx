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
          <Label htmlFor="lb-date" className="text-xs text-muted-foreground">
            Date
          </Label>
          <Input
            id="lb-date"
            type="date"
            required
            value={logDate}
            onChange={(e) => onLogDateChange(e.target.value)}
            className="px-2.5 text-base tabular-nums sm:px-3 sm:font-mono sm:text-xs"
          />
        </div>
        <div className="min-w-0 space-y-1">
          <Label htmlFor="lb-time" className="text-xs text-muted-foreground">
            Time
          </Label>
          <Input
            id="lb-time"
            type="time"
            required
            value={timeValue}
            onChange={(e) => onTimeValueChange(e.target.value)}
            className="px-2.5 text-base tabular-nums sm:px-3 sm:font-mono sm:text-xs"
          />
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="lb-caption" className="text-xs text-muted-foreground">
          Caption
        </Label>
        <textarea
          id="lb-caption"
          rows={2}
          maxLength={500}
          value={caption}
          onChange={(e) => onCaptionChange(e.target.value)}
          placeholder="Add a caption..."
          className="block min-h-16 max-h-28 w-full min-w-0 resize-none rounded-xl border border-input bg-field px-3 py-2 text-base leading-snug text-foreground transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-out)] [field-sizing:content] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 sm:text-sm"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="lb-custom-tag" className="text-xs text-muted-foreground">
          Tags ({tags.length}/{MAX_TAGS})
        </Label>
        <div className="-mt-1 flex flex-wrap gap-x-1.5 gap-y-0">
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
                className="group inline-flex min-h-11 items-center py-1.5 focus-visible:outline-none sm:min-h-8 sm:py-0"
              >
                <span
                  className={cn(
                    "inline-flex h-8 items-center rounded-lg border px-2.5 text-xs font-medium transition-[transform,color,background-color,border-color] duration-150 group-active:scale-[0.97] group-focus-visible:ring-2 group-focus-visible:ring-ring",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-subtle text-muted-foreground group-hover:text-foreground",
                  )}
                >
                  {preset}
                </span>
              </button>
            );
          })}
          {customTags.map((custom) => (
            <button
              key={custom}
              type="button"
              onClick={() => onToggleTag(custom)}
              aria-label={`Remove tag ${custom}`}
              className="group inline-flex min-h-11 max-w-full items-center py-1.5 focus-visible:outline-none sm:min-h-8 sm:py-0"
            >
              <span className="inline-flex h-8 max-w-full items-center gap-1 rounded-lg border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-[transform,opacity] duration-150 group-active:scale-[0.97] group-focus-visible:ring-2 group-focus-visible:ring-ring">
                <span className="min-w-0 truncate">{custom}</span>
                <X className="h-3 w-3 shrink-0" aria-hidden="true" />
              </span>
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
            className="h-11 text-base sm:h-9 sm:text-xs"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={tags.length >= MAX_TAGS || !customTagInput.trim()}
            onClick={onAddCustomTag}
            className="h-11 shrink-0 sm:h-9"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </Button>
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2.5 pt-2 sm:flex sm:items-center sm:justify-end sm:gap-2 sm:pt-1">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isMutating}
          className="w-full sm:w-auto"
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isMutating} className="w-full sm:w-auto">
          {isMutating ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          Save
        </Button>
      </div>
    </form>
  );
}
