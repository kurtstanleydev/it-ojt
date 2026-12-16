"use client";

import { Award, Dumbbell, GraduationCap, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useMinigamePractice, WorldPracticeOverlays } from "@/components/world/world-minigame-tutorial";
import { GymWinBadge } from "@/components/world/world-win-celebration";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import {
  applyGymAction,
  createGymSimState,
  GYM_MINIGAME_SPECS,
  releaseGymHold,
  snapshotGymDisplay,
  snapshotGymPose,
  stepGymSim,
  type GymHudDisplay,
  type GymMinigameResult,
  type GymSimOutcome,
} from "@/lib/world/gym-minigames";
import { playGameWinFanfare, playGymCueSfx } from "@/lib/world/sfx";
import type {
  GymMinigameId,
  GymWorkoutLiveState,
  WorldGraphicsQuality,
} from "@/lib/world/types";

interface WorldGymMinigameHudProps {
  minigameId: GymMinigameId;
  graphicsQuality?: WorldGraphicsQuality;
  onPoseUpdate: (pose: GymWorkoutLiveState) => void;
  onComplete: (result: GymMinigameResult) => void;
  onExit: () => void;
}

export function WorldGymMinigameHud({
  minigameId,
  graphicsQuality = "balanced",
  onPoseUpdate,
  onComplete,
  onExit,
}: WorldGymMinigameHudProps) {
  const uiFx = getWorldUiFxProfile(graphicsQuality);
  const practice = useMinigamePractice("gym");
  const { practiceRef, triggerIfFirstTime, recordAction } = practice;
  const lastPracticeProgRef = useRef(0);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      triggerIfFirstTime("gym");
    });
    return () => window.cancelAnimationFrame(id);
  }, [triggerIfFirstTime]);
  const spec = GYM_MINIGAME_SPECS[minigameId];
  const [initialSim] = useState(() => createGymSimState(minigameId));
  const simRef = useRef(initialSim);
  const [result, setResult] = useState<GymMinigameResult | null>(null);
  const [display, setDisplay] = useState<GymHudDisplay>(() =>
    snapshotGymDisplay(initialSim),
  );

  const poseCbRef = useRef(onPoseUpdate);
  const completeCbRef = useRef(onComplete);
  useEffect(() => {
    poseCbRef.current = onPoseUpdate;
    completeCbRef.current = onComplete;
  }, [onPoseUpdate, onComplete]);

  const applyOutcome = useCallback((outcome: GymSimOutcome) => {
    if (outcome.sfx) playGymCueSfx(outcome.sfx);
    if (practiceRef.current !== null) {
      if (simRef.current.done) simRef.current.done = false;
      const snapProg = snapshotGymDisplay(simRef.current).progress;
      const stepThreshold = spec.mechanic === "pace-keep" || spec.mechanic === "balance-hold" ? 15 : 1;
      if (snapProg >= lastPracticeProgRef.current + stepThreshold) {
        lastPracticeProgRef.current = snapProg;
        recordAction("rep");
      }
      return;
    }
    if (outcome.finished) {
      setResult(outcome.finished);
      playGameWinFanfare("gym");
      completeCbRef.current(outcome.finished);
    }
  }, [practiceRef, recordAction, spec.mechanic]);

  const triggerAction = useCallback(
    (act: "left" | "right" | "space") => applyOutcome(applyGymAction(simRef.current, act)),
    [applyOutcome],
  );

  const handleReleaseHold = useCallback(
    () => applyOutcome(releaseGymHold(simRef.current)),
    [applyOutcome],
  );

  const resetGame = useCallback(() => {
    simRef.current = createGymSimState(minigameId);
    lastPracticeProgRef.current = 0;
    setResult(null);
    setDisplay(snapshotGymDisplay(simRef.current));
  }, [minigameId]);

  const handleStartPractice = useCallback(() => {
    resetGame();
    practice.startPractice("gym");
  }, [practice, resetGame]);

  const handleFinishPractice = useCallback((showNext: boolean) => {
    practice.finishPractice(showNext);
    resetGame();
  }, [practice, resetGame]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onExit();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (simRef.current.done) return;
      const k = e.key.toLowerCase();
      if (spec.mechanic === "hold-release" && (e.key === " " || k === "w")) {
        e.preventDefault();
        simRef.current.holding = true;
        return;
      }
      if (spec.mechanic === "balance-hold") {
        if (k === "a" || k === "arrowleft") { e.preventDefault(); simRef.current.steerDir = -1; }
        else if (k === "d" || k === "arrowright") { e.preventDefault(); simRef.current.steerDir = 1; }
        return;
      }
      if (e.repeat) return;
      if (k === "a" || k === "arrowleft") { e.preventDefault(); triggerAction("left"); }
      else if (k === "d" || k === "arrowright") { e.preventDefault(); triggerAction("right"); }
      else if (e.key === " " || k === "enter") { e.preventDefault(); triggerAction("space"); }
    }

    function onKeyUp(e: KeyboardEvent) {
      const k = e.key.toLowerCase();
      if (spec.mechanic === "hold-release" && (e.key === " " || k === "w")) handleReleaseHold();
      if (spec.mechanic === "balance-hold" && (k === "a" || k === "arrowleft" || k === "d" || k === "arrowright")) {
        simRef.current.steerDir = 0;
      }
    }

    const clearHeld = () => {
      if (spec.mechanic === "hold-release" && simRef.current.holding) handleReleaseHold();
      simRef.current.steerDir = 0;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearHeld);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearHeld);
    };
  }, [handleReleaseHold, onExit, spec.mechanic, triggerAction]);

  useEffect(() => {
    let rafId = 0;
    let lastMs = performance.now();
    let uiAcc = 0;

    function tick(nowMs: number) {
      const dt = Math.min(0.05, (nowMs - lastMs) / 1000);
      lastMs = nowMs;
      const s = simRef.current;
      const practicing = practiceRef.current !== null;
      if (!s.done) {
        const outcome = stepGymSim(s, practicing ? dt * 0.55 : dt, { disableTimerExpiry: practicing });
        if (practicing) {
          if (s.done) s.done = false;
          const snapProg = snapshotGymDisplay(s).progress;
          const stepThreshold = spec.mechanic === "pace-keep" || spec.mechanic === "balance-hold" ? 15 : 1;
          if (snapProg >= lastPracticeProgRef.current + stepThreshold) {
            lastPracticeProgRef.current = snapProg;
            recordAction("rep");
          }
          if (outcome.sfx) playGymCueSfx(outcome.sfx);
        } else {
          applyOutcome(outcome);
        }
        poseCbRef.current(snapshotGymPose(s));
        uiAcc += dt;
        if (uiAcc >= 0.032) {
          uiAcc = 0;
          setDisplay(snapshotGymDisplay(s));
        }
      }
      rafId = window.requestAnimationFrame(tick);
    }

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [applyOutcome, practiceRef, recordAction, spec.mechanic]);

  const isMeterMechanic =
    spec.mechanic === "timing-reps" ||
    spec.mechanic === "pace-keep" ||
    spec.mechanic === "hold-release" ||
    spec.mechanic === "balance-hold";

  return (
    <>
      <WorldPracticeOverlays
        practice={practice.practice}
        controlsModalId={practice.controlsModalId}
        uiFx={uiFx}
        onFinish={handleFinishPractice}
        onReplay={() => { resetGame(); practice.replayPractice(); }}
        onOpenControls={practice.openControlsSheet}
        onCloseControls={practice.closeControlsSheet}
      />
      <div className="pointer-events-none absolute right-[max(0.625rem,env(safe-area-inset-right))] bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-[max(0.625rem,env(safe-area-inset-left))] z-30 flex justify-center [@media(max-height:520px)]:bottom-[max(0.35rem,env(safe-area-inset-bottom))]">
      <div className="pointer-events-auto w-full max-w-md rounded-xl border border-border bg-surface/92 p-3 text-foreground shadow-[var(--shadow-popover)] backdrop-blur-md [@media(max-height:520px)]:max-w-lg [@media(max-height:520px)]:p-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Dumbbell className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
            <span className="truncate text-xs font-semibold">{spec.title}</span>
            <span className="rounded-full bg-subtle px-2 py-0.5 font-mono text-[10px] font-semibold text-primary tabular-nums">
              {spec.mechanic === "pace-keep" || spec.mechanic === "balance-hold"
                ? `${display.progress}%`
                : `${display.progress}/${display.total}`}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {!result ? (
              <span className="font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">
                {practice.isPracticing ? "PRACTICE" : `${display.timeLeft.toFixed(1)}s`}
              </span>
            ) : null}
            <button
              type="button"
              onClick={handleStartPractice}
              title="Interactive practice demo"
              aria-label="Start interactive workout practice"
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-emerald-500 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-emerald-400"
            >
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onExit}
              aria-label="Exit workout"
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {result ? (
          <div className="mt-2.5 space-y-2.5">
            <div className="flex items-center justify-between rounded-lg border border-primary/35 bg-primary/10 px-3 py-2">
              <div className="flex items-center gap-2.5">
                <GymWinBadge rank={result.rank} uiFx={uiFx} />
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    {spec.ui?.completeHeading ?? "Workout Complete"} · {result.scorePercent}%
                  </p>
                  <p className="font-mono text-[10.5px] text-muted-foreground">
                    {result.summary} · {result.rewardBadge}
                  </p>
                </div>
              </div>
              <Award className="h-5 w-5 text-amber-500" aria-hidden="true" />
            </div>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="outline" onClick={resetGame} className="h-8 flex-1">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Play Again
              </Button>
              <Button type="button" size="sm" onClick={onExit} className="h-8 flex-1">
                Done
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-2.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
              <span
                className={
                  display.feedbackTone === "gold"
                    ? "font-bold text-amber-500"
                    : display.feedbackTone === "good"
                      ? "font-semibold text-emerald-500"
                      : display.feedbackTone === "miss"
                        ? "font-semibold text-destructive"
                        : "text-muted-foreground"
                }
              >
                {display.feedback}
              </span>
              <span className="text-muted-foreground">{spec.controlHint}</span>
            </div>

            {isMeterMechanic ? (
              <div className="relative h-5 w-full overflow-hidden rounded-full border border-border bg-canvas">
                <div
                  className="absolute top-0 bottom-0 bg-emerald-500/30"
                  style={{
                    left: `${display.targetMin * 100}%`,
                    width: `${(display.targetMax - display.targetMin) * 100}%`,
                  }}
                />
                <div
                  className="absolute top-0.5 bottom-0.5 w-2.5 -translate-x-1/2 rounded-full bg-primary shadow-sm"
                  style={{ left: `${display.gauge * 100}%` }}
                />
              </div>
            ) : (
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-subtle">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.min(100, (display.progress / display.total) * 100)}%` }}
                />
              </div>
            )}

            {spec.mechanic === "hold-release" ? (
              <Button
                type="button"
                size="sm"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  simRef.current.holding = true;
                }}
                onPointerUp={handleReleaseHold}
                onPointerCancel={handleReleaseHold}
                className="h-9 w-full font-mono text-xs font-bold select-none"
              >
                {display.holding
                  ? (spec.ui?.releaseLabel ?? "RELEASE IN TARGET ZONE!")
                  : (spec.ui?.holdLabel ??
                      (minigameId === "ergo-row"
                        ? "HOLD TO ROW (SPACE)"
                        : "HOLD TO SQUEEZE (SPACE)"))}
              </Button>
            ) : spec.mechanic === "balance-hold" ? (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    simRef.current.steerDir = -1;
                  }}
                  onPointerUp={() => { simRef.current.steerDir = 0; }}
                  onPointerCancel={() => { simRef.current.steerDir = 0; }}
                  className="h-9 font-mono text-xs font-bold select-none"
                >
                  ← Lean Left (A)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    simRef.current.steerDir = 1;
                  }}
                  onPointerUp={() => { simRef.current.steerDir = 0; }}
                  onPointerCancel={() => { simRef.current.steerDir = 0; }}
                  className="h-9 font-mono text-xs font-bold select-none"
                >
                  Lean Right (D) →
                </Button>
              </div>
            ) : spec.mechanic === "alternating-rhythm" || spec.mechanic === "sprint-dash" ? (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={display.cue === "left" ? "default" : "outline"}
                  onPointerDown={() => triggerAction("left")}
                  className="h-9 font-mono text-xs font-bold select-none"
                >
                  {spec.ui?.leftLabel ?? "← LEFT (A)"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={display.cue === "right" ? "default" : "outline"}
                  onPointerDown={() => triggerAction("right")}
                  className="h-9 font-mono text-xs font-bold select-none"
                >
                  {spec.ui?.rightLabel ?? "RIGHT (D) →"}
                </Button>
              </div>
            ) : spec.mechanic === "combo-punch" ? (
              <div className="grid grid-cols-3 gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={display.cue === "left" ? "default" : "outline"}
                  onPointerDown={() => triggerAction("left")}
                  className="h-9 font-mono text-[11px] font-bold select-none"
                >
                  {spec.ui?.leftLabel ?? "JAB (A)"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={display.cue === "power" ? "default" : "outline"}
                  onPointerDown={() => triggerAction("space")}
                  className="h-9 font-mono text-[11px] font-bold select-none"
                >
                  {spec.ui?.centerLabel ?? "HOOK (SPACE)"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={display.cue === "right" ? "default" : "outline"}
                  onPointerDown={() => triggerAction("right")}
                  className="h-9 font-mono text-[11px] font-bold select-none"
                >
                  {spec.ui?.rightLabel ?? "CROSS (D)"}
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                size="sm"
                onPointerDown={() => triggerAction("space")}
                className="h-9 w-full font-mono text-xs font-bold select-none"
              >
                {spec.ui?.pressLabel ??
                  (spec.mechanic === "pace-keep" ? "STEP! (SPACE)" : "PRESS NOW! (SPACE)")}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
    </>
  );
}
