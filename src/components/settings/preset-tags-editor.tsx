"use client";

import { Plus, RotateCcw, X } from "lucide-react";
import type { KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PresetTagsEditorProps {
  presetTags: string[];
  tagDraft: string;
  onTagDraftChange: (value: string) => void;
  onAddTag: () => void;
  onRemoveTag: (tag: string) => void;
  onResetTags: () => void;
  onTagKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
}

export function PresetTagsEditor({
  presetTags,
  tagDraft,
  onTagDraftChange,
  onAddTag,
  onRemoveTag,
  onResetTags,
  onTagKeyDown,
}: PresetTagsEditorProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor="ws-add-tag">
          Preset task tags ({presetTags.length}/20)
        </Label>
        <button
          type="button"
          onClick={onResetTags}
          className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground transition-colors duration-120 hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset defaults
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {presetTags.map((tag) => (
          <span
            key={tag}
            className="inline-flex h-7 max-w-full items-center gap-1 rounded-md border border-border bg-subtle pl-2.5 pr-1 text-xs font-medium text-foreground"
          >
            <span className="min-w-0 truncate">{tag}</span>
            <button
              type="button"
              onClick={() => onRemoveTag(tag)}
              aria-label={`Remove ${tag}`}
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors duration-120 hover:bg-canvas hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        ))}
      </div>

      <div className="flex max-w-sm gap-2">
        <Input
          id="ws-add-tag"
          type="text"
          maxLength={32}
          value={tagDraft}
          onChange={(e) => onTagDraftChange(e.target.value)}
          onKeyDown={onTagKeyDown}
          placeholder="Add preset tag"
          disabled={presetTags.length >= 20}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onAddTag}
          disabled={!tagDraft.trim() || presetTags.length >= 20}
          className="h-10 shrink-0 sm:h-9"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add
        </Button>
      </div>
    </div>
  );
}
