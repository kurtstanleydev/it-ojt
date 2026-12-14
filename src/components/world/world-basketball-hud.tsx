"use client";

import { Bot, Users } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { WorldBasketballMultiplayer } from "@/components/world/world-basketball-multiplayer";
import { BasketballScorebug } from "@/components/world/world-basketball-scorebug";
import {
  BasketballResultCard,
  BasketballShotMeter,
  BasketballStyleDock,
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
  triggerBasketballPumpFake,
  type BasketballActionOutcome,
} from "@/lib/world/basketball/kuroko-engine";
import { KUROKO_STYLE_ORDER, KUROKO_STYLES } from "@/lib/world/basketball/kuroko-styles";
import type {
  BasketballCamView,
  BasketballHudDisplay,
  BasketballLivePose,
  BasketballMatchResult,
  BasketballMoveInput,
  BasketballShotLaunch,
  KurokoStyleId,
} from "@/lib/world/basketball/kuroko-types";
import { playBasketballSfx } from "@/lib/world/sfx-basketball";

interface WorldBasketballHudProps {
  currentUserId: string;
  currentUserName: string;
  sendWorldEvent: (topic: string, data: Record<string, unknown>) => void;
  subscribeWorldEvent: (
    topic: string,
    handler: (data: Record<string, unknown>) => void,
  ) => () => void;
  onPoseUpdate: (pose: BasketballLivePose) => void;
  onLaunchShot: (shot: BasketballShotLaunch) => void;
  onCallout: (text: string) => void;
  onComplete: (result: BasketballMatchResult) => void;
  onExit: () => void;
}

export function WorldBasketballHud({
  currentUserId,
  currentUserName,
  sendWorldEvent,
  subscribeWorldEvent,
  onPoseUpdate,
  onLaunchShot,
  onCallout,
  onComplete,
  onExit,
}: WorldBasketballHudProps) {
  const [courtMode, setCourtMode] = useState<"solo" | "multiplayer">("solo");
  const simRef = useRef(createBasketballMatchState("kuroko"));
  const camViewRef = useRef<BasketballCamView>("broadcast");
  const keysRef = useRef<Set<string>>(new Set());
  const stickRef = useRef({ moveX: 0, moveZ: 0, sprint: false });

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
    return { moveX, moveZ, sprint, camView: camViewRef.current };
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

  const handleToggleCam = useCallback(() => {
    const next: BasketballCamView = camViewRef.current === "broadcast" ? "2k" : "broadcast";
    camViewRef.current = next;
    simRef.current.camView = next;
    setDisplay(snapshotBasketballDisplay(simRef.current));
  }, []);

  const handleCrossoverOrSteal = useCallback(() => {
    applyOutcome(triggerBasketballCrossover(simRef.current, readMoveInput()));
    setDisplay(snapshotBasketballDisplay(simRef.current));
  }, [applyOutcome, readMoveInput]);

  const handlePumpFake = useCallback(() => {
    applyOutcome(triggerBasketballPumpFake(simRef.current));
    setDisplay(snapshotBasketballDisplay(simRef.current));
  }, [applyOutcome]);

  const handlePrimaryDown = useCallback(() => {
    applyOutcome(startBasketballCharge(simRef.current));
    setDisplay(snapshotBasketballDisplay(simRef.current));
  }, [applyOutcome]);

  const handlePrimaryUp = useCallback(() => {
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
    simRef.current = createBasketballMatchState(style, Date.now() & 0xffffff, camViewRef.current);
    setResult(null);
    setDisplay(snapshotBasketballDisplay(simRef.current));
  }, []);

  useEffect(() => {
    if (courtMode !== "solo") return;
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
        if (!e.repeat) handlePrimaryDown();
        return;
      }
      if (e.repeat) return;
      if (k === "q") {
        e.preventDefault();
        handleCrossoverOrSteal();
      } else if (k === "e") {
        e.preventDefault();
        handlePumpFake();
      } else if (k === "z") {
        e.preventDefault();
        handleEnterZone();
      } else if (k === "c") {
        e.preventDefault();
        handleToggleCam();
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
        handlePrimaryUp();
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
    courtMode,
    handleCrossoverOrSteal,
    handleEnterZone,
    handlePrimaryDown,
    handlePrimaryUp,
    handlePumpFake,
    handleSelectStyle,
    handleToggleCam,
    onExit,
  ]);

  useEffect(() => {
    if (courtMode !== "solo") return;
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
  }, [applyOutcome, courtMode, readMoveInput]);

  const spec = KUROKO_STYLES[display.styleId];
  const botBall = display.possession === "bot" || display.possession === "check-bot";

  return (
    <>
      <div className="pointer-events-none absolute top-2.5 right-3 left-3 z-40 flex justify-center">
        <div className="pointer-events-auto inline-flex items-center gap-0.5 rounded-full border border-white/15 bg-[#090D14]/88 p-0.5 shadow-lg backdrop-blur-md">
          <button
            type="button"
            onClick={() => setCourtMode("solo")}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold transition-colors ${
              courtMode === "solo"
                ? "bg-primary text-primary-foreground"
                : "text-white/70 hover:text-white"
            }`}
          >
            <Bot className="h-3 w-3" aria-hidden="true" />
            Solo vs Bot
          </button>
          <button
            type="button"
            onClick={() => setCourtMode("multiplayer")}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold transition-colors ${
              courtMode === "multiplayer"
                ? "bg-primary text-primary-foreground"
                : "text-white/70 hover:text-white"
            }`}
          >
            <Users className="h-3 w-3" aria-hidden="true" />
            Multiplayer 1v1–3v3
          </button>
        </div>
      </div>

      {courtMode === "multiplayer" ? (
        <WorldBasketballMultiplayer
          currentUserId={currentUserId}
          currentUserName={currentUserName}
          sendWorldEvent={sendWorldEvent}
          subscribeWorldEvent={subscribeWorldEvent}
          onLaunchShot={onLaunchShot}
          onCallout={onCallout}
          onExit={onExit}
        />
      ) : (
        <>
          <BasketballScorebug
        display={display}
        onCycleStyle={handleCycleStyle}
        onToggleCam={handleToggleCam}
        onExit={onExit}
      />

      {display.bannerText && !result ? (
        <div className="pointer-events-none absolute top-16 left-4 z-30">
          <div
            style={{
              borderLeftColor:
                display.bannerTone === "miss"
                  ? "#EF4444"
                  : display.bannerTone === "gold"
                    ? "#FACC15"
                    : spec.accentHex,
            }}
            className="rounded-r-md border-l-4 bg-[#090D14]/88 px-3 py-1.5 font-mono text-xs font-black tracking-widest text-white uppercase shadow-lg backdrop-blur-sm"
          >
            {display.bannerText}
          </div>
        </div>
      ) : null}

      {!result ? <BasketballShotMeter display={display} accentHex={spec.accentHex} /> : null}

      {!result ? (
        <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-30 hidden items-end justify-between md:flex">
          <BasketballStyleDock
            display={display}
            accentHex={spec.accentHex}
            onSelectStyle={handleSelectStyle}
            onEnterZone={handleEnterZone}
          />
          <div className="flex items-center gap-2 rounded-full border border-white/12 bg-[#090D14]/82 px-3 py-1.5 font-mono text-[10px] text-white/75 backdrop-blur-md">
            {display.possession === "loose" ? (
              <>
                <span>
                  <strong className="text-white">WASD</strong> Chase
                </span>
                <span>·</span>
                <span>
                  <strong className="text-white">SHIFT</strong> Hustle
                </span>
                <span>·</span>
                <span>
                  <strong className="text-white">SPACE</strong> Rebound
                </span>
              </>
            ) : botBall ? (
              <>
                <span>
                  <strong className="text-white">WASD</strong> Slide
                </span>
                <span>·</span>
                <span>
                  <strong className="text-white">SHIFT</strong> Clamps
                </span>
                <span>·</span>
                <span>
                  <strong className="text-white">Q</strong> Steal
                </span>
                <span>·</span>
                <span>
                  <strong className="text-white">SPACE</strong> Block
                </span>
                <span>·</span>
                <span>
                  <strong className="text-white">C</strong> Cam
                </span>
              </>
            ) : (
              <>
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
                  <strong className="text-white">E</strong> Fake
                </span>
                <span>·</span>
                <span>
                  <strong className="text-white">SPACE</strong> {display.canDunk ? "Dunk" : "Shoot"}
                </span>
                <span>·</span>
                <span>
                  <strong className="text-white">C</strong> Cam
                </span>
              </>
            )}
          </div>
        </div>
      ) : null}

      {!result ? (
        <BasketballTouchControls
          display={display}
          accentHex={spec.accentHex}
          onStickChange={handleStickChange}
          onCrossoverOrSteal={handleCrossoverOrSteal}
          onPumpFake={handlePumpFake}
          onPrimaryDown={handlePrimaryDown}
          onPrimaryUp={handlePrimaryUp}
          onEnterZone={handleEnterZone}
        />
      ) : null}

      {result ? (
        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <BasketballResultCard
            result={result}
            accentHex={spec.accentHex}
            onPlayAgain={handlePlayAgain}
            onExit={onExit}
          />
        </div>
      ) : null}
        </>
      )}
    </>
  );
}
