"use client";

import { ChevronLeft, ChevronRight, Flame, X, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BasketballCourtSpotsBar,
  BasketballResultCard,
  BasketballStyleStrip,
} from "@/components/world/world-basketball-style-bar";
import { Button } from "@/components/ui/button";
import {
  activateBasketballZone,
  createBasketballMatchState,
  jumpToBasketballSpot,
  moveBasketballSpot,
  releaseBasketballShot,
  selectBasketballStyle,
  snapshotBasketballDisplay,
  snapshotBasketballPose,
  startBasketballCharge,
  stepBasketballMatch,
  triggerBasketballCrossover,
  type BasketballActionOutcome,
} from "@/lib/world/basketball/kuroko-engine";
import {
  KUROKO_STYLE_ORDER,
  KUROKO_STYLES,
} from "@/lib/world/basketball/kuroko-styles";
import type {
  BasketballHudDisplay,
  BasketballLivePose,
  BasketballMatchResult,
  BasketballShotLaunch,
  KurokoStyleId,
} from "@/lib/world/basketball/kuroko-types";
import { playBasketballSfx } from "@/lib/world/sfx-basketball";
import { cn } from "@/lib/utils";

interface WorldBasketballHudProps {
  onPoseUpdate: (pose: BasketballLivePose) => void;
  onLaunchShot: (shot: BasketballShotLaunch) => void;
  onCallout: (text: string) => void;
  onComplete: (result: BasketballMatchResult) => void;
  onExit: () => void;
}

export function WorldBasketballHud({
  onPoseUpdate,
  onLaunchShot,
  onCallout,
  onComplete,
  onExit,
}: WorldBasketballHudProps) {
  const simRef = useRef(createBasketballMatchState("kuroko"));
  const [result, setResult] = useState<BasketballMatchResult | null>(null);
  const [display, setDisplay] = useState<BasketballHudDisplay>(() =>
    snapshotBasketballDisplay(createBasketballMatchState("kuroko")),
  );

  const poseCbRef = useRef(onPoseUpdate);
  const shotCbRef = useRef(onLaunchShot);
  const calloutCbRef = useRef(onCallout);
  const completeCbRef = useRef(onComplete);
  useEffect(() => {
    poseCbRef.current = onPoseUpdate;
    shotCbRef.current = onLaunchShot;
    calloutCbRef.current = onCallout;
    completeCbRef.current = onComplete;
  }, [onPoseUpdate, onLaunchShot, onCallout, onComplete]);

  const applyOutcome = useCallback((outcome: BasketballActionOutcome) => {
    if (outcome.sfx) playBasketballSfx(outcome.sfx);
    if (outcome.shot) shotCbRef.current(outcome.shot);
    if (outcome.callout) calloutCbRef.current(outcome.callout);
    if (outcome.finished) {
      setResult(outcome.finished);
      completeCbRef.current(outcome.finished);
    }
  }, []);

  const handleSelectStyle = useCallback((styleId: KurokoStyleId) => {
    selectBasketballStyle(simRef.current, styleId);
    setDisplay(snapshotBasketballDisplay(simRef.current));
  }, []);

  const handleMove = useCallback(
    (delta: -1 | 1) => {
      applyOutcome(moveBasketballSpot(simRef.current, delta));
      setDisplay(snapshotBasketballDisplay(simRef.current));
    },
    [applyOutcome],
  );

  const handleSelectSpot = useCallback(
    (spotIndex: number) => {
      applyOutcome(jumpToBasketballSpot(simRef.current, spotIndex));
      setDisplay(snapshotBasketballDisplay(simRef.current));
    },
    [applyOutcome],
  );

  const handleCrossover = useCallback(() => {
    applyOutcome(triggerBasketballCrossover(simRef.current));
    setDisplay(snapshotBasketballDisplay(simRef.current));
  }, [applyOutcome]);

  const handleStartCharge = useCallback(() => {
    applyOutcome(startBasketballCharge(simRef.current));
    setDisplay(snapshotBasketballDisplay(simRef.current));
  }, [applyOutcome]);

  const handleReleaseShot = useCallback(() => {
    applyOutcome(releaseBasketballShot(simRef.current));
    setDisplay(snapshotBasketballDisplay(simRef.current));
  }, [applyOutcome]);

  const handleEnterZone = useCallback(() => {
    applyOutcome(activateBasketballZone(simRef.current));
    setDisplay(snapshotBasketballDisplay(simRef.current));
  }, [applyOutcome]);

  const handlePlayAgain = useCallback(() => {
    const style = simRef.current.styleId;
    simRef.current = createBasketballMatchState(style, Date.now() & 0xffffff);
    setResult(null);
    setDisplay(snapshotBasketballDisplay(simRef.current));
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onExit();
        return;
      }
      if (simRef.current.done) return;
      const k = e.key.toLowerCase();
      if (e.key === " ") {
        e.preventDefault();
        if (!e.repeat) handleStartCharge();
        return;
      }
      if (e.repeat) return;
      if (k === "a" || k === "arrowleft") {
        e.preventDefault();
        handleMove(-1);
      } else if (k === "d" || k === "arrowright") {
        e.preventDefault();
        handleMove(1);
      } else if (k === "q" || k === "shift") {
        e.preventDefault();
        handleCrossover();
      } else if (k === "z") {
        e.preventDefault();
        handleEnterZone();
      } else if (k >= "1" && k <= "5") {
        const picked = KUROKO_STYLE_ORDER[Number(k) - 1];
        if (picked) handleSelectStyle(picked);
      }
    }

    function onKeyUp(e: KeyboardEvent) {
      if (e.key === " ") {
        e.preventDefault();
        handleReleaseShot();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [
    handleCrossover,
    handleEnterZone,
    handleMove,
    handleReleaseShot,
    handleSelectStyle,
    handleStartCharge,
    onExit,
  ]);

  useEffect(() => {
    simRef.current.rngState = (Date.now() & 0xffffff) >>> 0;
    let rafId = 0;
    let lastMs = performance.now();
    let uiAcc = 0;

    function tick(nowMs: number) {
      const dt = Math.min(0.05, (nowMs - lastMs) / 1000);
      lastMs = nowMs;
      const s = simRef.current;
      applyOutcome(stepBasketballMatch(s, dt));
      poseCbRef.current(snapshotBasketballPose(s));
      uiAcc += dt;
      if (uiAcc >= 0.032) {
        uiAcc = 0;
        setDisplay(snapshotBasketballDisplay(s));
      }
      rafId = window.requestAnimationFrame(tick);
    }

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [applyOutcome]);

  const spec = KUROKO_STYLES[display.styleId];
  const zoneReady = !display.inZone && display.zoneGauge >= 100;

  return (
    <>
      {display.bannerText ? (
        <div className="pointer-events-none absolute top-14 right-3 left-3 z-30 flex justify-center">
          <div
            style={{
              borderColor: spec.accentHex,
              backgroundColor: `${spec.accentHex}22`,
              color: spec.accentHex,
            }}
            className="rounded-full border bg-surface/95 px-4 py-1 font-mono text-xs font-black tracking-wider uppercase shadow-[var(--shadow-popover)]"
          >
            {display.bannerText}
          </div>
        </div>
      ) : null}

      <div className="pointer-events-none absolute right-2.5 bottom-3 left-2.5 z-30 flex justify-center">
        <div
          style={display.inZone ? { borderColor: spec.accentHex } : undefined}
          className="pointer-events-auto w-full max-w-lg rounded-xl border border-border bg-surface/96 p-3 text-foreground shadow-[var(--shadow-popover)]"
        >
          {/* Scoreboard Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-white"
                style={{ backgroundColor: spec.accentHex }}
              >
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="font-mono text-sm font-black tabular-nums">
                {display.score} PTS
              </span>
              {display.streak >= 2 ? (
                <span
                  className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums"
                  style={{ backgroundColor: spec.accentHex }}
                >
                  {display.streak}x STREAK
                </span>
              ) : (
                <span className="truncate font-mono text-[10.5px] text-muted-foreground">
                  {display.spotLabel} · {display.inZone ? display.spotPoints + 1 : display.spotPoints}PT
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-muted-foreground tabular-nums">
                {display.started ? `${display.timeLeft.toFixed(1)}s` : "60.0s"}
              </span>
              <button
                type="button"
                onClick={onExit}
                aria-label="Exit Half-Court"
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {result ? (
            <BasketballResultCard
              result={result}
              accentHex={spec.accentHex}
              onPlayAgain={handlePlayAgain}
              onExit={onExit}
            />
          ) : (
            <div className="mt-2 space-y-2">
              <BasketballStyleStrip
                activeStyle={display.styleId}
                onSelectStyle={handleSelectStyle}
              />

              <BasketballCourtSpotsBar
                display={display}
                accentHex={spec.accentHex}
                onSelectSpot={handleSelectSpot}
              />

              {/* Zone Gauge + Instant Zone Trigger */}
              <div className="flex items-center gap-2">
                <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-subtle">
                  <div
                    className="h-full rounded-full transition-[width] duration-75"
                    style={{
                      width: `${display.zoneGauge}%`,
                      backgroundColor: spec.accentHex,
                    }}
                  />
                </div>
                {zoneReady ? (
                  <button
                    type="button"
                    onClick={handleEnterZone}
                    style={{ backgroundColor: spec.accentHex }}
                    className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 font-mono text-[10px] font-black text-white"
                  >
                    <Zap className="h-3 w-3" aria-hidden="true" />
                    ENTER ZONE [Z]
                  </button>
                ) : (
                  <span className="shrink-0 font-mono text-[10px] font-bold text-muted-foreground tabular-nums">
                    {display.inZone
                      ? `ZONE ${display.zoneTimeLeft.toFixed(1)}s`
                      : `ZONE ${display.zoneGauge}%`}
                  </span>
                )}
              </div>

              {/* Release Timing Meter */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
                  <span
                    className={cn(
                      "truncate font-semibold",
                      display.feedbackTone === "zone"
                        ? "font-bold"
                        : display.feedbackTone === "gold"
                          ? "font-bold text-amber-500"
                          : display.feedbackTone === "good"
                            ? "text-emerald-500"
                            : display.feedbackTone === "miss"
                              ? "text-destructive"
                              : "text-muted-foreground",
                    )}
                    style={
                      display.feedbackTone === "zone"
                        ? { color: spec.accentHex }
                        : undefined
                    }
                  >
                    {display.feedback}
                  </span>
                  <span className="shrink-0 text-[9.5px] text-muted-foreground">
                    {spec.signatureName}
                  </span>
                </div>

                <div className="relative h-4 w-full overflow-hidden rounded-full border border-border bg-canvas">
                  <div
                    className="absolute top-0 bottom-0 bg-emerald-500/28"
                    style={{
                      left: `${display.sweetMin * 100}%`,
                      width: `${(display.sweetMax - display.sweetMin) * 100}%`,
                    }}
                  />
                  <div
                    className="absolute top-0 bottom-0"
                    style={{
                      left: `${display.perfectMin * 100}%`,
                      width: `${(display.perfectMax - display.perfectMin) * 100}%`,
                      backgroundColor: `${spec.accentHex}75`,
                    }}
                  />
                  <div
                    className="absolute top-0.5 bottom-0.5 w-2 -translate-x-1/2 rounded-full bg-foreground shadow-sm"
                    style={{
                      left: `${display.meter * 100}%`,
                      opacity: display.charging ? 1 : 0.28,
                    }}
                  />
                </div>
              </div>

              {/* Tactile Controls (Mobile + Desktop) */}
              <div className="grid grid-cols-12 gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={display.charging || display.shotLocked || display.spotIndex === 0}
                  onPointerDown={() => handleMove(-1)}
                  aria-label="Move left"
                  className="col-span-2 h-9 px-0 select-none"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={display.charging || display.shotLocked || display.crossoverCooldown > 0}
                  onPointerDown={handleCrossover}
                  className="col-span-3 h-9 px-1.5 font-mono text-[10.5px] font-bold select-none"
                >
                  {display.crossoverCooldown > 0
                    ? `${display.crossoverCooldown.toFixed(1)}s`
                    : "JUKE [Q]"}
                </Button>
                <button
                  type="button"
                  disabled={display.shotLocked}
                  onPointerDown={handleStartCharge}
                  onPointerUp={handleReleaseShot}
                  onPointerLeave={handleReleaseShot}
                  onPointerCancel={handleReleaseShot}
                  style={{ backgroundColor: spec.accentHex }}
                  className="col-span-5 inline-flex h-9 items-center justify-center rounded-md px-2 font-mono text-[11px] font-black text-white transition-opacity select-none [touch-action:manipulation] disabled:opacity-45"
                >
                  {display.charging ? "RELEASE!" : "HOLD SHOOT [SPACE]"}
                </button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={
                    display.charging ||
                    display.shotLocked ||
                    display.spotIndex === 4
                  }
                  onPointerDown={() => handleMove(1)}
                  aria-label="Move right"
                  className="col-span-2 h-9 px-0 select-none"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
