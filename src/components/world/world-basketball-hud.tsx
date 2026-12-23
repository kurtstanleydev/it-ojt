"use client";

import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FullCourtControlsOverlay, FullCourtScorebug } from "@/components/world/world-basketball-fullcourt-hud";
import { WorldBasketballMultiplayer } from "@/components/world/world-basketball-multiplayer";
import { BasketballDesktopActionBar, BasketballScorebug } from "@/components/world/world-basketball-scorebug";
import { BasketballResultCard, BasketballShotMeter, BasketballStyleDock, BasketballTouchControls } from "@/components/world/world-basketball-style-bar";
import { MinigameMatchMenu } from "@/components/world/world-minigame-pause";
import { BasketballPreMatchSetup, type BasketballLaunchChoice } from "@/components/world/world-minigame-setup";
import { useMinigamePractice, WorldPracticeOverlays } from "@/components/world/world-minigame-tutorial";
import { BasketballWinHero } from "@/components/world/world-win-celebration";
import { createFullCourtMatch, snapshotFullCourtFrame, stepFullCourtMatch } from "@/lib/world/basketball/fullcourt-sim";
import type { FullCourtFormat, FullCourtInput, FullCourtLiveFrame, FullCourtMatchResult, FullCourtPosition } from "@/lib/world/basketball/fullcourt-types";
import {
  activateBasketballZone, createBasketballMatchState, releaseBasketballShot, selectBasketballStyle, setBasketballMeterOff,
  snapshotBasketballDisplay, snapshotBasketballPose, startBasketballCharge, stepBasketballMatch,
  triggerBasketballCrossover, triggerBasketballPumpFake, type BasketballActionOutcome,
} from "@/lib/world/basketball/kuroko-engine";
import { KUROKO_STYLE_ORDER, KUROKO_STYLES } from "@/lib/world/basketball/kuroko-styles";
import type {
  BasketballCamView, BasketballHudDisplay, BasketballLivePose, BasketballMatchResult,
  BasketballMoveInput, BasketballShotLaunch, KurokoStyleId,
} from "@/lib/world/basketball/kuroko-types";
import { triggerWorldHaptic } from "@/lib/world/game-feel";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import { playGameWinFanfare } from "@/lib/world/sfx";
import { playBasketballSfx } from "@/lib/world/sfx-basketball";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import { cn } from "@/lib/utils";

const FC_FORMAT_OPTIONS = [{ id: "1v1" as const, label: "1v1" }, { id: "2v2" as const, label: "2v2" }, { id: "3v3" as const, label: "3v3" }, { id: "5v5" as const, label: "5v5" }];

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
  const practice = useMinigamePractice("basketball-fullcourt");
  const { triggerIfFirstTime, recordAction } = practice;
  const practiceMoveAccRef = useRef(0);
  const [hudMode, setHudMode] = useState<"setup" | "fullcourt" | "online" | "kuroko">("setup");
  const [setupChoice, setSetupChoice] = useState<BasketballLaunchChoice>("fullcourt");
  const [format, setFormat] = useState<FullCourtFormat>("5v5");
  const [playerRole, setPlayerRole] = useState<FullCourtPosition>("PG");
  const [setupStyle, setSetupStyle] = useState<KurokoStyleId>("kuroko");
  const [setupCam, setSetupCam] = useState<BasketballCamView>("2k");
  const [setupMeterOff, setSetupMeterOff] = useState(false);

  const [initFc] = useState(() => createFullCourtMatch("5v5", "solo", currentUserId, currentUserName));
  const fcSimRef = useRef(initFc);
  const [fcFrame, setFcFrame] = useState<FullCourtLiveFrame>(() => snapshotFullCourtFrame(initFc));
  const [fcResult, setFcResult] = useState<FullCourtMatchResult | null>(null);
  const fcKeysRef = useRef<Set<string>>(new Set());
  const fcStickRef = useRef({ mx: 0, mz: 0 });
  const fcBtnRef = useRef({ shoot: false, drive: false, pass: false, steal: false, block: false, sw: false, skill: false, fake: false, screen: false, iconSlot: null as number | null });

  const [initK] = useState(() => createBasketballMatchState("kuroko"));
  const kSimRef = useRef(initK);
  const camViewRef = useRef<BasketballCamView>("2k");
  const meterOffRef = useRef(false);
  const kStickRef = useRef({ moveX: 0, moveZ: 0, sprint: false });
  const [kResult, setKResult] = useState<BasketballMatchResult | null>(null);
  const [kMenuOpen, setKMenuOpen] = useState(false);
  const [kDisplay, setKDisplay] = useState<BasketballHudDisplay>(() => snapshotBasketballDisplay(initK));

  const poseCbRef = useRef(onPoseUpdate);
  const shotCbRef = useRef(onLaunchShot);
  const fcFrameCbRef = useRef(onFullCourtFrame);
  const calloutCbRef = useRef(onCallout);
  const completeCbRef = useRef(onComplete);
  const practiceIdRef = useRef<string | null>(null);
  useEffect(() => {
    poseCbRef.current = onPoseUpdate; shotCbRef.current = onLaunchShot;
    fcFrameCbRef.current = onFullCourtFrame; calloutCbRef.current = onCallout;
    completeCbRef.current = onComplete; practiceIdRef.current = practice.practice?.id ?? null;
  }, [onCallout, onComplete, onFullCourtFrame, onLaunchShot, onPoseUpdate, practice.practice]);

  useEffect(() => {
    if (hudMode === "kuroko") { fcFrameCbRef.current?.(null); return; }
    if (hudMode !== "setup") return;
    const preview = createFullCourtMatch(format, "solo", currentUserId, currentUserName);
    preview.paused = true; fcFrameCbRef.current?.(snapshotFullCourtFrame(preview));
  }, [hudMode, format, currentUserId, currentUserName]);
  useEffect(() => () => fcFrameCbRef.current?.(null), []);
  useEffect(() => {
    if (hudMode !== "setup") return;
    const onEsc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); onExit(); } };
    window.addEventListener("keydown", onEsc); return () => window.removeEventListener("keydown", onEsc);
  }, [hudMode, onExit]);

  const resetFullCourt = useCallback((nextFmt: FullCourtFormat) => {
    setFormat(nextFmt);
    fcSimRef.current = createFullCourtMatch(nextFmt, "solo", currentUserId, currentUserName, undefined, Date.now() & 0xffffff, playerRole);
    fcSimRef.current.camView = camViewRef.current; fcSimRef.current.meterOff = meterOffRef.current;
    setFcResult(null); const snap = snapshotFullCourtFrame(fcSimRef.current);
    setFcFrame(snap); fcFrameCbRef.current?.(snap); playBasketballSfx("whistle");
  }, [currentUserId, currentUserName, playerRole]);

  const resetKuroko = useCallback((styleId: KurokoStyleId) => {
    kSimRef.current = createBasketballMatchState(styleId, Date.now() & 0xffffff, camViewRef.current);
    setBasketballMeterOff(kSimRef.current, meterOffRef.current);
    setKResult(null); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); playBasketballSfx("whistle");
  }, []);

  const handleStartPractice = useCallback((target: "fullcourt" | "kuroko") => {
    practiceMoveAccRef.current = 0;
    if (target === "kuroko") {
      resetKuroko(hudMode === "kuroko" ? kSimRef.current.styleId : setupStyle);
      setHudMode("kuroko");
      practice.startPractice("basketball-kuroko");
    } else {
      resetFullCourt(format);
      setHudMode("fullcourt");
      practice.startPractice("basketball-fullcourt");
    }
  }, [format, hudMode, practice, resetFullCourt, resetKuroko, setupStyle]);

  const handleFinishPractice = useCallback((showNext: boolean) => {
    const activeId = practice.practiceRef.current?.id;
    practice.finishPractice(showNext);
    if (activeId === "basketball-kuroko") resetKuroko(kSimRef.current.styleId);
    else if (activeId === "basketball-fullcourt") resetFullCourt(format);
  }, [format, practice, resetFullCourt, resetKuroko]);

  const handleLaunchFromSetup = useCallback(() => {
    practiceMoveAccRef.current = 0;
    if (setupChoice === "fullcourt") { resetFullCourt(format); setHudMode("fullcourt"); triggerIfFirstTime("basketball-fullcourt"); }
    else if (setupChoice === "online") setHudMode("online");
    else { resetKuroko(setupStyle); setHudMode("kuroko"); triggerIfFirstTime("basketball-kuroko"); }
  }, [format, resetFullCourt, resetKuroko, setupChoice, setupStyle, triggerIfFirstTime]);

  const togglePause = useCallback(() => {
    fcSimRef.current.paused = !fcSimRef.current.paused;
    setFcFrame(snapshotFullCourtFrame(fcSimRef.current));
  }, []);

  useEffect(() => {
    if (hudMode !== "fullcourt") return;
    function onDown(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); onExit(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift", " "].includes(k)) {
        if (k === " " || k.startsWith("arrow")) e.preventDefault();
        fcKeysRef.current.add(k);
        if (k === " " && !e.repeat) fcBtnRef.current.block = true;
      } else if (!e.repeat && k === "q") { e.preventDefault(); fcBtnRef.current.pass = true; fcBtnRef.current.sw = true; }
      else if (!e.repeat && k === "e") { e.preventDefault(); fcBtnRef.current.skill = true; fcBtnRef.current.steal = true; }
      else if (!e.repeat && k === "f") { e.preventDefault(); fcBtnRef.current.fake = true; }
      else if (!e.repeat && k === "r") { e.preventDefault(); fcBtnRef.current.screen = true; }
      else if (!e.repeat && k >= "1" && k <= "4") { e.preventDefault(); fcBtnRef.current.iconSlot = Number(k); }
      else if (!e.repeat && k === "m") { e.preventDefault(); meterOffRef.current = !meterOffRef.current; setSetupMeterOff(meterOffRef.current); fcSimRef.current.meterOff = meterOffRef.current; }
      else if (!e.repeat && k === "c") { e.preventDefault(); camViewRef.current = camViewRef.current === "broadcast" ? "2k" : "broadcast"; setSetupCam(camViewRef.current); fcSimRef.current.camView = camViewRef.current; }
    }
    function onUp(e: KeyboardEvent) {
      fcKeysRef.current.delete(e.key.toLowerCase());
    }
    const clear = () => { fcKeysRef.current.clear(); fcBtnRef.current.shoot = false; fcBtnRef.current.drive = false; };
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
        passPressed: fcBtnRef.current.pass, stealPressed: fcBtnRef.current.steal, blockPressed: fcBtnRef.current.block,
        switchPressed: fcBtnRef.current.sw, skillPressed: fcBtnRef.current.skill, pumpFakePressed: fcBtnRef.current.fake,
        callScreenPressed: fcBtnRef.current.screen, iconPassSlot: fcBtnRef.current.iconSlot,
        meterOff: meterOffRef.current, camView: camViewRef.current,
      };
      fcBtnRef.current.pass = false; fcBtnRef.current.steal = false; fcBtnRef.current.block = false;
      fcBtnRef.current.sw = false; fcBtnRef.current.skill = false; fcBtnRef.current.fake = false; fcBtnRef.current.screen = false; fcBtnRef.current.iconSlot = null;
      const sim = fcSimRef.current;
      const pState = practice.practiceRef.current;
      const practicingFc = pState?.id === "basketball-fullcourt";
      sim.practiceMode = practicingFc;
      if (practicingFc) {
        sim.clockSec = Math.max(sim.clockSec, 60);
        sim.shotClockSec = 24;
        sim.redScore = 0;
        if (Math.hypot(mx, mz) > 0.25) {
          practiceMoveAccRef.current += dt;
          if (practiceMoveAccRef.current >= 0.45) recordAction("move");
        }
        if (inp.drive) recordAction("drive");
        if (inp.passPressed) recordAction("pass");
      }
      const prevBallKind = sim.ball.kind;
      const outcome = stepFullCourtMatch(sim, dt, { [sim.controlledPlayerId]: inp });
      if (practicingFc && sim.ball.kind === "shot" && prevBallKind !== "shot") recordAction("shoot");
      if (outcome.sfx) { playBasketballSfx(outcome.sfx); if (outcome.sfx === "dunk" || outcome.sfx === "swish" || outcome.sfx === "block") triggerWorldHaptic(outcome.sfx === "dunk" ? "dunk" : outcome.sfx === "swish" ? "swish" : "hit"); }
      if (sim.callout && sim.callout.seq !== lastCalloutSeq) { lastCalloutSeq = sim.callout.seq; calloutCbRef.current(sim.callout.text); }
      if (outcome.finished && !practicingFc) {
        setFcResult(outcome.finished);
        if (outcome.finished.winner === "blue") playGameWinFanfare("basketball");
        const finalSnap = snapshotFullCourtFrame(sim);
        fcFrameCbRef.current?.(finalSnap);
        setFcFrame(finalSnap);
      } else if (!sim.finished) {
        const snap = snapshotFullCourtFrame(sim);
        fcFrameCbRef.current?.(snap);
        uiAcc += dt;
        if (uiAcc >= 0.032) { uiAcc = 0; setFcFrame(snap); }
      }
      raf = window.requestAnimationFrame(tick);
    }
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [hudMode, practice.practiceRef, recordAction]);

  const readKInput = useCallback((): BasketballMoveInput => {
    const k = fcKeysRef.current;
    let moveX = kStickRef.current.moveX; let moveZ = kStickRef.current.moveZ;
    if (k.has("a") || k.has("arrowleft")) moveX -= 1; if (k.has("d") || k.has("arrowright")) moveX += 1;
    if (k.has("w") || k.has("arrowup")) moveZ -= 1; if (k.has("s") || k.has("arrowdown")) moveZ += 1;
    return { moveX, moveZ, sprint: k.has("shift") || kStickRef.current.sprint, camView: camViewRef.current };
  }, []);

  const applyKOutcome = useCallback((o: BasketballActionOutcome) => {
    if (o.sfx) { playBasketballSfx(o.sfx); if (o.sfx === "dunk" || o.sfx === "swish" || o.sfx === "ankle-break" || o.sfx === "block") triggerWorldHaptic(o.sfx === "dunk" ? "dunk" : o.sfx === "swish" ? "swish" : "heavy"); }
    if (o.shot) shotCbRef.current(o.shot);
    if (o.callout) calloutCbRef.current(o.callout);
    if (o.finished && practiceIdRef.current !== "basketball-kuroko") {
      setKResult(o.finished);
      if (o.finished.winner === "player") playGameWinFanfare("basketball");
      completeCbRef.current(o.finished);
    }
  }, []);

  const handleKStyle = useCallback((id: KurokoStyleId) => {
    selectBasketballStyle(kSimRef.current, id); setKDisplay(snapshotBasketballDisplay(kSimRef.current));
  }, []);

  useEffect(() => {
    if (hudMode !== "kuroko") return;
    function onDown(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); onExit(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey || kSimRef.current.done) return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(k)) {
        if (k.startsWith("arrow")) e.preventDefault(); fcKeysRef.current.add(k); return;
      }
      if (e.key === " ") { e.preventDefault(); if (!e.repeat) { applyKOutcome(startBasketballCharge(kSimRef.current)); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); } return; }
      if (e.repeat) return;
      if (k === "q") { recordAction("skill"); applyKOutcome(triggerBasketballCrossover(kSimRef.current, readKInput())); }
      else if (k === "e") { recordAction("skill"); applyKOutcome(triggerBasketballPumpFake(kSimRef.current)); }
      else if (k === "z") { recordAction("zone"); applyKOutcome(activateBasketballZone(kSimRef.current)); }
      else if (k === "c") { camViewRef.current = camViewRef.current === "broadcast" ? "2k" : "broadcast"; kSimRef.current.camView = camViewRef.current; }
      else if (k === "m") { meterOffRef.current = !meterOffRef.current; setBasketballMeterOff(kSimRef.current, meterOffRef.current); }
      else if (k >= "1" && k <= "5") { const picked = KUROKO_STYLE_ORDER[Number(k) - 1]; if (picked) handleKStyle(picked); }
      setKDisplay(snapshotBasketballDisplay(kSimRef.current));
    }
    function onUp(e: KeyboardEvent) {
      fcKeysRef.current.delete(e.key.toLowerCase());
      if (e.key === " ") { e.preventDefault(); recordAction("shoot"); applyKOutcome(releaseBasketballShot(kSimRef.current)); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }
    }
    const clearK = () => { fcKeysRef.current.clear(); kStickRef.current = { moveX: 0, moveZ: 0, sprint: false }; };
    window.addEventListener("keydown", onDown); window.addEventListener("keyup", onUp); window.addEventListener("blur", clearK);
    return () => { window.removeEventListener("keydown", onDown); window.removeEventListener("keyup", onUp); window.removeEventListener("blur", clearK); };
  }, [applyKOutcome, handleKStyle, hudMode, onExit, readKInput, recordAction]);

  useEffect(() => {
    if (hudMode !== "kuroko") return;
    let raf = 0; let lastMs = performance.now(); let uiAcc = 0;
    function tick(now: number) {
      const dt = Math.min(0.05, (now - lastMs) / 1000); lastMs = now;
      const inp = readKInput();
      const sim = kSimRef.current;
      const pState = practice.practiceRef.current;
      const practicingK = pState?.id === "basketball-kuroko";
      sim.practiceMode = practicingK;
      if (practicingK) {
        sim.possession = "player"; sim.mustClearArc = false; sim.shotClock = 14; sim.botScore = 0; sim.done = false;
        if (!pState.allDone && pState.stepIndex === 3) sim.zoneGauge = 100;
        if (Math.hypot(inp.moveX, inp.moveZ) > 0.25) {
          practiceMoveAccRef.current += dt;
          if (practiceMoveAccRef.current >= 0.45) recordAction("move");
        }
      }
      if (!sim.done) {
        applyKOutcome(stepBasketballMatch(sim, dt, inp));
        poseCbRef.current(snapshotBasketballPose(sim));
        uiAcc += dt; if (uiAcc >= 0.032 || sim.done) { uiAcc = 0; setKDisplay(snapshotBasketballDisplay(sim)); }
      }
      raf = window.requestAnimationFrame(tick);
    }
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [applyKOutcome, hudMode, practice.practiceRef, readKInput, recordAction]);

  const practiceOverlays = (
    <WorldPracticeOverlays
      practice={practice.practice} controlsModalId={practice.controlsModalId} uiFx={uiFx}
      onFinish={handleFinishPractice} onReplay={practice.replayPractice}
      onOpenControls={practice.openControlsSheet} onCloseControls={practice.closeControlsSheet}
      onStartPracticeFromControls={hudMode === "online" ? () => { practice.closeControlsSheet(); handleStartPractice("fullcourt"); } : undefined}
    />
  );

  if (hudMode === "setup") {
    return (
      <>
        <BasketballPreMatchSetup
          choice={setupChoice} format={format} kurokoStyle={setupStyle} playerRole={playerRole} camView={setupCam} meterOff={setupMeterOff} uiFx={uiFx}
          onSelectChoice={setSetupChoice} onSelectFormat={setFormat} onSelectKurokoStyle={setSetupStyle} onSelectRole={setPlayerRole}
          onSelectCamView={(next) => { camViewRef.current = next; setSetupCam(next); }}
          onToggleMeterOff={() => { meterOffRef.current = !meterOffRef.current; setSetupMeterOff(meterOffRef.current); }}
          onOpenTutorial={() => handleStartPractice(setupChoice === "kuroko" ? "kuroko" : "fullcourt")}
          onStart={handleLaunchFromSetup} onExit={onExit}
        />
        {practiceOverlays}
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
          onOpenTutorial={() => practice.openControlsSheet("basketball-fullcourt")}
        />
        {practiceOverlays}
      </>
    );
  }

  if (hudMode === "kuroko") {
    const spec = KUROKO_STYLES[kDisplay.styleId];
    return (
      <>
        <BasketballScorebug
          display={kDisplay} uiFx={uiFx}
          onCycleStyle={() => handleKStyle(KUROKO_STYLE_ORDER[(KUROKO_STYLE_ORDER.indexOf(kSimRef.current.styleId) + 1) % KUROKO_STYLE_ORDER.length]!)}
          onToggleCam={() => { camViewRef.current = camViewRef.current === "broadcast" ? "2k" : "broadcast"; kSimRef.current.camView = camViewRef.current; setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }}
          onToggleMeter={() => { meterOffRef.current = !meterOffRef.current; setBasketballMeterOff(kSimRef.current, meterOffRef.current); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }}
          onOpenMenu={() => setKMenuOpen(true)}
          onExit={onExit}
        />
        {kMenuOpen && !kResult ? (
          <MinigameMatchMenu
            title="KUROKO 1V1"
            subtitle={spec.title}
            theme="basketball"
            uiFx={uiFx}
            onResume={() => setKMenuOpen(false)}
            onChangeMode={() => { practice.finishPractice(false); setHudMode("setup"); }}
            onOpenTutorial={() => handleStartPractice("kuroko")}
            onExit={onExit}
            exitLabel="Leave Court"
          />
        ) : null}
        {!kResult ? <BasketballShotMeter display={kDisplay} accentHex={spec.accentHex} uiFx={uiFx} /> : null}
        {!kResult ? (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-30 hidden items-end justify-between gap-4 [@media(hover:hover)_and_(pointer:fine)]:flex">
            <BasketballStyleDock display={kDisplay} accentHex={spec.accentHex} uiFx={uiFx} onSelectStyle={handleKStyle}
              onEnterZone={() => { recordAction("zone"); applyKOutcome(activateBasketballZone(kSimRef.current)); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }} />
            <BasketballDesktopActionBar
              display={kDisplay} accentHex={spec.accentHex} uiFx={uiFx}
              onCrossoverOrSteal={() => { recordAction("skill"); applyKOutcome(triggerBasketballCrossover(kSimRef.current, readKInput())); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }}
              onPumpFake={() => { recordAction("skill"); applyKOutcome(triggerBasketballPumpFake(kSimRef.current)); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }}
              onPrimaryDown={() => { applyKOutcome(startBasketballCharge(kSimRef.current)); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }}
              onPrimaryUp={() => { recordAction("shoot"); applyKOutcome(releaseBasketballShot(kSimRef.current)); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }}
              onEnterZone={() => { recordAction("zone"); applyKOutcome(activateBasketballZone(kSimRef.current)); setKDisplay(snapshotBasketballDisplay(kSimRef.current)); }}
            />
          </div>
        ) : null}
        {!kResult ? (
          <BasketballTouchControls
            display={kDisplay} accentHex={spec.accentHex} uiFx={uiFx}
            onStickChange={(dx, dz, sprint) => { kStickRef.current = { moveX: dx, moveZ: dz, sprint }; }}
            onCrossoverOrSteal={() => { recordAction("skill"); applyKOutcome(triggerBasketballCrossover(kSimRef.current, readKInput())); }}
            onPumpFake={() => { recordAction("skill"); applyKOutcome(triggerBasketballPumpFake(kSimRef.current)); }}
            onPrimaryDown={() => applyKOutcome(startBasketballCharge(kSimRef.current))}
            onPrimaryUp={() => { recordAction("shoot"); applyKOutcome(releaseBasketballShot(kSimRef.current)); }}
            onEnterZone={() => { recordAction("zone"); applyKOutcome(activateBasketballZone(kSimRef.current)); }}
          />
        ) : null}
        {kResult ? (
          <div className={cn("pointer-events-none absolute inset-0 z-40 flex items-center justify-center p-4", uiFx.scrimClass)}>
            <BasketballResultCard result={kResult} accentHex={spec.accentHex} uiFx={uiFx}
              onPlayAgain={() => resetKuroko(kSimRef.current.styleId)}
              onExit={onExit} />
          </div>
        ) : null}
        {practiceOverlays}
      </>
    );
  }

  return (
    <>
      <FullCourtScorebug
        frame={fcFrame}
        uiFx={uiFx}
        mode="solo"
        onToggleCam={() => { camViewRef.current = camViewRef.current === "broadcast" ? "2k" : "broadcast"; fcSimRef.current.camView = camViewRef.current; setFcFrame(snapshotFullCourtFrame(fcSimRef.current)); }}
        onToggleMeter={() => { meterOffRef.current = !meterOffRef.current; fcSimRef.current.meterOff = meterOffRef.current; setFcFrame(snapshotFullCourtFrame(fcSimRef.current)); }}
        onOpenMenu={togglePause}
        onExit={onExit}
      />

      {fcFrame.paused && !fcResult ? (
        <MinigameMatchMenu
          title="PAUSED" theme="basketball" subtitle={`Full-Court · ${format.toUpperCase()}`} uiFx={uiFx}
          formats={FC_FORMAT_OPTIONS} activeFormat={format} onSelectFormat={resetFullCourt}
          onResume={togglePause} onChangeMode={() => { practice.finishPractice(false); setHudMode("setup"); }}
          onOpenTutorial={() => handleStartPractice("fullcourt")} onExit={onExit} exitLabel="Leave Court"
        />
      ) : null}

      {!fcResult ? (
        <FullCourtControlsOverlay
          frame={fcFrame} uiFx={uiFx}
          onStickChange={(mx, mz) => { fcStickRef.current = { mx, mz }; }}
          onShootDown={() => { fcBtnRef.current.shoot = true; fcBtnRef.current.block = true; }}
          onShootUp={() => { fcBtnRef.current.shoot = false; }}
          onPassOrSwitch={() => { fcBtnRef.current.pass = true; fcBtnRef.current.sw = true; }}
          onDriveDown={() => { fcBtnRef.current.drive = true; }}
          onDriveUp={() => { fcBtnRef.current.drive = false; }}
          onSkillMove={() => { fcBtnRef.current.skill = true; fcBtnRef.current.steal = true; }}
          onPumpFake={() => { fcBtnRef.current.fake = true; }}
          onCallScreen={() => { fcBtnRef.current.screen = true; }}
        />
      ) : (
        <div className={cn("pointer-events-none absolute inset-0 z-40 flex items-center justify-center p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4", uiFx.scrimClass)}>
          <div className={cn("pointer-events-auto max-h-[92dvh] w-full max-w-sm overflow-y-auto overscroll-contain rounded-xl border border-white/20 p-4 text-white [@media(max-height:520px)]:p-3", uiFx.panelSurfaceClass)}>
            <BasketballWinHero
              title={fcResult.winner === "blue" ? "COURT CHAMPIONS!" : "RED TEAM WINS"}
              subtitle={`Final ${fcResult.blueScore} – ${fcResult.redScore} · MVP ${fcResult.mvpName} (${fcResult.mvpPoints} PTS)`}
              accentHex={fcResult.winner === "blue" ? "#38BDF8" : "#EF4444"}
              isUserWin={fcResult.winner === "blue"}
              uiFx={uiFx}
            />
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
      {practiceOverlays}
    </>
  );
}
