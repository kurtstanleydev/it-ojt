"use client";

import { Loader2, Plus, Save, X } from "lucide-react";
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
      <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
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
            className="font-mono text-base tabular-nums sm:text-xs"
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
            className="font-mono text-base tabular-nums sm:text-xs"
          />
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="lb-caption" className="text-xs text-muted-foreground">
          Caption
        </Label>
        <Input
          id="lb-caption"
          type="text"
          maxLength={500}
          value={caption}
          onChange={(e) => onCaptionChange(e.target.value)}
          placeholder="Add a caption..."
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="lb-custom-tag" className="text-xs text-muted-foreground">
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
                  "min-h-11 rounded-lg border px-2.5 text-xs font-medium transition-[transform,color,background-color,border-color] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-subtle text-muted-foreground hover:text-foreground",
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
              className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-[transform,opacity] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
            >
              {custom}
              <X className="h-3 w-3" aria-hidden="true" />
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

      <div className="flex items-center justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isMutating}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isMutating}>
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
