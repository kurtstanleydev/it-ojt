"use client";

import { Flame, X, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BasketballResultCard,
  BasketballShotMeter,
  BasketballStyleDock,
  BasketballStyleIcon,
  BasketballTouchControls,
} from "@/components/world/world-basketball-style-bar";
import {
  activateBasketballZone,
  createBasketballMatchState,
  releaseBasketballShot,
  selectBasketballStyle,
  snapshotBasketballDisplay,
  snapshotBasketballPose,
  startBasketballCharge,
  stepBasketballMatch,
  triggerBasketballCrossover,
  type BasketballActionOutcome,
} from "@/lib/world/basketball/kuroko-engine";
import { KUROKO_STYLE_ORDER, KUROKO_STYLES } from "@/lib/world/basketball/kuroko-styles";
import type {
  BasketballHudDisplay,
  BasketballLivePose,
  BasketballMatchResult,
  BasketballMoveInput,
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
  const keysRef = useRef<Set<string>>(new Set());
  const stickRef = useRef<BasketballMoveInput>({ moveX: 0, moveZ: 0, sprint: false });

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

  const readMoveInput = useCallback((): BasketballMoveInput => {
    const keys = keysRef.current;
    let moveX = stickRef.current.moveX;
    let moveZ = stickRef.current.moveZ;
    if (keys.has("a") || keys.has("arrowleft")) moveX -= 1;
    if (keys.has("d") || keys.has("arrowright")) moveX += 1;
    if (keys.has("w") || keys.has("arrowup")) moveZ -= 1;
    if (keys.has("s") || keys.has("arrowdown")) moveZ += 1;
    const sprint = keys.has("shift") || stickRef.current.sprint;
    return { moveX, moveZ, sprint };
  }, []);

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

  const handleCycleStyle = useCallback(() => {
    const idx = KUROKO_STYLE_ORDER.indexOf(simRef.current.styleId);
    const next = KUROKO_STYLE_ORDER[(idx + 1) % KUROKO_STYLE_ORDER.length]!;
    handleSelectStyle(next);
  }, [handleSelectStyle]);

  const handleCrossover = useCallback(() => {
    applyOutcome(triggerBasketballCrossover(simRef.current, readMoveInput()));
    setDisplay(snapshotBasketballDisplay(simRef.current));
  }, [applyOutcome, readMoveInput]);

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

  const handleStickChange = useCallback((dx: number, dz: number, sprint: boolean) => {
    stickRef.current = { moveX: dx, moveZ: dz, sprint };
  }, []);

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
      if (
        k === "w" ||
        k === "a" ||
        k === "s" ||
        k === "d" ||
        k === "arrowup" ||
        k === "arrowdown" ||
        k === "arrowleft" ||
        k === "arrowright" ||
        k === "shift"
      ) {
        if (k.startsWith("arrow")) e.preventDefault();
        keysRef.current.add(k);
        return;
      }
      if (e.key === " ") {
        e.preventDefault();
        if (!e.repeat) handleStartCharge();
        return;
      }
      if (e.repeat) return;
      if (k === "q" || k === "e") {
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
      const k = e.key.toLowerCase();
      keysRef.current.delete(k);
      if (e.key === " ") {
        e.preventDefault();
        handleReleaseShot();
      }
    }

    function clearKeys() {
      keysRef.current.clear();
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearKeys);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearKeys);
    };
  }, [
    handleCrossover,
    handleEnterZone,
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
      applyOutcome(stepBasketballMatch(s, dt, readMoveInput()));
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
  }, [applyOutcome, readMoveInput]);

  const spec = KUROKO_STYLES[display.styleId];
  const zoneReady = !display.inZone && display.zoneGauge >= 100;
  const coverageText = display.defenderStunned
    ? "BROKEN"
    : display.contestLevel > 0.45
      ? "CONTEST"
      : "OPEN";

  return (
    <>
      {/* Top Broadcast Scorebug — slim 40px bar, zero court/hoop obstruction */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-30 flex justify-center">
        <div
          style={display.inZone ? { borderColor: spec.accentHex } : undefined}
          className="pointer-events-auto flex h-10 items-center gap-2.5 rounded-full border border-white/14 bg-[#0B0E14]/86 px-3 text-white shadow-xl backdrop-blur-md"
        >
          <button
            type="button"
            onClick={handleCycleStyle}
            title={`${spec.title} · Tap or press 1–5 to switch style`}
            aria-label={`Active style ${spec.title}, tap to switch`}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white transition-transform active:scale-95"
            style={{ backgroundColor: spec.accentHex }}
          >
            <BasketballStyleIcon id={display.styleId} className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-baseline gap-1.5">
            <span className="font-mono text-sm font-black tabular-nums">
              {display.score}
            </span>
            <span className="font-mono text-[9.5px] font-bold text-white/60">PTS</span>
            {display.streak >= 2 ? (
              <span
                style={{ backgroundColor: spec.accentHex }}
                className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[9.5px] font-black text-white tabular-nums"
              >
                <Flame className="h-2.5 w-2.5" aria-hidden="true" />
                {display.streak}x
              </span>
            ) : null}
          </div>

          <span className="h-4 w-px bg-white/15" />

          <span className="font-mono text-xs font-extrabold tabular-nums">
            {display.started ? `${display.timeLeft.toFixed(1)}s` : "60.0s"}
          </span>

          <span
            style={display.canDunk ? { backgroundColor: `${spec.accentHex}38`, color: spec.accentHex } : undefined}
            className={cn(
              "hidden rounded-full px-2 py-0.5 font-mono text-[9.5px] font-black tracking-wide sm:inline-flex",
              !display.canDunk &&
                (display.shotPoints === 3
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "bg-white/10 text-white/80"),
            )}
          >
            {display.canDunk ? "DUNK" : display.zoneLabel}
          </span>

          <span
            className={cn(
              "hidden font-mono text-[9.5px] font-bold sm:inline",
              display.defenderStunned
                ? "text-amber-400"
                : display.contestLevel > 0.45
                  ? "text-red-400"
                  : "text-emerald-400",
            )}
          >
            {coverageText}
          </span>

          <span className="hidden h-4 w-px bg-white/15 sm:inline-block" />

          {zoneReady ? (
            <button
              type="button"
              onClick={handleEnterZone}
              style={{ backgroundColor: spec.accentHex }}
              className="inline-flex h-6 items-center gap-1 rounded-full px-2.5 font-mono text-[10px] font-black text-white shadow"
            >
              <Zap className="h-3 w-3" aria-hidden="true" />
              ZONE [Z]
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <div className="h-1.5 w-14 overflow-hidden rounded-full bg-white/15 sm:w-20">
                <div
                  className="h-full rounded-full transition-[width] duration-75"
                  style={{
                    width: `${display.zoneGauge}%`,
                    backgroundColor: spec.accentHex,
                  }}
                />
              </div>
              <span className="font-mono text-[9.5px] font-bold text-white/75 tabular-nums">
                {display.inZone ? `${display.zoneTimeLeft.toFixed(0)}s` : `${display.zoneGauge}%`}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onExit}
            aria-label="Exit Half-Court"
            title="Exit (Esc)"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full text-white/65 hover:bg-white/12 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Left-aligned anime callout flash — never blocks backboard or player */}
      {display.bannerText && !result ? (
        <div className="pointer-events-none absolute top-16 left-4 z-30">
          <div
            style={{ borderLeftColor: spec.accentHex }}
            className="rounded-r-md border-l-4 bg-[#0B0E14]/88 px-3 py-1.5 font-mono text-xs font-black tracking-widest text-white uppercase shadow-lg backdrop-blur-sm"
          >
            {display.bannerText}
          </div>
        </div>
      ) : null}

      {/* Floating NBA 2K Vertical Shot Meter (hidden while dribbling!) */}
      {!result ? <BasketballShotMeter display={display} accentHex={spec.accentHex} /> : null}

      {/* Bottom Corners (Desktop) — zero center obstruction */}
      {!result ? (
        <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-30 hidden items-end justify-between md:flex">
          <BasketballStyleDock
            activeStyle={display.styleId}
            stamina={display.stamina}
            inZone={display.inZone}
            accentHex={spec.accentHex}
            onSelectStyle={handleSelectStyle}
          />
          <div className="flex items-center gap-2 rounded-full border border-white/12 bg-[#0B0E14]/78 px-3 py-1.5 font-mono text-[10px] text-white/75 backdrop-blur-md">
            <span>
              <strong className="text-white">WASD</strong> Move
            </span>
            <span>·</span>
            <span>
              <strong className="text-white">SHIFT</strong> Sprint
            </span>
            <span>·</span>
            <span>
              <strong className="text-white">Q</strong> Cross
            </span>
            <span>·</span>
            <span>
              <strong className="text-white">SPACE</strong> {display.canDunk ? "Dunk" : "Shoot"}
            </span>
            <span>·</span>
            <span>
              <strong className="text-white">Z</strong> Zone
            </span>
          </div>
        </div>
      ) : null}

      {/* Mobile Touch Controls (Thumbstick + Arcade Buttons in bottom corners) */}
      {!result ? (
        <BasketballTouchControls
          display={display}
          accentHex={spec.accentHex}
          onStickChange={handleStickChange}
          onCrossover={handleCrossover}
          onStartCharge={handleStartCharge}
          onReleaseShot={handleReleaseShot}
          onEnterZone={handleEnterZone}
        />
      ) : null}

      {/* Post-Match Box Score Modal */}
      {result ? (
        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
          <BasketballResultCard
            result={result}
            accentHex={spec.accentHex}
            onPlayAgain={handlePlayAgain}
            onExit={onExit}
          />
        </div>
      ) : null}
    </>
  );
}
