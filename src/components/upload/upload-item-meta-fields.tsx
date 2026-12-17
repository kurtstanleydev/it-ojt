"use client";

import { Plus, X } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  OJT_TAG_PRESETS,
  type UploadQueueItem,
} from "@/components/upload/upload-item-card";
import { getTodayInManila, MIN_WORKSPACE_LOG_DATE } from "@/lib/time";
import { cn } from "@/lib/utils";

export function formatUploadBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

interface UploadItemMetaFieldsProps {
  itemId: string;
  idPrefix: string;
  logDate: string;
  timeValue: string;
  tags: readonly string[];
  presetTags?: readonly string[];
  todayManila?: string;
  disabled: boolean;
  variant: "card" | "sheet";
  onUpdate: (
    id: string,
    patch: Partial<
      Pick<UploadQueueItem, "logDate" | "timeValue" | "timeSource" | "tags">
    >,
  ) => void;
}

export function UploadItemMetaFields({
  itemId,
  idPrefix,
  logDate,
  timeValue,
  tags,
  presetTags,
  todayManila,
  disabled,
  variant,
  onUpdate,
}: UploadItemMetaFieldsProps) {
  const [customTagState, setCustomTagState] = useState<{
    forId: string;
    value: string;
  }>({ forId: itemId, value: "" });

  const customTag = customTagState.forId === itemId ? customTagState.value : "";
  const setCustomTag = (value: string) =>
    setCustomTagState({ forId: itemId, value });

  const activePresets =
    presetTags && presetTags.length > 0 ? presetTags : OJT_TAG_PRESETS;

  function toggleTag(tag: string) {
    if (disabled) return;
    const exists = tags.some(
      (existing) => existing.toLowerCase() === tag.toLowerCase(),
    );
    if (exists) {
      onUpdate(itemId, {
        tags: tags.filter(
          (existing) => existing.toLowerCase() !== tag.toLowerCase(),
        ),
      });
      return;
    }
    if (tags.length >= 10) return;
    onUpdate(itemId, { tags: [...tags, tag] });
  }

  function addCustomTag() {
    if (disabled) return;
    const cleaned = customTag.trim().replace(/,+$/, "");
    if (!cleaned || tags.length >= 10) {
      setCustomTag("");
      return;
    }
    if (
      !tags.some(
        (existing) => existing.toLowerCase() === cleaned.toLowerCase(),
      )
    ) {
      onUpdate(itemId, { tags: [...tags, cleaned.slice(0, 32)] });
    }
    setCustomTag("");
  }

  function handleCustomTagKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" && event.key !== ",") return;
    event.preventDefault();
    addCustomTag();
  }

  const customTags = tags.filter(
    (tag) =>
      !activePresets.some(
        (preset) => preset.toLowerCase() === tag.toLowerCase(),
      ),
  );

  const isSheet = variant === "sheet";

  return (
    <>
      <div className={cn("grid grid-cols-2 gap-2.5", !isSheet && "sm:max-w-sm")}>
        <div className="min-w-0 space-y-1">
          <Label htmlFor={`${idPrefix}-date-${itemId}`}>Date</Label>
          <Input
            id={`${idPrefix}-date-${itemId}`}
            type="date"
            min={MIN_WORKSPACE_LOG_DATE}
            max={todayManila ?? getTodayInManila()}
            value={logDate}
            disabled={disabled}
            onChange={(e) =>
              onUpdate(itemId, {
                logDate: e.target.value,
                timeSource: "manual",
              })
            }
            className={cn(
              "h-10 px-2.5 font-mono text-base tabular-nums",
              !isSheet && "sm:h-8 sm:text-xs",
            )}
          />
        </div>

        <div className="min-w-0 space-y-1">
          <Label htmlFor={`${idPrefix}-time-${itemId}`}>Time (PHT)</Label>
          <Input
            id={`${idPrefix}-time-${itemId}`}
            type="time"
            value={timeValue}
            disabled={disabled}
            onChange={(e) =>
              onUpdate(itemId, {
                timeValue: e.target.value,
                timeSource: "manual",
              })
            }
            className={cn(
              "h-10 px-2.5 font-mono text-base tabular-nums",
              !isSheet && "sm:h-8 sm:text-xs",
            )}
          />
        </div>
      </div>

      <div className="space-y-2">
        {isSheet ? (
          <span className="block text-xs font-medium text-muted-foreground">
            Tags
          </span>
        ) : null}

        <div className="flex flex-wrap gap-1.5">
          {activePresets.map((preset) => {
            const selected = tags.some(
              (tag) => tag.toLowerCase() === preset.toLowerCase(),
            );
            return (
              <button
                key={preset}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                onClick={() => toggleTag(preset)}
                className={cn(
                  "inline-flex h-9 items-center border text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                  isSheet
                    ? "rounded-full px-3 transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.96]"
                    : "rounded-md px-2.5 transition-colors duration-120 sm:h-7 sm:px-2",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : isSheet
                      ? "border-border bg-canvas text-muted-foreground active:bg-subtle"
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
              disabled={disabled}
              onClick={() => toggleTag(custom)}
              aria-label={`Remove tag ${custom}`}
              className={cn(
                "inline-flex h-9 max-w-full items-center gap-1 border border-primary bg-primary text-xs font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSheet ? "rounded-full px-3" : "rounded-md px-2.5 sm:h-7 sm:px-2",
              )}
            >
              <span className="min-w-0 truncate">{custom}</span>
              <X className="h-3 w-3 shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>

        {!disabled ? (
          <div
            className={cn(
              "flex items-center gap-1.5",
              isSheet ? "pt-0.5" : "sm:max-w-xs",
            )}
          >
            <Input
              type="text"
              value={customTag}
              onChange={(e) => setCustomTag(e.target.value)}
              onKeyDown={handleCustomTagKeyDown}
              placeholder="Custom tag…"
              className={cn("h-9 text-base", !isSheet && "sm:h-8 sm:text-xs")}
              aria-label="Add custom tag"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={customTag.trim().length === 0}
              onClick={addCustomTag}
              className={cn("h-9 shrink-0", !isSheet && "sm:h-8")}
              aria-label="Add tag"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </Button>
          </div>
        ) : null}
      </div>
    </>
  );
}
