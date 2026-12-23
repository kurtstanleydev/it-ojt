"use client";

import {
  BookOpen,
  Check,
  CheckCircle2,
  FastForward,
  Gamepad2,
  GraduationCap,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import {
  advancePracticeDrill,
  createPracticeState,
  MINIGAME_TUTORIALS,
  setMinigameTutorialAutoShow,
  shouldAutoShowMinigameTutorial,
  type MinigamePracticeState,
  type WorldMinigameTutorialId,
} from "@/lib/world/games/minigame-tutorials";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { playWorldChime } from "@/lib/world/sfx";
import { cn } from "@/lib/utils";

/**
 * Live playable practice controller shared by every /world mini-game.
 * Automatically runs interactive hands-on drills on a player's first play (unless opted out),
 * tracks live actions in real time, and lets the player replay or skip into the real match anytime.
 */
export function useMinigamePractice(defaultId: WorldMinigameTutorialId) {
  const [practice, setPractice] = useState<MinigamePracticeState | null>(null);
  const [controlsModalId, setControlsModalId] = useState<WorldMinigameTutorialId | null>(null);
  const practiceRef = useRef<MinigamePracticeState | null>(null);

  useEffect(() => {
    practiceRef.current = practice;
  }, [practice]);

  const startPractice = useCallback(
    (id: WorldMinigameTutorialId = defaultId, firstTime = false) => {
      const next = createPracticeState(id, firstTime);
      practiceRef.current = next;
      setPractice(next);
      setControlsModalId(null);
    },
    [defaultId],
  );

  const triggerIfFirstTime = useCallback(
    (id: WorldMinigameTutorialId = defaultId): boolean => {
      if (!shouldAutoShowMinigameTutorial(id)) return false;
      const next = createPracticeState(id, true);
      practiceRef.current = next;
      setPractice(next);
      return true;
    },
    [defaultId],
  );

  const recordAction = useCallback((actionId: string, amount = 1) => {
    const cur = practiceRef.current;
    if (!cur || cur.allDone) return;
    const res = advancePracticeDrill(cur, actionId, amount);
    if (res.next === cur) return;
    practiceRef.current = res.next;
    setPractice(res.next);
    if (res.allCompleted) playWorldChime(1080);
    else if (res.stepCompleted) playWorldChime(860);
  }, []);

  const finishPractice = useCallback((showNextTime: boolean) => {
    const cur = practiceRef.current;
    if (cur) setMinigameTutorialAutoShow(cur.id, showNextTime);
    practiceRef.current = null;
    setPractice(null);
    setControlsModalId(null);
  }, []);

  const replayPractice = useCallback(() => {
    const cur = practiceRef.current;
    if (!cur) return;
    const next = createPracticeState(cur.id, cur.isFirstTime);
    practiceRef.current = next;
    setPractice(next);
  }, []);

  const openControlsSheet = useCallback(
    (id: WorldMinigameTutorialId = defaultId) => setControlsModalId(id),
    [defaultId],
  );
  const closeControlsSheet = useCallback(() => setControlsModalId(null), []);

  const currentStep =
    practice && !practice.allDone
      ? (MINIGAME_TUTORIALS[practice.id].drills[practice.stepIndex] ?? null)
      : null;

  return useMemo(
    () => ({
      practice,
      practiceRef,
      isPracticing: practice !== null,
      currentStepId: currentStep?.id ?? null,
      controlsModalId,
      startPractice,
      triggerIfFirstTime,
      recordAction,
      finishPractice,
      replayPractice,
      openControlsSheet,
      closeControlsSheet,
    }),
    [
      practice,
      currentStep?.id,
      controlsModalId,
      startPractice,
      triggerIfFirstTime,
      recordAction,
      finishPractice,
      replayPractice,
      openControlsSheet,
      closeControlsSheet,
    ],
  );
}

/** Compact `Practice` button placed inside mini-game setup modals & top HUDs. */
export function MinigameTutorialButton({
  onClick,
  label = "Practice",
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
      title="Interactive playable practice demo"
      aria-label="Start interactive practice demo"
      className={cn(
        "inline-flex items-center justify-center gap-1 rounded-full font-mono text-[10px] font-bold transition-colors active:scale-95",
        compact ? "h-6 w-6 px-0" : "h-7 px-2.5",
        dark
          ? "border border-emerald-300/35 bg-emerald-500/18 text-emerald-200 hover:bg-emerald-500/30 hover:text-white"
          : "border border-border bg-surface text-muted-foreground hover:bg-subtle hover:text-foreground",
        className,
      )}
    >
      <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {!compact ? <span>{label}</span> : null}
    </button>
  );
}

/**
 * Non-blocking floating Live Practice Coach HUD rendered directly over the live 3D arena or table.
 * Scales cleanly across all 4 graphics modes (Potato -> High) and compact landscape viewports.
 */
export function WorldMinigamePracticeBanner({
  practice,
  uiFx,
  placement = "top",
  onFinish,
  onReplay,
  onOpenControls,
}: {
  practice: MinigamePracticeState;
  uiFx: WorldUiFxProfile;
  placement?: "top" | "inline";
  onFinish: (showNextTime: boolean) => void;
  onReplay: () => void;
  onOpenControls: () => void;
}) {
  const spec = MINIGAME_TUTORIALS[practice.id];
  const drills = spec.drills;
  const step = drills[practice.stepIndex];
  const [showNextTime, setShowNextTime] = useState(
    () => !practice.isFirstTime && shouldAutoShowMinigameTutorial(practice.id),
  );

  const surfaceCls = cn(
    "pointer-events-auto w-full max-w-[460px] rounded-xl border text-white",
    practice.allDone ? "border-emerald-400/60" : "border-sky-400/45",
    uiFx.quality === "potato"
      ? "bg-[#0B1220]"
      : uiFx.backdropBlur
        ? "bg-[#0B1220]/90 backdrop-blur-md"
        : "bg-[#0B1220]/96",
    uiFx.cardShadows && "shadow-2xl",
  );

  const content = practice.allDone ? (
    <div className={cn(surfaceCls, "px-3.5 py-2.5 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:py-1.5")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-400" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-black tracking-wide text-emerald-300 uppercase">
              Practice Complete!
            </p>
            <p className="truncate text-[11px] text-white/80">
              You mastered {spec.title}. Ready for the real match?
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 font-mono text-[10px] font-bold text-white/85 hover:bg-white/18"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Replay
          </button>
          <Button
            type="button"
            size="sm"
            onClick={() => onFinish(showNextTime)}
            className="h-8 gap-1 bg-emerald-500 px-3 font-mono text-[11px] font-black text-slate-950 hover:bg-emerald-400"
          >
            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            Start Real Match
          </Button>
        </div>
      </div>
      <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 font-mono text-[10px] text-white/75 select-none hover:text-white [@media(max-height:520px)]:mt-1">
        <input
          type="checkbox"
          checked={showNextTime}
          onChange={(e) => setShowNextTime(e.target.checked)}
          className="h-3.5 w-3.5 rounded accent-emerald-400"
        />
        <span>Practice demo automatically next time</span>
      </label>
    </div>
  ) : step ? (
    <div className={cn(surfaceCls, "px-3 py-2 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:py-1.5")}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-emerald-400/20 px-1.5 py-0.5 font-mono text-[9px] font-black tracking-wider text-emerald-300 uppercase">
            <GraduationCap className="h-3 w-3" aria-hidden="true" />
            Practice {practice.stepIndex + 1}/{drills.length}
          </span>
          <div className="flex items-center gap-1" aria-hidden="true">
            {drills.map((d, idx) => (
              <span
                key={d.id}
                className={cn(
                  "flex h-3.5 w-3.5 items-center justify-center rounded-full font-mono text-[8px] font-black",
                  idx < practice.stepIndex
                    ? "bg-emerald-400 text-slate-950"
                    : idx === practice.stepIndex
                      ? "bg-sky-400 text-slate-950"
                      : "bg-white/15 text-white/50",
                )}
              >
                {idx < practice.stepIndex ? <Check className="h-2.5 w-2.5 stroke-[3]" /> : idx + 1}
              </span>
            ))}
          </div>
          {step.targetCount > 1 ? (
            <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 font-mono text-[9.5px] font-black text-amber-300 tabular-nums">
              {practice.stepProgress}/{step.targetCount}
            </span>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onOpenControls}
            className="inline-flex h-6 items-center gap-1 rounded-md border border-white/15 bg-white/8 px-2 font-mono text-[9.5px] font-bold text-sky-200 hover:bg-white/16"
          >
            <Gamepad2 className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">Keys</span>
          </button>
          <button
            type="button"
            onClick={() => onFinish(showNextTime)}
            className="inline-flex h-6 items-center gap-1 rounded-md border border-amber-300/35 bg-amber-400/18 px-2 font-mono text-[9.5px] font-black text-amber-200 hover:bg-amber-400/30"
          >
            <FastForward className="h-3 w-3" aria-hidden="true" />
            Skip
          </button>
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1 [@media(max-height:520px)]:mt-1">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-black tracking-tight text-white">
            {step.title}
            <span className="ml-1.5 font-normal text-white/75">{step.instruction}</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 font-mono text-[9.5px]">
          <kbd className="rounded border border-sky-300/50 bg-sky-500/25 px-1.5 py-0.5 font-black text-sky-200">
            {step.keys}
          </kbd>
          <span className="hidden text-white/60 sm:inline">· {step.touch}</span>
        </div>
      </div>
    </div>
  ) : null;

  if (!content) return null;
  if (placement === "inline") {
    return <div className="pointer-events-none flex w-full justify-center px-2 pt-1">{content}</div>;
  }
  return (
    <div className="pointer-events-none absolute top-14 right-2.5 left-2.5 z-40 flex justify-center [@media(max-height:520px)]:top-10">
      {content}
    </div>
  );
}

/** Full Controls & Pro-Tips Reference Sheet (opened optionally via `Keys` button). */
export function WorldMinigameControlsSheet({
  tutorialId,
  uiFx,
  onStartPractice,
  onClose,
}: {
  tutorialId: WorldMinigameTutorialId;
  uiFx: WorldUiFxProfile;
  onStartPractice?: () => void;
  onClose: () => void;
}) {
  const spec = MINIGAME_TUTORIALS[tutorialId];
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [onClose]);

  const sheet = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${spec.title} controls`}
      className={cn(
        "pointer-events-auto fixed inset-0 z-[65] flex items-center justify-center p-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))] pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:p-4 [@media(max-height:520px)]:p-1.5",
        uiFx.scrimClass,
      )}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "flex max-h-[90dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl border border-white/20 text-white [@media(max-height:520px)]:max-h-[95dvh] [@media(max-height:520px)]:max-w-[660px]",
          uiFx.panelSurfaceClass,
        )}
      >
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/12 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <BookOpen className="h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="truncate text-xs font-black tracking-tight uppercase">{spec.title}</h2>
              <p className="truncate font-mono text-[10px] text-white/60">{spec.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close controls sheet"
            className="inline-flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white/80 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/18 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white active:scale-95 [@media(max-height:520px)]:h-7 [@media(max-height:520px)]:w-7"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto overscroll-contain p-3.5 sm:grid-cols-2 [@media(max-height:520px)]:grid-cols-2 [@media(max-height:520px)]:p-2.5">
          <div className="space-y-1.5">
            {spec.rules.map((rule, idx) => (
              <p key={idx} className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] leading-snug text-white/90">
                <span className="mr-1.5 font-mono text-[10px] font-black text-amber-300">{idx + 1}.</span>
                {rule}
              </p>
            ))}
            <div className="flex items-start gap-1.5 rounded-lg border border-amber-300/30 bg-amber-400/10 px-2.5 py-1.5 text-[10.5px] text-amber-100">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
              <span>{spec.proTip}</span>
            </div>
          </div>
          <div className="space-y-1.5">
            {spec.controls.map((c) => (
              <div key={c.action} className="rounded-lg border border-white/12 bg-white/5 px-2.5 py-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-white">{c.action}</span>
                  <kbd className="shrink-0 rounded border border-sky-300/40 bg-sky-500/20 px-1.5 py-0.5 font-mono text-[9px] font-black text-sky-200">
                    {c.keys}
                  </kbd>
                </div>
                <p className="mt-0.5 font-mono text-[9px] text-white/60">Touch: {c.touch}</p>
              </div>
            ))}
          </div>
        </div>

        <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-white/12 px-4 py-2">
          {onStartPractice ? (
            <Button
              type="button"
              size="sm"
              onClick={onStartPractice}
              className="h-8 gap-1.5 bg-emerald-500 font-mono text-[11px] font-black text-slate-950 hover:bg-emerald-400"
            >
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              Try Live Practice
            </Button>
          ) : null}
          <Button type="button" size="sm" variant="outline" onClick={onClose} className="h-8 border-white/20 bg-white/10 text-white hover:bg-white/20">
            Close
          </Button>
        </footer>
      </div>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(sheet, document.body) : sheet;
}

/** Single-line helper rendering both the live Practice Banner and optional Controls Sheet. */
export function WorldPracticeOverlays({
  practice,
  controlsModalId,
  uiFx,
  placement = "top",
  onFinish,
  onReplay,
  onOpenControls,
  onCloseControls,
  onStartPracticeFromControls,
}: {
  practice: MinigamePracticeState | null;
  controlsModalId: WorldMinigameTutorialId | null;
  uiFx: WorldUiFxProfile;
  placement?: "top" | "inline";
  onFinish: (showNextTime: boolean) => void;
  onReplay: () => void;
  onOpenControls: (id: WorldMinigameTutorialId) => void;
  onCloseControls: () => void;
  onStartPracticeFromControls?: () => void;
}) {
  return (
    <>
      {practice ? (
        <WorldMinigamePracticeBanner
          practice={practice}
          uiFx={uiFx}
          placement={placement}
          onFinish={onFinish}
          onReplay={onReplay}
          onOpenControls={() => onOpenControls(practice.id)}
        />
      ) : null}
      {controlsModalId ? (
        <WorldMinigameControlsSheet
          tutorialId={controlsModalId}
          uiFx={uiFx}
          onStartPractice={onStartPracticeFromControls}
          onClose={onCloseControls}
        />
      ) : null}
    </>
  );
}
