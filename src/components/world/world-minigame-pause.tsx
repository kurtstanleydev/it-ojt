"use client";

import { GraduationCap, LogOut, Play, RotateCcw, SlidersHorizontal } from "lucide-react";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

export interface MatchFormatOption<T extends string = string> {
  readonly id: T;
  readonly label: string;
}

interface MinigameMatchMenuProps<T extends string = string> {
  title: string;
  subtitle?: string;
  uiFx: WorldUiFxProfile;
  formats?: readonly MatchFormatOption<T>[];
  activeFormat?: T;
  onSelectFormat?: (id: T) => void;
  onResume: () => void;
  onChangeMode?: () => void;
  onOpenTutorial?: () => void;
  tutorialLabel?: string;
  onExit: () => void;
  exitLabel?: string;
}

function formatMenuTitle(raw: string): string {
  if (raw !== raw.toUpperCase()) return raw;
  return raw
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .replace(/\bOjt\b/g, "OJT")
    .replace(/\bGp\b/g, "GP")
    .replace(/\bUno\b/g, "UNO");
}

/**
 * Quiet Swiss pause / match menu shared across all /world mini-games.
 */
export function MinigameMatchMenu<T extends string = string>({
  title,
  subtitle,
  uiFx,
  formats,
  activeFormat,
  onSelectFormat,
  onResume,
  onChangeMode,
  onOpenTutorial,
  tutorialLabel = "Practice & Controls",
  onExit,
  exitLabel = "Leave Match",
}: MinigameMatchMenuProps<T>) {
  const displayTitle = formatMenuTitle(title);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${displayTitle} menu`}
      onClick={onResume}
      className={cn(
        "pointer-events-auto absolute inset-0 z-50 flex items-center justify-center p-4",
        uiFx.scrimClass,
      )}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "w-full max-w-[304px] overflow-hidden rounded-2xl border border-border bg-surface text-foreground",
          uiFx.cardShadows && "shadow-[var(--shadow-popover)]",
        )}
      >
        <div className="border-b border-border px-4 py-3 text-center">
          <p className="text-[14px] font-semibold tracking-[-0.02em] text-foreground">
            {displayTitle}
          </p>
          {subtitle ? (
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              {subtitle}
            </p>
          ) : null}
        </div>

        <div className="space-y-2 p-3.5">
          {formats && formats.length > 0 && onSelectFormat ? (
            <div className="pb-1">
              <p className="mb-1.5 text-[11.5px] font-medium text-muted-foreground">
                Format
              </p>
              <div
                style={{ gridTemplateColumns: `repeat(${formats.length}, minmax(0, 1fr))` }}
                className="grid gap-1 rounded-lg bg-subtle/85 p-1"
              >
                {formats.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => {
                      onSelectFormat(fmt.id);
                      onResume();
                    }}
                    className={cn(
                      "h-7 rounded-md text-xs transition-colors",
                      activeFormat === fmt.id
                        ? "seg-active font-semibold text-foreground"
                        : "font-medium text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <button
            type="button"
            onClick={onResume}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-primary text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-92 active:scale-[0.98]"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Resume
          </button>

          {onChangeMode ? (
            <button
              type="button"
              onClick={() => {
                onResume();
                onChangeMode();
              }}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-canvas text-xs font-medium text-foreground transition-colors hover:bg-subtle active:scale-[0.98]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              Change Mode
            </button>
          ) : null}

          {onOpenTutorial ? (
            <button
              type="button"
              onClick={() => {
                onResume();
                onOpenTutorial();
              }}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-canvas text-xs font-medium text-foreground transition-colors hover:bg-subtle active:scale-[0.98]"
            >
              {tutorialLabel.toLowerCase().includes("restart") ? (
                <RotateCcw className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              ) : (
                <GraduationCap className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              )}
              {tutorialLabel}
            </button>
          ) : null}

          <div className="pt-1">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-canvas text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 active:scale-[0.98]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              {exitLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
