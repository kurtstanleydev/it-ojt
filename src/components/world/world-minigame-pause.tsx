"use client";

import { GraduationCap, LogOut, Play, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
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

/**
 * Unified, low-clutter Pause / Match Menu overlay shared across all /world mini-games.
 * Keeps active gameplay HUDs clean by tucking mode/format/practice actions behind Pause/Menu.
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
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} menu`}
      onClick={onResume}
      className={cn(
        "pointer-events-auto absolute inset-0 z-50 flex items-center justify-center p-4",
        uiFx.scrimClass,
      )}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "w-full max-w-[300px] space-y-3 rounded-2xl border border-white/18 p-4 text-white",
          uiFx.panelSurfaceClass,
        )}
      >
        <div className="text-center">
          <p className="font-mono text-xs font-black tracking-[0.18em] uppercase text-white">
            {title}
          </p>
          {subtitle ? (
            <p className="mt-0.5 font-mono text-[10px] text-white/60">{subtitle}</p>
          ) : null}
        </div>

        {formats && formats.length > 0 && onSelectFormat ? (
          <div className="space-y-1">
            <p className="font-mono text-[9.5px] font-bold tracking-wider uppercase text-white/55">
              Format
            </p>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-white/8 p-1">
              {formats.map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => {
                    onSelectFormat(fmt.id);
                    onResume();
                  }}
                  className={cn(
                    "h-7 rounded-md font-mono text-[10.5px] font-bold uppercase transition-colors",
                    activeFormat === fmt.id
                      ? "bg-sky-500 text-white"
                      : "text-white/75 hover:bg-white/10 hover:text-white",
                  )}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <Button
            type="button"
            size="sm"
            onClick={onResume}
            className="h-9 w-full justify-center gap-1.5 bg-sky-500 font-mono text-xs font-bold text-white hover:bg-sky-400"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Resume
          </Button>

          {onChangeMode ? (
            <button
              type="button"
              onClick={() => {
                onResume();
                onChangeMode();
              }}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/8 font-mono text-[11px] font-semibold text-white/90 hover:bg-white/15"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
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
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/8 font-mono text-[11px] font-semibold text-white/90 hover:bg-white/15"
            >
              <GraduationCap className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              {tutorialLabel}
            </button>
          ) : null}

          <button
            type="button"
            onClick={onExit}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-rose-400/25 bg-rose-500/12 font-mono text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {exitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
