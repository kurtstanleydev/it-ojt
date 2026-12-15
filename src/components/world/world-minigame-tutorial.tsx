"use client";

import { BookOpen, Gamepad2, HelpCircle, Play, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  MINIGAME_TUTORIALS,
  setMinigameTutorialAutoShow,
  shouldAutoShowMinigameTutorial,
  type WorldMinigameTutorialId,
} from "@/lib/world/games/minigame-tutorials";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

/**
 * Shared first-time + on-demand tutorial controller for all /world mini-games.
 * Automatically opens once per mini-game unless the player opts to keep showing it,
 * and exposes `openTutorial` for any `?` / `Guide` button in setup or active HUDs.
 */
export function useMinigameTutorial(defaultId: WorldMinigameTutorialId) {
  const [activeId, setActiveId] = useState<WorldMinigameTutorialId | null>(null);
  const [isFirstTimeAuto, setIsFirstTimeAuto] = useState(false);

  const openTutorial = useCallback(
    (id: WorldMinigameTutorialId = defaultId, firstTime = false) => {
      setIsFirstTimeAuto(firstTime);
      setActiveId(id);
    },
    [defaultId],
  );

  const triggerIfFirstTime = useCallback(
    (id: WorldMinigameTutorialId = defaultId): boolean => {
      if (!shouldAutoShowMinigameTutorial(id)) return false;
      setIsFirstTimeAuto(true);
      setActiveId(id);
      return true;
    },
    [defaultId],
  );

  const closeTutorial = useCallback(
    (showNextTime: boolean) => {
      if (activeId) {
        setMinigameTutorialAutoShow(activeId, showNextTime);
      }
      setActiveId(null);
      setIsFirstTimeAuto(false);
    },
    [activeId],
  );

  return {
    tutorialId: activeId,
    tutorialOpen: activeId !== null,
    isFirstTimeAuto,
    openTutorial,
    triggerIfFirstTime,
    closeTutorial,
  };
}

/** Compact `?` button placed cleanly inside mini-game setup modals & top scorebugs. */
export function MinigameTutorialButton({
  onClick,
  label = "Guide",
  compact = false,
  dark = true,
  className,
}: {
  onClick: () => void;
  label?: string;
  compact?: boolean;
  dark?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title="How to play & controls"
      aria-label="Open how to play and controls guide"
      className={cn(
        "inline-flex items-center justify-center gap-1 rounded-full font-mono text-[10px] font-bold transition-colors active:scale-95",
        compact ? "h-6 w-6 px-0" : "h-7 px-2.5",
        dark
          ? "border border-white/20 bg-white/10 text-sky-200 hover:bg-white/20 hover:text-white"
          : "border border-border bg-surface text-muted-foreground hover:bg-subtle hover:text-foreground",
        className,
      )}
    >
      <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {!compact ? <span>{label}</span> : null}
    </button>
  );
}

/**
 * Graphics-tier-aware Mini-Game Tutorial & Controls Overlay.
 * Fits desktop, mobile portrait, and compact mobile landscape (`844×390`) without clipping.
 */
export function WorldMinigameTutorialModal({
  tutorialId,
  isFirstTime,
  uiFx,
  onClose,
}: {
  tutorialId: WorldMinigameTutorialId;
  isFirstTime: boolean;
  uiFx: WorldUiFxProfile;
  onClose: (showNextTime: boolean) => void;
}) {
  const spec = MINIGAME_TUTORIALS[tutorialId];
  const [showNextTime, setShowNextTime] = useState(
    () => !isFirstTime && shouldAutoShowMinigameTutorial(tutorialId),
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose(showNextTime);
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [onClose, showNextTime]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${spec.title} tutorial`}
      className={cn(
        "pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center p-2.5 sm:p-4 [@media(max-height:520px)]:p-1.5",
        uiFx.scrimClass,
      )}
      onClick={() => onClose(showNextTime)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "flex max-h-[92dvh] w-full max-w-[600px] flex-col overflow-hidden rounded-2xl border border-white/20 text-white [@media(max-height:520px)]:max-h-[96dvh] [@media(max-height:520px)]:max-w-[700px]",
          uiFx.panelSurfaceClass,
        )}
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/12 px-4 py-3 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-500/20 text-sky-300">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-sm font-black tracking-tight uppercase">
                  {spec.title}
                </h2>
                {isFirstTime ? (
                  <span className="shrink-0 rounded-full bg-amber-400 px-1.5 py-0.5 font-mono text-[9px] font-black text-slate-950 uppercase">
                    First Play
                  </span>
                ) : null}
              </div>
              <p className="truncate font-mono text-[10px] text-white/65">
                {spec.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onClose(showNextTime)}
            aria-label="Close tutorial"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white/80 hover:bg-white/18 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {/* Responsive 2-Column Body (stacks cleanly on narrow mobile, side-by-side on desktop & landscape!) */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto overscroll-contain p-4 sm:grid-cols-2 [@media(max-height:520px)]:grid-cols-2 [@media(max-height:520px)]:gap-2.5 [@media(max-height:520px)]:p-3">
          {/* Left: Goal & Rules */}
          <section className="space-y-2.5">
            <div className="rounded-xl border border-sky-400/30 bg-sky-500/12 px-3 py-2">
              <p className="font-mono text-[9.5px] font-bold tracking-wider text-sky-300 uppercase">
                Goal
              </p>
              <p className="mt-0.5 text-xs leading-snug text-white/95">
                {spec.goal}
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="font-mono text-[9.5px] font-bold tracking-wider text-white/60 uppercase">
                How to Play
              </p>
              <ol className="space-y-1.5">
                {spec.rules.map((rule, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11.5px] leading-snug text-white/90"
                  >
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-400/20 font-mono text-[9.5px] font-black text-amber-300">
                      {idx + 1}
                    </span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-amber-300/30 bg-amber-400/10 px-3 py-2 text-[11px] leading-snug text-amber-100">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
              <span>{spec.proTip}</span>
            </div>
          </section>

          {/* Right: Controls Map (Desktop + Mobile Touch) */}
          <section className="space-y-2">
            <p className="flex items-center gap-1.5 font-mono text-[9.5px] font-bold tracking-wider text-white/60 uppercase">
              <Gamepad2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              <span>Controls (Keyboard &amp; Touch)</span>
            </p>
            <div className="space-y-1.5">
              {spec.controls.map((c) => (
                <div
                  key={c.action}
                  className="rounded-xl border border-white/12 bg-white/5 px-2.5 py-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-semibold text-white">
                      {c.action}
                    </span>
                    <kbd className="shrink-0 rounded-md border border-sky-300/40 bg-sky-500/20 px-1.5 py-0.5 font-mono text-[9.5px] font-black text-sky-200">
                      {c.keys}
                    </kbd>
                  </div>
                  <p className="mt-0.5 font-mono text-[9.5px] text-white/60">
                    Touch: {c.touch}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Footer with "Show automatically next time" opt-in + Start CTA */}
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/12 px-4 py-2.5 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-2">
          <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-white/75 select-none hover:text-white">
            <input
              type="checkbox"
              checked={showNextTime}
              onChange={(e) => setShowNextTime(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-sky-400"
            />
            <span>Show tutorial automatically next time</span>
          </label>
          <Button
            type="button"
            size="sm"
            onClick={() => onClose(showNextTime)}
            className="h-9 gap-1.5 bg-sky-500 px-4 font-mono text-xs font-black text-white hover:bg-sky-400"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            {isFirstTime ? "Got It, Let's Play!" : "Back to Game"}
          </Button>
        </footer>
      </div>
    </div>
  );
}
