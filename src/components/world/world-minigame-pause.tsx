"use client";

import { GraduationCap, LogOut, Play, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useEffect } from "react";
import {
  GAME_THEME_SPECS,
  GameThemeHeaderArt,
  type GameThemeId,
} from "@/components/world/world-game-themes";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

export interface MatchFormatOption<T extends string = string> {
  readonly id: T;
  readonly label: string;
}

interface MinigameMatchMenuProps<T extends string = string> {
  title: string;
  subtitle?: string;
  theme?: GameThemeId;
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
  theme,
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
  const spec = theme ? GAME_THEME_SPECS[theme] : null;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        onResume();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onResume]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${displayTitle} menu`}
      onClick={onResume}
      className={cn(
        "pointer-events-auto absolute inset-0 z-50 flex items-center justify-center p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:p-4 [@media(max-height:520px)]:p-2",
        uiFx.scrimClass,
      )}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "flex max-h-[92dvh] w-full max-w-[312px] flex-col overflow-hidden rounded-2xl border bg-surface text-foreground [@media(max-height:520px)]:max-h-[95dvh]",
          spec ? spec.cardRingClass : "border-border",
          uiFx.cardShadows && "popover-enter shadow-[var(--shadow-popover)]",
        )}
      >
        <div
          className={cn(
            "relative shrink-0 overflow-hidden border-b px-4 py-3.5 text-left [@media(max-height:520px)]:py-2",
            spec ? cn(spec.headerBg, spec.headerBorder, "text-white") : "border-border text-center",
          )}
        >
          {theme ? <GameThemeHeaderArt theme={theme} className="right-2" /> : null}
          <div className="relative z-10">
            <p className={cn("text-[15px] font-bold tracking-[-0.02em]", spec ? "text-white" : "text-foreground")}>
              {displayTitle}
            </p>
            {subtitle ? (
              <p className={cn("mt-0.5 text-xs tabular-nums", spec ? "text-white/78" : "text-muted-foreground")}>
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-3.5 [@media(max-height:520px)]:space-y-1.5 [@media(max-height:520px)]:p-2.5">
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
                      "h-8 touch-manipulation rounded-md text-xs transition-colors [@media(max-height:520px)]:h-7",
                      activeFormat === fmt.id
                        ? cn("font-semibold", spec ? spec.activePillClass : "seg-active text-foreground")
                        : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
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
            className={cn(
              "inline-flex h-10 w-full touch-manipulation items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors active:scale-[0.98] [@media(max-height:520px)]:h-8",
              spec ? spec.ctaClass : "bg-primary text-primary-foreground hover:opacity-92",
            )}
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
              className="inline-flex h-9 w-full touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-border bg-canvas text-xs font-medium text-foreground transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle active:scale-[0.98] [@media(max-height:520px)]:h-8"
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
              className="inline-flex h-9 w-full touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-border bg-canvas text-xs font-medium text-foreground transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle active:scale-[0.98] [@media(max-height:520px)]:h-8"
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
              className="inline-flex h-9 w-full touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-border bg-canvas text-xs font-medium text-destructive transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-destructive/10 active:scale-[0.98] [@media(max-height:520px)]:h-8"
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
