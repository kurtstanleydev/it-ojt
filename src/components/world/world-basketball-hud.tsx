"use client";

import { Award, Pause, Play, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatCourtClock, FullCourtControlsOverlay, WorldBasketballMultiplayer } from "@/components/world/world-basketball-multiplayer";
import { BasketballDesktopActionBar, BasketballScorebug } from "@/components/world/world-basketball-scorebug";
import { BasketballResultCard, BasketballShotMeter, BasketballStyleDock, BasketballTouchControls } from "@/components/world/world-basketball-style-bar";
import { BasketballPreMatchSetup, type BasketballLaunchChoice } from "@/components/world/world-minigame-setup";
import {
  MinigameTutorialButton,
  useMinigameTutorial,
  WorldMinigameTutorialModal,
} from "@/components/world/world-minigame-tutorial";
import { createFullCourtMatch, snapshotFullCourtFrame, stepFullCourtMatch } from "@/lib/world/basketball/fullcourt-sim";
import type { FullCourtFormat, FullCourtInput, FullCourtLiveFrame, FullCourtMatchResult } from "@/lib/world/basketball/fullcourt-types";
import {
  activateBasketballZone, createBasketballMatchState, releaseBasketballShot, selectBasketballStyle,
  snapshotBasketballDisplay, snapshotBasketballPose, startBasketballCharge, stepBasketballMatch,
  triggerBasketballCrossover, triggerBasketballPumpFake, type BasketballActionOutcome,
} from "@/lib/world/basketball/kuroko-engine";
import { KUROKO_STYLE_ORDER, KUROKO_STYLES } from "@/lib/world/basketball/kuroko-styles";
import type {
  BasketballCamView, BasketballHudDisplay, BasketballLivePose, BasketballMatchResult,
  BasketballMoveInput, BasketballShotLaunch, KurokoStyleId,
} from "@/lib/world/basketball/kuroko-types";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import { playBasketballSfx } from "@/lib/world/sfx-basketball";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import { cn } from "@/lib/utils";

const FC_FORMATS: readonly FullCourtFormat[] = ["1v1", "2v2", "3v3"];

export interface WorldBasketballHudProps {
  currentUserId: string;
  currentUserName: string;
  graphicsQuality?: WorldGraphicsQuality;
  sendWorldEvent: (topic: string, data: Record<string, unknown>) => void;
  subscribeWorldEvent: (topic: string, handler: (data: Record<string, unknown>) => void) => () => void;
  onPoseUpdate: (pose: BasketballLivePose) => void;
  onLaunchShot: (shot: BasketballShotLaunch) => void;
  onFullCourtFrame?: (frame: FullCourtLiveFrame | null) => void;
  onCallout: (text: string) => void;
  onComplete: (result: BasketballMatchResult) => void;
  onExit: () => void;
}

export function WorldBasketballHud({
  currentUserId, currentUserName, graphicsQuality = "balanced",
  sendWorldEvent, subscribeWorldEvent,
  onPoseUpdate, onLaunchShot, onFullCourtFrame, onCallout, onComplete, onExit,
}: WorldBasketballHudProps) {
  const uiFx = getWorldUiFxProfile(graphicsQuality);
  const tutorial = useMinigameTutorial("basketball-fullcourt");
  const { triggerIfFirstTime } = tutorial;
  const tutorialOpenRef = useRef(false);
  useEffect(() => { tutorialOpenRef.current = tutorial.tutorialOpen; }, [tutorial.tutorialOpen]);
  const [hudMode, setHudMode] = useState<"setup" | "fullcourt" | "online" | "kuroko">("setup");
  const [setupChoice, setSetupChoice] = useState<BasketballLaunchChoice>("fullcourt");
  const [format, setFormat] = useState<FullCourtFormat>("3v3");
  const [setupStyle, setSetupStyle] = useState<KurokoStyleId>("kuroko");

  const fcSimRef = useRef(createFullCourtMatch("3v3", "solo", currentUserId, currentUserName));
  const [fcFrame, setFcFrame] = useState<FullCourtLiveFrame>(() =>
    snapshotFullCourtFrame(createFullCourtMatch("3v3", "solo", currentUserId, currentUserName)),
  );
  const [fcResult, setFcResult] = useState<FullCourtMatchResult | null>(null);
  const fcKeysRef = useRef<Set<string>>(new Set());
  const fcStickRef = useRef({ mx: 0, mz: 0 });
  const fcBtnRef = useRef({ shoot: false, drive: false, pass: false, steal: false, block: false, sw: false });

  const kSimRef = useRef(createBasketballMatchState("kuroko"));
  const camViewRef = useRef<BasketballCamView>("broadcast");
  const kStickRef = useRef({ moveX: 0, moveZ: 0, sprint: false });
  const [kResult, setKResult] = useState<BasketballMatchResult | null>(null);
  const [kDisplay, setKDisplay] = useState<BasketballHudDisplay>(() => snapshotBasketballDisplay(createBasketballMatchState("kuroko")));

  const poseCbRef = useRef(onPoseUpdate);
  const shotCbRef = useRef(onLaunchShot);
  const fcFrameCbRef = useRef(onFullCourtFrame);
  const calloutCbRef = useRef(onCallout);
  const completeCbRef = useRef(onComplete);
  useEffect(() => {
    poseCbRef.current = onPoseUpdate; shotCbRef.current = onLaunchShot;
    fcFrameCbRef.current = onFullCourtFrame; calloutCbRef.current = onCallout; completeCbRef.current = onComplete;
  }, [onCallout, onComplete, onFullCourtFrame, onLaunchShot, onPoseUpdate]);

  useEffect(() => {
    if (hudMode === "kuroko") {
      fcFrameCbRef.current?.(null);
    } else if (hudMode === "setup") {
      // Frame the live 3D arena with idle players cleanly while player picks a mode
      const preview = createFullCourtMatch(format, "solo", currentUserId, currentUserName);
      preview.paused = true;
      fcFrameCbRef.current?.(snapshotFullCourtFrame(preview));
    }
  }, [hudMode, format, currentUserId, currentUserName]);
  useEffect(() => () => fcFrameCbRef.current?.(null), []);

  useEffect(() => {
    if (hudMode !== "setup") return;
    const onEsc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); onExit(); } };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [hudMode, onExit]);

  const resetFullCourt = useCallback((nextFmt: FullCourtFormat) => {
    setFormat(nextFmt);
    fcSimRef.current = createFullCourtMatch(nextFmt, "solo", currentUserId, currentUserName, undefined, Date.now() & 0xffffff);
    setFcResult(null);
    const snap = snapshotFullCourtFrame(fcSimRef.current);
    setFcFrame(snap); fcFrameCbRef.current?.(snap); playBasketballSfx("whistle");
  }, [currentUserId, currentUserName]);

  const handleLaunchFromSetup = useCallback(() => {
    if (setupChoice === "fullcourt") {
      resetFullCourt(format);
      setHudMode("fullcourt");
      triggerIfFirstTime("basketball-fullcourt");
    } else if (setupChoice === "online") {
      setHudMode("online");
      triggerIfFirstTime("basketball-fullcourt");
    } else {
      kSimRef.current = createBasketballMatchState(setupStyle, Date.now() & 0xffffff, camViewRef.current);
      setKResult(null);
      setKDisplay(snapshotBasketballDisplay(kSimRef.current));
      playBasketballSfx("whistle");
      setHudMode("kuroko");
      triggerIfFirstTime("basketball-kuroko");
    }
  }, [format, resetFullCourt, setupChoice, setupStyle, triggerIfFirstTime]);

  const togglePause = useCallback(() => {
    fcSimRef.current.paused = !fcSimRef.current.paused;
    setFcFrame(snapshotFullCourtFrame(fcSimRef.current));
  }, []);

  useEffect(() => {
    if (hudMode !== "fullcourt") return;
    function onDown(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); onExit(); return; }
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift", " "].includes(k)) {
        if (k === " " || k.startsWith("arrow")) e.preventDefault();
        fcKeysRef.current.add(k);
        if (k === " " && !e.repeat) fcBtnRef.current.block = true;
        if (k === "shift" && !e.repeat) fcBtnRef.current.steal = true;
      } else if (!e.repeat && k === "q") { e.preventDefault(); fcBtnRef.current.pass = true; fcBtnRef.current.sw = true; }
      else if (!e.repeat && k === "e") { e.preventDefault(); fcBtnRef.current.steal = true; fcBtnRef.current.drive = true; }
    }
    function onUp(e: KeyboardEvent) {
      const k = e.key.toLowerCase(); fcKeysRef.current.delete(k);
      if (k === "e") fcBtnRef.current.drive = false;
    }
    const clear = () => fcKeysRef.current.clear();
    window.addEventListener("keydown", onDown); window.addEventListener("keyup", onUp); window.addEventListener("blur", clear);
    return () => { window.removeEventListener("keydown", onDown); window.removeEventListener("keyup", onUp); window.removeEventListener("blur", clear); };
  }, [hudMode, onExit]);

  useEffect(() => {
    if (hudMode !== "fullcourt") return;
    let raf = 0; let lastMs = performance.now(); let uiAcc = 0; let lastCalloutSeq = 0;
    function tick(now: number) {
      const dt = Math.min(0.05, (now - lastMs) / 1000); lastMs = now;
      const k = fcKeysRef.current;
      let mx = fcStickRef.current.mx; let mz = fcStickRef.current.mz;
      if (k.has("a") || k.has("arrowleft")) mx -= 1; if (k.has("d") || k.has("arrowright")) mx += 1;
      if (k.has("w") || k.has("arrowup")) mz -= 1; if (k.has("s") || k.has("arrowdown")) mz += 1;
      const inp: FullCourtInput = {
        moveX: mx, moveZ: mz, drive: k.has("shift") || fcBtnRef.current.drive, shootHeld: k.has(" ") || fcBtnRef.current.shoot,
        passPressed: fcBtnRef.current.pass, stealPressed: fcBtnRef.current.steal, blockPressed: fcBtnRef.current.block, switchPressed: fcBtnRef.current.sw,
      };
      fcBtnRef.current.pass = false; fcBtnRef.current.steal = false; fcBtnRef.current.block = false; fcBtnRef.current.sw = false;
      const sim = fcSimRef.current;
      if (tutorialOpenRef.current) {
        fcFrameCbRef.current?.(snapshotFullCourtFrame(sim));
        raf = window.requestAnimationFrame(tick);
        return;
      }
      const outcome = stepFullCourtMatch(sim, dt, { [sim.controlledPlayerId]: inp });
      if (outcome.sfx) playBasketballSfx(outcome.sfx);
      if (sim.callout && sim.callout.seq !== lastCalloutSeq) { lastCalloutSeq = sim.callout.seq; calloutCbRef.current(sim.callout.text); }
      if (outcome.finished) setFcResult(outcome.finished);
      const snap = snapshotFullCourtFrame(sim);
      fcFrameCbRef.current?.(snap);
      uiAcc += dt;
      if (uiAcc >= 0.032) { uiAcc = 0; setFcFrame(snap); }
      raf = window.requestAnimationFrame(tick);
    }
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [hudMode]);

  const readKInput = useCallback((): BasketballMoveInput => {
    const k = fcKeysRef.current;
    let moveX = kStickRef.current.moveX; let moveZ = kStickRef.current.moveZ;
    if (k.has("a") || k.has("arrowleft")) moveX -= 1; if (k.has("d") || k.has("arrowright")) moveX += 1;
    if (k.has("w") || k.has("arrowup")) moveZ -= 1; if (k.has("s") || k.has("arrowdown")) moveZ += 1;
    return { moveX, moveZ, sprint: k.has("shift") || kStickRef.current.sprint, camView: camViewRef.current };
  }, []);

  const applyKOutcome = useCallback((o: BasketballActionOutcome) => {
    if (o.sfx) playBasketballSfx(o.sfx); if (o.shot) shotCbRef.current(o.shot);
    if (o.callout) calloutCbRef.current(o.callout);
    if (o.finished) { setKResult(o.finished); completeCbRef.current(o.finished); }
  }, []);

  const handleKStyle = useCallback((id: KurokoStyleId) => {
    selectBasketballStyle(kSimRef.current, id); setKDisplay(snapshotBasketballDisplay(kSimRef.current));
  }, []);

  useEffect(() => {
    if (hudMode !== "kuroko") return;
    function onDown(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); onExit(); return; }
      if (tutorialOpenRef.current || kSimRef.current.done) return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(k)) {
        if (k.startsWith("arrow")) e.preventDefault(); fcKeysRef.current.add(k); return;
      }
      if (e.key === " ") { e.preventDefault(); if (!e.repeat) { applyKOutcome(startBasketballCharge(kSimRef.current)); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); } return; }
      if (e.repeat) return;
      if (k === "q") applyKOutcome(triggerBasketballCrossover(kSimRef.current, readKInput()));
      else if (k === "e") applyKOutcome(triggerBasketballPumpFake(kSimRef.current));
      else if (k === "z") applyKOutcome(activateBasketballZone(kSimRef.current));
      else if (k === "c") { camViewRef.current = camViewRef.current === "broadcast" ? "2k" : "broadcast"; kSimRef.current.camView = camViewRef.current; }
      else if (k >= "1" && k <= "5") { const picked = KUROKO_STYLE_ORDER[Number(k) - 1]; if (picked) handleKStyle(picked); }
      setKDisplay(snapshotBasketballDisplay(kSimRef.current));
    }
    function onUp(e: KeyboardEvent) {
      fcKeysRef.current.delete(e.key.toLowerCase());
      if (e.key === " ") { e.preventDefault(); applyKOutcome(releaseBasketballShot(kSimRef.current)); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }
    }
    window.addEventListener("keydown", onDown); window.addEventListener("keyup", onUp);
    return () => { window.removeEventListener("keydown", onDown); window.removeEventListener("keyup", onUp); };
  }, [applyKOutcome, handleKStyle, hudMode, onExit, readKInput]);

  useEffect(() => {
    if (hudMode !== "kuroko") return;
    let raf = 0; let lastMs = performance.now(); let uiAcc = 0;
    function tick(now: number) {
      const dt = Math.min(0.05, (now - lastMs) / 1000); lastMs = now;
      if (!tutorialOpenRef.current) {
        applyKOutcome(stepBasketballMatch(kSimRef.current, dt, readKInput()));
      }
      poseCbRef.current(snapshotBasketballPose(kSimRef.current));
      uiAcc += dt; if (uiAcc >= 0.032) { uiAcc = 0; setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }
      raf = window.requestAnimationFrame(tick);
    }
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [applyKOutcome, hudMode, readKInput]);

  const tutorialModal = tutorial.tutorialId ? (
    <WorldMinigameTutorialModal
      tutorialId={tutorial.tutorialId}
      isFirstTime={tutorial.isFirstTimeAuto}
      uiFx={uiFx}
      onClose={tutorial.closeTutorial}
    />
  ) : null;

  if (hudMode === "setup") {
    return (
      <>
        <BasketballPreMatchSetup
          choice={setupChoice}
          format={format}
          kurokoStyle={setupStyle}
          uiFx={uiFx}
          onSelectChoice={setSetupChoice}
          onSelectFormat={setFormat}
          onSelectKurokoStyle={setSetupStyle}
          onOpenTutorial={() =>
            tutorial.openTutorial(setupChoice === "kuroko" ? "basketball-kuroko" : "basketball-fullcourt")
          }
          onStart={handleLaunchFromSetup}
          onExit={onExit}
        />
        {tutorialModal}
      </>
    );
  }

  if (hudMode === "online") {
    return (
      <>
        <WorldBasketballMultiplayer
          currentUserId={currentUserId} currentUserName={currentUserName}
          initialFormat={format} uiFx={uiFx}
          sendWorldEvent={sendWorldEvent} subscribeWorldEvent={subscribeWorldEvent}
          onLaunchShot={onLaunchShot} onFullCourtFrame={onFullCourtFrame}
          onCallout={onCallout} onExit={onExit} onOpenSetup={() => setHudMode("setup")}
          onOpenTutorial={() => tutorial.openTutorial("basketball-fullcourt")}
        />
        {tutorialModal}
      </>
    );
  }

  if (hudMode === "kuroko") {
    const spec = KUROKO_STYLES[kDisplay.styleId];
    return (
      <>
        <div className="pointer-events-none absolute top-2.5 left-[max(0.75rem,env(safe-area-inset-left))] z-40 [@media(max-height:520px)]:top-1.5">
          <button type="button" onClick={() => setHudMode("setup")}
            className={cn("pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#0A0F1C]/92 px-3 py-1 font-mono text-[10px] font-bold text-sky-300 hover:bg-[#131C30]", uiFx.cardShadows && "shadow-lg")}>
            <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
            Mode
          </button>
        </div>
        <BasketballScorebug
          display={kDisplay} uiFx={uiFx}
          onCycleStyle={() => handleKStyle(KUROKO_STYLE_ORDER[(KUROKO_STYLE_ORDER.indexOf(kSimRef.current.styleId) + 1) % KUROKO_STYLE_ORDER.length]!)}
          onToggleCam={() => { camViewRef.current = camViewRef.current === "broadcast" ? "2k" : "broadcast"; kSimRef.current.camView = camViewRef.current; setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }}
          onOpenTutorial={() => tutorial.openTutorial("basketball-kuroko")}
          onExit={onExit}
        />
        {!kResult ? <BasketballShotMeter display={kDisplay} accentHex={spec.accentHex} uiFx={uiFx} /> : null}
        {!kResult ? (
          <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-30 hidden items-end justify-between gap-3 [@media(hover:hover)_and_(pointer:fine)]:flex">
            <BasketballStyleDock display={kDisplay} accentHex={spec.accentHex} uiFx={uiFx} onSelectStyle={handleKStyle}
              onEnterZone={() => { applyKOutcome(activateBasketballZone(kSimRef.current)); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }} />
            <BasketballDesktopActionBar
              display={kDisplay} accentHex={spec.accentHex} uiFx={uiFx}
              onCrossoverOrSteal={() => { applyKOutcome(triggerBasketballCrossover(kSimRef.current, readKInput())); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }}
              onPumpFake={() => { applyKOutcome(triggerBasketballPumpFake(kSimRef.current)); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }}
              onPrimaryDown={() => { applyKOutcome(startBasketballCharge(kSimRef.current)); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }}
              onPrimaryUp={() => { applyKOutcome(releaseBasketballShot(kSimRef.current)); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }}
              onEnterZone={() => { applyKOutcome(activateBasketballZone(kSimRef.current)); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }}
            />
          </div>
        ) : null}
        {!kResult ? (
          <BasketballTouchControls
            display={kDisplay} accentHex={spec.accentHex} uiFx={uiFx}
            onStickChange={(dx, dz, sprint) => { kStickRef.current = { moveX: dx, moveZ: dz, sprint }; }}
            onCrossoverOrSteal={() => applyKOutcome(triggerBasketballCrossover(kSimRef.current, readKInput()))}
            onPumpFake={() => applyKOutcome(triggerBasketballPumpFake(kSimRef.current))}
            onPrimaryDown={() => applyKOutcome(startBasketballCharge(kSimRef.current))}
            onPrimaryUp={() => applyKOutcome(releaseBasketballShot(kSimRef.current))}
            onEnterZone={() => applyKOutcome(activateBasketballZone(kSimRef.current))}
          />
        ) : null}
        {kResult ? (
          <div className={cn("pointer-events-none absolute inset-0 z-40 flex items-center justify-center p-4", uiFx.scrimClass)}>
            <BasketballResultCard result={kResult} accentHex={spec.accentHex}
              onPlayAgain={() => { kSimRef.current = createBasketballMatchState(kSimRef.current.styleId, Date.now() & 0xffffff, camViewRef.current); setKResult(null); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }}
              onExit={onExit} />
          </div>
        ) : null}
        {tutorialModal}
      </>
    );
  }

  return (
    <>
      <div className="pointer-events-none absolute top-2.5 right-2.5 left-2.5 z-40 flex justify-center [@media(max-height:520px)]:top-1.5">
        <div className={cn("pointer-events-auto flex max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto rounded-lg border border-white/20 bg-[#0A0F1C]/95 px-2.5 py-1.5 text-white [scrollbar-width:none] [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1", uiFx.backdropBlur && "bg-gradient-to-b from-[#131B2E]/95 to-[#080C16]/95 backdrop-blur-md", uiFx.cardShadows && "shadow-2xl")}>
          <span className="hidden shrink-0 rounded bg-gradient-to-r from-red-600 to-amber-500 px-2 py-0.5 font-mono text-[10px] font-black italic sm:inline-flex">OJT HOOPS</span>
          <div className="flex items-center overflow-hidden rounded border border-white/15 font-mono text-xs font-black tabular-nums">
            <span className="bg-[#1D4ED8] px-2 py-0.5 text-white">BLU {fcFrame.blueScore}</span>
            <span className="bg-[#B91C1C] px-2 py-0.5 text-amber-100">RED {fcFrame.redScore}</span>
          </div>
          <span className="px-1 font-mono text-[11px] font-extrabold tabular-nums">Q{fcFrame.quarter} {formatCourtClock(fcFrame.clockSec)}</span>
          <span className="rounded bg-red-600 px-1.5 py-0.5 font-mono text-[11px] font-black tabular-nums">:{String(Math.ceil(fcFrame.shotClockSec)).padStart(2, "0")}</span>
          <div className="inline-flex items-center rounded bg-white/10 p-0.5">
            {FC_FORMATS.map((fmt) => (
              <button key={fmt} type="button" onClick={() => resetFullCourt(fmt)}
                className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase transition-colors ${format === fmt ? "bg-sky-500 text-white" : "text-white/65 hover:text-white"}`}>{fmt}</button>
            ))}
          </div>
          <button type="button" onClick={() => setHudMode("setup")}
            className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-white/85 hover:bg-sky-500/80 hover:text-white">
            <SlidersHorizontal className="h-3 w-3" aria-hidden="true" /> Mode
          </button>
          <MinigameTutorialButton compact onClick={() => tutorial.openTutorial("basketball-fullcourt")} />
          <button type="button" onClick={togglePause} aria-label={fcFrame.paused ? "Resume match" : "Pause match"}
            className="inline-flex h-6 w-6 items-center justify-center rounded bg-white/10 text-white/85 hover:bg-white/20">
            {fcFrame.paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          </button>
          <button type="button" onClick={onExit} aria-label="Leave basketball court"
            className="inline-flex h-6 w-6 items-center justify-center rounded text-white/70 hover:bg-white/15 hover:text-white">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {fcFrame.paused && !fcResult ? (
        <div className={cn("pointer-events-none absolute inset-0 z-30 flex items-center justify-center", uiFx.scrimClass)}>
          <div className={cn("pointer-events-auto flex items-center gap-3 rounded-xl border border-white/20 px-4 py-2.5 text-white", uiFx.panelSurfaceClass)}>
            <span className="font-mono text-xs font-black tracking-widest uppercase">PAUSED</span>
            <Button type="button" size="sm" onClick={togglePause} className="h-7 bg-sky-500 font-mono text-[11px] font-bold text-white hover:bg-sky-400">Resume</Button>
          </div>
        </div>
      ) : null}

      {!fcResult ? (
        <FullCourtControlsOverlay
          frame={fcFrame} uiFx={uiFx}
          onStickChange={(mx, mz) => { fcStickRef.current = { mx, mz }; }}
          onShootDown={() => { fcBtnRef.current.shoot = true; fcBtnRef.current.block = true; }}
          onShootUp={() => { fcBtnRef.current.shoot = false; }}
          onPassOrSwitch={() => { fcBtnRef.current.pass = true; fcBtnRef.current.sw = true; }}
          onDriveDown={() => { fcBtnRef.current.drive = true; fcBtnRef.current.steal = true; }}
          onDriveUp={() => { fcBtnRef.current.drive = false; }}
        />
      ) : (
        <div className={cn("pointer-events-none absolute inset-0 z-40 flex items-center justify-center p-4", uiFx.scrimClass)}>
          <div className={cn("pointer-events-auto w-full max-w-sm rounded-xl border border-white/20 p-4 text-white", uiFx.panelSurfaceClass)}>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-sm font-black uppercase">{fcResult.winner === "blue" ? "BLUE TEAM WINS!" : "RED TEAM WINS!"}</p>
                <p className="font-mono text-xs text-white/75 tabular-nums">Final {fcResult.blueScore} – {fcResult.redScore} · MVP {fcResult.mvpName} ({fcResult.mvpPoints} PTS)</p>
              </div>
              <Award className="h-6 w-6 text-amber-400" aria-hidden="true" />
            </div>
            <div className="mt-3 grid grid-cols-5 gap-1.5 font-mono text-[10px] tabular-nums">
              {[["PTS", fcResult.userPoints], ["AST", fcResult.userAssists], ["REB", fcResult.userRebounds], ["STL", fcResult.userSteals], ["BLK", fcResult.userBlocks]].map(([lbl, val]) => (
                <div key={String(lbl)} className="rounded bg-white/8 py-1.5 text-center">
                  <p className="text-[8.5px] text-white/60">{lbl}</p>
                  <p className="font-black text-white">{val}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <Button type="button" size="sm" onClick={() => resetFullCourt(format)} className="h-9 flex-1 gap-1.5 bg-sky-500 text-white hover:bg-sky-400">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Rematch
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setHudMode("setup")} className="h-9">Mode</Button>
              <Button type="button" size="sm" variant="outline" onClick={onExit} className="h-9">Leave</Button>
            </div>
          </div>
        </div>
      )}
      {tutorialModal}
    </>
  );
}
