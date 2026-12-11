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
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <Label
          htmlFor="ws-add-tag"
          className="text-xs font-medium text-muted-foreground"
        >
          Preset task tags ({presetTags.length}/20)
        </Label>
        <button
          type="button"
          onClick={onResetTags}
          className="inline-flex min-h-11 items-center gap-1 rounded-md px-2.5 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8 sm:px-2"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Defaults
        </button>
      </div>

      <div className="flex flex-wrap gap-x-3.5 gap-y-3.5 py-1.5">
        {presetTags.map((tag) => (
          <span
            key={tag}
            className="inline-flex h-8 min-w-[4.5rem] max-w-full items-center justify-between gap-1 rounded-lg border border-border bg-secondary pl-2.5 pr-1 text-xs font-medium text-foreground"
          >
            <span className="min-w-0 truncate">{tag}</span>
            <button
              type="button"
              onClick={() => onRemoveTag(tag)}
              aria-label={`Remove ${tag}`}
              className="inline-flex h-11 w-11 -my-1.5 -ml-1.5 -mr-2.5 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:my-0 sm:ml-0 sm:mr-0 sm:h-6 sm:w-6 sm:hover:bg-background/70"
            >
              <X className="h-3.5 w-3.5 sm:h-3 sm:w-3" aria-hidden="true" />
            </button>
          </span>
        ))}
      </div>

      <div className="flex gap-2">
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
          onClick={onAddTag}
          disabled={!tagDraft.trim() || presetTags.length >= 20}
          className="h-11 shrink-0 sm:h-10"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add
        </Button>
      </div>
    </div>
  );
}
