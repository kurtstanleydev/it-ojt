"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BoxingActiveHud } from "@/components/world/world-boxing-controls";
import { BoxingPreMatchSetup } from "@/components/world/world-minigame-setup";
import { useMinigamePractice, WorldPracticeOverlays } from "@/components/world/world-minigame-tutorial";
import {
  createBoxingSim, joinBoxingSimRed, setBoxingSimGuard, setBoxingSimMoveDir, snapshotBoxingPose,
  startNextBoxingSimRound, stepBoxingClientVisuals, stepBoxingSim, triggerBoxingSimMove,
  type BoxingBotDifficulty, type BoxingLivePose, type BoxingSimCorner, type BoxingSimMove, type BoxingSimState,
} from "@/lib/world/games/boxing-sim";
import { shouldAdoptRemoteLobby, type ComparableLobbyMeta } from "@/lib/world/games/multiplayer-sync";
import { triggerWorldHaptic } from "@/lib/world/game-feel";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import { playGameWinFanfare, playGymCueSfx } from "@/lib/world/sfx";
import type { GymWorkoutLiveState, WorldAvatarStyle, WorldGraphicsQuality } from "@/lib/world/types";

const BOXING_TOPIC = "moby_boxing";

function toBoxingLobbyMeta(s: BoxingSimState): ComparableLobbyMeta {
  const humanCount = (s.blue.id && !s.blue.isBot ? 1 : 0) + (s.red.id && !s.red.isBot ? 1 : 0);
  return {
    matchId: s.matchId,
    hostId: s.hostId,
    status: s.status === "fighting" ? "playing" : s.status,
    seq: s.seq,
    humanCount,
  };
}

interface WorldBoxingHudProps {
  currentUserId: string;
  currentUserName: string;
  selfStyle?: WorldAvatarStyle;
  graphicsQuality?: WorldGraphicsQuality;
  sendWorldEvent: (topic: string, data: Record<string, unknown>) => void;
  subscribeWorldEvent: (topic: string, handler: (data: Record<string, unknown>) => void) => () => void;
  onPoseUpdate: (pose: GymWorkoutLiveState) => void;
  onBoxingPoseUpdate?: (pose: BoxingLivePose | null) => void;
  onComplete: (summary: string) => void;
  onExit: () => void;
}

export function WorldBoxingHud({
  currentUserId,
  currentUserName,
  selfStyle,
  graphicsQuality = "balanced",
  sendWorldEvent,
  subscribeWorldEvent,
  onPoseUpdate,
  onBoxingPoseUpdate,
  onComplete,
  onExit,
}: WorldBoxingHudProps) {
  const uiFx = getWorldUiFxProfile(graphicsQuality);
  const practice = useMinigamePractice("boxing");
  const { practiceRef, recordAction } = practice;
  const [inSetup, setInSetup] = useState(true);
  const [setupMode, setSetupMode] = useState<"bot" | "pvp">("bot");
  const [setupDiff, setSetupDiff] = useState<BoxingBotDifficulty>("pro");
  const [setupRounds, setSetupRounds] = useState<1 | 2>(2);
  const [pendingPvp, setPendingPvp] = useState<BoxingSimState | null>(null);
  const makeSim = useCallback(
    (mode: "bot" | "pvp", difficulty: BoxingBotDifficulty, roundsToWin: 1 | 2, practiceMode = false) =>
      createBoxingSim({
        hostId: currentUserId, hostName: currentUserName, mode, difficulty, roundsToWin, practiceMode,
        hostSkinHex: selfStyle?.skinColor, hostHairHex: selfStyle?.hairColor,
      }),
    [currentUserId, currentUserName, selfStyle?.hairColor, selfStyle?.skinColor],
  );

  const [snap, setSnap] = useState<BoxingSimState>(() => makeSim("bot", "pro", 2));
  const simRef = useRef<BoxingSimState>(snap);
  const inSetupRef = useRef(inSetup);
  const [flashBadge, setFlashBadge] = useState<string | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const lastImpactSeqRef = useRef(0);
  const lastCalloutSeqRef = useRef(snap.calloutSeq);
  const reportedRef = useRef<string | null>(null);
  const heldKeysRef = useRef({ left: false, right: false });

  const sendJoinPacket = useCallback(
    (matchId: string) =>
      sendWorldEvent(BOXING_TOPIC, {
        kind: "join", matchId, userId: currentUserId, name: currentUserName,
        skinHex: selfStyle?.skinColor, hairHex: selfStyle?.hairColor,
      }),
    [currentUserId, currentUserName, selfStyle?.hairColor, selfStyle?.skinColor, sendWorldEvent],
  );

  useEffect(() => {
    inSetupRef.current = inSetup;
  }, [inSetup]);

  const syncHudNow = useCallback(() => setSnap(simRef.current), []);

  const showFlash = useCallback((text: string) => {
    setFlashBadge(text);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setFlashBadge(null);
      flashTimerRef.current = null;
    }, 950);
  }, []);

  const broadcastState = useCallback(
    (s: BoxingSimState) => {
      if (s.mode === "pvp") sendWorldEvent(BOXING_TOPIC, { kind: "state", state: s });
    },
    [sendWorldEvent],
  );

  useEffect(() => {
    sendWorldEvent(BOXING_TOPIC, { kind: "request_sync" });
    return subscribeWorldEvent(BOXING_TOPIC, (data) => {
      const cur = simRef.current;
      const msgMatchId = typeof data.matchId === "string" ? data.matchId : null;
      if (data.kind === "state" && data.state && typeof data.state === "object") {
        const inc = data.state as BoxingSimState;
        if (inc.mode !== "pvp") return;
        if (inSetupRef.current) {
          if (inc.status === "lobby" && inc.hostId !== currentUserId) setPendingPvp(inc);
          else setPendingPvp((p) => (p?.matchId === inc.matchId ? null : p));
          return;
        }
        if (cur.mode !== "pvp") return;
        if (cur.matchId === inc.matchId) {
          if (cur.hostId === currentUserId || inc.seq < cur.seq) return;
          simRef.current = inc;
          syncHudNow();
          return;
        }
        if (!shouldAdoptRemoteLobby(toBoxingLobbyMeta(cur), toBoxingLobbyMeta(inc))) return;
        simRef.current = inc;
        syncHudNow();
        if (inc.status === "lobby" && inc.hostId !== currentUserId && !inc.red.id) sendJoinPacket(inc.matchId);
      } else if (data.kind === "request_sync" && !inSetupRef.current && cur.mode === "pvp" && cur.hostId === currentUserId) {
        sendWorldEvent(BOXING_TOPIC, { kind: "state", state: cur });
      } else if (data.kind === "leave") {
        if (inSetupRef.current) {
          if (msgMatchId) setPendingPvp((p) => (p?.matchId === msgMatchId ? null : p));
          return;
        }
        if (cur.mode !== "pvp" || (msgMatchId && msgMatchId !== cur.matchId)) return;
        const leftId = typeof data.userId === "string" ? data.userId : "";
        if (leftId === cur.hostId || leftId === cur.red.id) {
          const fresh = makeSim("pvp", cur.difficulty, cur.roundsToWin);
          fresh.callout = "OPPONENT LEFT · OPEN RING";
          simRef.current = fresh;
          syncHudNow();
          showFlash("OPPONENT LEFT");
        }
      } else if (msgMatchId && msgMatchId !== cur.matchId) {
        return;
      } else if (data.kind === "join" && !inSetupRef.current && cur.mode === "pvp" && cur.hostId === currentUserId) {
        const next = joinBoxingSimRed(
          cur,
          String(data.userId ?? ""),
          String(data.name ?? "Fighter"),
          typeof data.skinHex === "string" ? data.skinHex : undefined,
          typeof data.hairHex === "string" ? data.hairHex : undefined,
        );
        if (next !== cur) {
          simRef.current = next;
          broadcastState(next);
          playGymCueSfx("perfect");
          syncHudNow();
        }
      } else if (data.kind === "move" && !inSetupRef.current && cur.mode === "pvp" && cur.hostId === currentUserId) {
        const corner: BoxingSimCorner = data.corner === "red" ? "red" : "blue";
        const senderId = typeof data.userId === "string" ? data.userId : "";
        if (senderId && cur[corner].id && cur[corner].id !== senderId) return;
        const move = data.move as BoxingSimMove;
        const next = move === "block" ? setBoxingSimGuard(cur, corner, data.guardActive !== false) : triggerBoxingSimMove(cur, corner, move);
        if (next !== cur) { simRef.current = next; broadcastState(next); syncHudNow(); }
      } else if (data.kind === "moveDir" && !inSetupRef.current && cur.mode === "pvp" && cur.hostId === currentUserId) {
        const corner: BoxingSimCorner = data.corner === "red" ? "red" : "blue";
        const senderId = typeof data.userId === "string" ? data.userId : "";
        if (senderId && cur[corner].id && cur[corner].id !== senderId) return;
        simRef.current = setBoxingSimMoveDir(cur, corner, data.dir === -1 ? -1 : data.dir === 1 ? 1 : 0);
      } else if (data.kind === "next_round" && !inSetupRef.current && cur.mode === "pvp" && cur.hostId === currentUserId) {
        if (cur.status === "round_over" || cur.status === "match_over") {
          const next = startNextBoxingSimRound(cur);
          simRef.current = next;
          broadcastState(next);
          playGymCueSfx("perfect");
          syncHudNow();
        }
      }
    });
  }, [broadcastState, currentUserId, makeSim, sendJoinPacket, sendWorldEvent, showFlash, subscribeWorldEvent, syncHudNow]);

  const applyMoveDir = useCallback(
    (dir: -1 | 0 | 1) => {
      const cur = simRef.current;
      const corner: BoxingSimCorner | null =
        cur.blue.id === currentUserId ? "blue" : cur.red.id === currentUserId ? "red" : null;
      if (!corner) return;
      if (dir !== 0) recordAction("move");
      simRef.current = setBoxingSimMoveDir(cur, corner, dir);
      if (cur.mode === "pvp" && cur.hostId !== currentUserId) {
        sendWorldEvent(BOXING_TOPIC, { kind: "moveDir", matchId: cur.matchId, userId: currentUserId, corner, dir });
      }
      setSnap(simRef.current);
    },
    [currentUserId, recordAction, sendWorldEvent],
  );

  const performMove = useCallback(
    (move: BoxingSimMove, guardActive = true) => {
      const cur = simRef.current;
      if (cur.status !== "fighting") return;
      const corner: BoxingSimCorner | null =
        cur.blue.id === currentUserId ? "blue" : cur.red.id === currentUserId ? "red" : null;
      if (!corner) return;
      const mine = corner === "blue" ? cur.blue : cur.red;
      const resolved: BoxingSimMove = move === "special" && mine.special < 100 ? "hook" : move;
      if (resolved === "dodge") playGymCueSfx("step");
      if (resolved === "jab" || resolved === "cross" || resolved === "hook") recordAction("punch");
      else if (resolved === "dodge" || (resolved === "block" && guardActive)) recordAction("defend");
      else if (resolved === "special") recordAction("special");

      if (cur.mode === "pvp" && cur.hostId !== currentUserId) {
        const predicted =
          resolved === "block"
            ? setBoxingSimGuard(cur, corner, guardActive)
            : triggerBoxingSimMove(cur, corner, resolved);
        if (predicted !== cur) {
          simRef.current = { ...predicted, seq: cur.seq };
          syncHudNow();
        }
        sendWorldEvent(BOXING_TOPIC, { kind: "move", matchId: cur.matchId, userId: currentUserId, corner, move: resolved, guardActive });
        return;
      }
      const next =
        resolved === "block"
          ? setBoxingSimGuard(cur, corner, guardActive)
          : triggerBoxingSimMove(cur, corner, resolved);
      if (next !== cur) {
        simRef.current = next;
        broadcastState(next);
        syncHudNow();
      }
    },
    [broadcastState, currentUserId, recordAction, sendWorldEvent, syncHudNow],
  );

  useEffect(() => {
    let rafId = 0;
    let lastMs = performance.now();
    let hudAcc = 0;
    let netAcc = 0;
    onBoxingPoseUpdate?.(snapshotBoxingPose(simRef.current, true));

    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      const prev = simRef.current;
      if (inSetupRef.current) {
        onBoxingPoseUpdate?.(snapshotBoxingPose(prev, true));
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const isHostOrBot = prev.mode === "bot" || prev.hostId === currentUserId;
      const next = isHostOrBot ? stepBoxingSim(prev, dt) : stepBoxingClientVisuals(prev, dt);
      const pState = practiceRef.current;
      if (pState && next.mode === "bot") {
        next.roundTimeLeftSec = 99;
        next.blue.hp = Math.max(next.blue.hp, 65);
        next.red.hp = Math.max(next.red.hp, 55);
        if (!pState.allDone && pState.stepIndex === 3) next.blue.special = 100;
      }
      simRef.current = next;
      onBoxingPoseUpdate?.(snapshotBoxingPose(next, true));

      if (next.impactSeq !== lastImpactSeqRef.current) {
        lastImpactSeqRef.current = next.impactSeq;
        triggerWorldHaptic(
          next.impactKind === "ko" ? "ko" : next.impactKind === "special" || next.impactKind === "counter" ? "heavy" : next.impactKind === "block" ? "tap" : "hit",
        );
        playGymCueSfx(
          next.impactKind === "ko"
            ? "fanfare"
            : next.impactKind === "special" || next.impactKind === "counter"
              ? "perfect"
              : next.impactKind === "block"
                ? "good"
                : "punch",
        );
        onPoseUpdate({
          kind: "boxing-bag",
          phase: next.impactKind === "special" ? 1 : 0.72,
          intensity: next.impactKind === "block" ? 0.35 : 0.9,
          side: next.blue.phase === "strike" ? -1 : 1,
          impactSeq: next.impactSeq,
          trackProgress: 0,
        });
      }
      if (next.calloutSeq !== lastCalloutSeqRef.current) {
        lastCalloutSeqRef.current = next.calloutSeq;
        if (/COUNTER|GUARD BREAK|SUPER|KO|KNOCKOUT/.test(next.callout)) showFlash(next.callout);
      }
      if (next.status !== "match_over" && reportedRef.current !== null) reportedRef.current = null;
      if (next.status === "match_over" && reportedRef.current !== `${next.matchId}-${next.round}`) {
        reportedRef.current = `${next.matchId}-${next.round}`;
        const winName = next.winnerCorner === "blue" ? next.blue.name : next.red.name;
        const userCorner: BoxingSimCorner | null = next.blue.id === currentUserId ? "blue" : next.red.id === currentUserId ? "red" : null;
        if (userCorner && next.winnerCorner === userCorner) {
          playGameWinFanfare("boxing");
          onComplete(`won a Moby Gym Boxing bout (${winName} ${next.blue.roundsWon}-${next.red.roundsWon})`);
        }
      }

      const activeBout = next.status === "fighting";
      hudAcc += dt;
      netAcc += dt;
      if (next.mode === "pvp" && isHostOrBot && ((activeBout && netAcc >= 0.08) || next.status !== prev.status)) {
        netAcc = 0;
        sendWorldEvent(BOXING_TOPIC, { kind: "state", state: next });
      }
      if ((activeBout && hudAcc >= 0.06) || next.status !== prev.status || next.seq !== prev.seq) {
        hudAcc = 0;
        syncHudNow();
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      const cur = simRef.current;
      if (!inSetupRef.current && cur.mode === "pvp" && (cur.blue.id === currentUserId || cur.red.id === currentUserId)) {
        sendWorldEvent(BOXING_TOPIC, { kind: "leave", matchId: cur.matchId, userId: currentUserId });
      }
      onBoxingPoseUpdate?.(null);
    };
  }, [currentUserId, onBoxingPoseUpdate, onComplete, onPoseUpdate, practiceRef, sendWorldEvent, showFlash, syncHudNow]);

  useEffect(() => {
    const syncDir = () =>
      applyMoveDir(
        heldKeysRef.current.left && !heldKeysRef.current.right
          ? -1
          : heldKeysRef.current.right && !heldKeysRef.current.left
            ? 1
            : 0,
      );
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onExit(); return; }
      if (inSetupRef.current || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "a" || e.key === "ArrowLeft") { e.preventDefault(); if (!heldKeysRef.current.left) { heldKeysRef.current.left = true; syncDir(); } return; }
      if (k === "d" || e.key === "ArrowRight") { e.preventDefault(); if (!heldKeysRef.current.right) { heldKeysRef.current.right = true; syncDir(); } return; }
      if (e.repeat) return;
      const moveMap: Record<string, BoxingSimMove> = { j: "jab", "1": "jab", k: "cross", "2": "cross", l: "hook", "3": "hook", " ": "special", w: "dodge", arrowup: "dodge" };
      const mapped = moveMap[k];
      if (mapped) { e.preventDefault(); performMove(mapped); }
      else if (k === "s" || e.key === "ArrowDown") { e.preventDefault(); performMove("block", true); }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "a" || e.key === "ArrowLeft") { heldKeysRef.current.left = false; syncDir(); }
      else if (k === "d" || e.key === "ArrowRight") { heldKeysRef.current.right = false; syncDir(); }
      else if (k === "s" || e.key === "ArrowDown") performMove("block", false);
    };
    const onBlur = () => { heldKeysRef.current.left = false; heldKeysRef.current.right = false; applyMoveDir(0); performMove("block", false); };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => { window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); window.removeEventListener("blur", onBlur); };
  }, [applyMoveDir, onExit, performMove]);

  function startLivePractice() {
    simRef.current = makeSim("bot", "sparring", 1, true);
    inSetupRef.current = false; setPendingPvp(null); setInSetup(false);
    practice.startPractice("boxing"); playGymCueSfx("perfect"); syncHudNow();
  }

  function handleFinishPractice(showNext: boolean) { practice.finishPractice(showNext); handleStartFromSetup(true); }

  function handleStartFromSetup(skipAutoPractice = false) {
    const startAsPractice = !skipAutoPractice && setupMode === "bot" && practice.triggerIfFirstTime("boxing");
    const fresh = makeSim(setupMode, startAsPractice ? "sparring" : setupDiff, setupRounds, startAsPractice);
    simRef.current = fresh; inSetupRef.current = false;
    setPendingPvp(null); setInSetup(false); playGymCueSfx("perfect"); syncHudNow();
    if (setupMode === "pvp") {
      sendWorldEvent(BOXING_TOPIC, { kind: "request_sync" });
      sendWorldEvent(BOXING_TOPIC, { kind: "state", state: fresh });
    }
  }

  function handleJoinPendingPvp() {
    if (!pendingPvp) return;
    simRef.current = pendingPvp; inSetupRef.current = false;
    setSetupMode("pvp"); setPendingPvp(null); setInSetup(false);
    syncHudNow(); sendJoinPacket(pendingPvp.matchId);
  }

  function handleOpenSetup() {
    const cur = simRef.current;
    if (!inSetup && cur.mode === "pvp") {
      sendWorldEvent(BOXING_TOPIC, { kind: "leave", matchId: cur.matchId, userId: currentUserId });
    }
    setInSetup(true);
    setSetupMode(snap.mode);
    setSetupDiff(snap.difficulty);
    setSetupRounds(snap.roundsToWin);
  }

  function switchMode(nextMode: "bot" | "pvp") {
    const cur = simRef.current;
    if (cur.mode === "pvp" && nextMode === "bot") {
      sendWorldEvent(BOXING_TOPIC, { kind: "leave", matchId: cur.matchId, userId: currentUserId });
    }
    const fresh = makeSim(nextMode, setupDiff, setupRounds);
    simRef.current = fresh;
    syncHudNow();
    if (nextMode === "pvp") {
      sendWorldEvent(BOXING_TOPIC, { kind: "request_sync" });
      sendWorldEvent(BOXING_TOPIC, { kind: "state", state: fresh });
    }
  }

  function handleJoinRed() {
    if (snap.mode !== "pvp" || snap.status !== "lobby" || snap.hostId === currentUserId) return;
    sendJoinPacket(snap.matchId);
  }

  function handleNextRound() {
    const cur = simRef.current;
    if (cur.mode === "pvp" && cur.hostId !== currentUserId) {
      sendWorldEvent(BOXING_TOPIC, { kind: "next_round", matchId: cur.matchId });
      return;
    }
    const next = startNextBoxingSimRound(cur);
    simRef.current = next;
    broadcastState(next);
    playGymCueSfx("perfect");
    syncHudNow();
  }

  const myCorner: BoxingSimCorner | null =
    snap.blue.id === currentUserId ? "blue" : snap.red.id === currentUserId ? "red" : null;

  const practiceOverlays = (
    <WorldPracticeOverlays
      practice={practice.practice}
      controlsModalId={practice.controlsModalId}
      uiFx={uiFx}
      onFinish={handleFinishPractice}
      onReplay={practice.replayPractice}
      onOpenControls={practice.openControlsSheet}
      onCloseControls={practice.closeControlsSheet}
    />
  );

  if (inSetup) {
    return (
      <>
        <BoxingPreMatchSetup
          mode={setupMode} difficulty={setupDiff} roundsToWin={setupRounds}
          pendingPvpHost={pendingPvp ? pendingPvp.blue.name : null} uiFx={uiFx}
          onSelectMode={setSetupMode} onSelectDifficulty={setSetupDiff} onSelectRounds={setSetupRounds}
          onJoinPendingPvp={handleJoinPendingPvp} onOpenTutorial={startLivePractice}
          onStart={() => handleStartFromSetup()} onExit={onExit}
        />
        {practiceOverlays}
      </>
    );
  }

  return (
    <>
      <BoxingActiveHud
        snap={snap} myCorner={myCorner} isHost={snap.hostId === currentUserId}
        flashBadge={flashBadge} uiFx={uiFx}
        onApplyMoveDir={applyMoveDir} onPerformMove={performMove} onJoinRed={handleJoinRed}
        onSparBot={() => switchMode("bot")} onNextRound={handleNextRound}
        onOpenSetup={() => { practice.finishPractice(false); handleOpenSetup(); }}
        onOpenTutorial={snap.mode === "pvp" ? () => practice.openControlsSheet("boxing") : startLivePractice}
        onExit={onExit}
      />
      {practiceOverlays}
    </>
  );
}
