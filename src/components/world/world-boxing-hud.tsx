"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BoxingActiveHud } from "@/components/world/world-boxing-controls";
import { BoxingPreMatchSetup } from "@/components/world/world-minigame-setup";
import { useMinigameTutorial, WorldMinigameTutorialModal } from "@/components/world/world-minigame-tutorial";
import {
  createBoxingSim, joinBoxingSimRed, setBoxingSimGuard, setBoxingSimMoveDir, snapshotBoxingPose,
  startNextBoxingSimRound, stepBoxingClientVisuals, stepBoxingSim, triggerBoxingSimMove,
  type BoxingBotDifficulty, type BoxingLivePose, type BoxingSimCorner, type BoxingSimMove, type BoxingSimState,
} from "@/lib/world/games/boxing-sim";
import { shouldAdoptRemoteLobby, type ComparableLobbyMeta } from "@/lib/world/games/multiplayer-sync";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import { playGymCueSfx } from "@/lib/world/sfx";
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
  const tutorial = useMinigameTutorial("boxing");
  const tutorialOpenRef = useRef(false);
  const [inSetup, setInSetup] = useState(true);
  const [setupMode, setSetupMode] = useState<"bot" | "pvp">("bot");
  const [setupDiff, setSetupDiff] = useState<BoxingBotDifficulty>("pro");
  const [setupRounds, setSetupRounds] = useState<1 | 2>(2);
  const [pendingPvp, setPendingPvp] = useState<BoxingSimState | null>(null);
  const [snap, setSnap] = useState<BoxingSimState>(() =>
    createBoxingSim({
      hostId: currentUserId,
      hostName: currentUserName,
      mode: "bot",
      hostSkinHex: selfStyle?.skinColor,
      hostHairHex: selfStyle?.hairColor,
    }),
  );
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
    tutorialOpenRef.current = tutorial.tutorialOpen;
  }, [inSetup, tutorial.tutorialOpen]);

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
          const fresh = createBoxingSim({
            hostId: currentUserId,
            hostName: currentUserName,
            mode: "pvp",
            difficulty: cur.difficulty,
            roundsToWin: cur.roundsToWin,
            hostSkinHex: selfStyle?.skinColor,
            hostHairHex: selfStyle?.hairColor,
          });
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
        const move = data.move as BoxingSimMove;
        const next =
          move === "block"
            ? setBoxingSimGuard(cur, corner, data.guardActive !== false)
            : triggerBoxingSimMove(cur, corner, move);
        if (next !== cur) {
          simRef.current = next;
          broadcastState(next);
          syncHudNow();
        }
      } else if (data.kind === "moveDir" && !inSetupRef.current && cur.mode === "pvp" && cur.hostId === currentUserId) {
        const corner: BoxingSimCorner = data.corner === "red" ? "red" : "blue";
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
  }, [broadcastState, currentUserId, currentUserName, selfStyle?.hairColor, selfStyle?.skinColor, sendJoinPacket, sendWorldEvent, showFlash, subscribeWorldEvent, syncHudNow]);

  const applyMoveDir = useCallback(
    (dir: -1 | 0 | 1) => {
      const cur = simRef.current;
      const corner: BoxingSimCorner | null =
        cur.blue.id === currentUserId ? "blue" : cur.red.id === currentUserId ? "red" : null;
      if (!corner) return;
      simRef.current = setBoxingSimMoveDir(cur, corner, dir);
      if (cur.mode === "pvp" && cur.hostId !== currentUserId) {
        sendWorldEvent(BOXING_TOPIC, { kind: "moveDir", matchId: cur.matchId, corner, dir });
      }
      setSnap(simRef.current);
    },
    [currentUserId, sendWorldEvent],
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

      if (cur.mode === "pvp" && cur.hostId !== currentUserId) {
        const predicted =
          resolved === "block"
            ? setBoxingSimGuard(cur, corner, guardActive)
            : triggerBoxingSimMove(cur, corner, resolved);
        if (predicted !== cur) {
          simRef.current = { ...predicted, seq: cur.seq };
          syncHudNow();
        }
        sendWorldEvent(BOXING_TOPIC, { kind: "move", matchId: cur.matchId, corner, move: resolved, guardActive });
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
    [broadcastState, currentUserId, sendWorldEvent, syncHudNow],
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
      if (inSetupRef.current || (tutorialOpenRef.current && prev.mode === "bot")) {
        onBoxingPoseUpdate?.(snapshotBoxingPose(prev, true));
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const isHostOrBot = prev.mode === "bot" || prev.hostId === currentUserId;
      const next = isHostOrBot ? stepBoxingSim(prev, dt) : stepBoxingClientVisuals(prev, dt);
      simRef.current = next;
      onBoxingPoseUpdate?.(snapshotBoxingPose(next, true));

      if (next.impactSeq !== lastImpactSeqRef.current) {
        lastImpactSeqRef.current = next.impactSeq;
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
      if (next.status === "match_over" && reportedRef.current !== `${next.matchId}-${next.round}`) {
        reportedRef.current = `${next.matchId}-${next.round}`;
        const winName = next.winnerCorner === "blue" ? next.blue.name : next.red.name;
        onComplete(`won a Moby Gym Boxing bout (${winName} ${next.blue.roundsWon}-${next.red.roundsWon})`);
      }

      hudAcc += dt;
      netAcc += dt;
      if (next.mode === "pvp" && isHostOrBot && (netAcc >= 0.08 || next.status !== prev.status)) {
        netAcc = 0;
        sendWorldEvent(BOXING_TOPIC, { kind: "state", state: next });
      }
      if (hudAcc >= 0.06 || next.status !== prev.status || next.seq !== prev.seq) {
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
  }, [currentUserId, onBoxingPoseUpdate, onComplete, onPoseUpdate, sendWorldEvent, showFlash, syncHudNow]);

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
      if (inSetupRef.current || tutorialOpenRef.current) return;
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
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => { window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); };
  }, [applyMoveDir, onExit, performMove]);

  function handleStartFromSetup() {
    const fresh = createBoxingSim({
      hostId: currentUserId,
      hostName: currentUserName,
      mode: setupMode,
      difficulty: setupDiff,
      roundsToWin: setupRounds,
      hostSkinHex: selfStyle?.skinColor,
      hostHairHex: selfStyle?.hairColor,
    });
    simRef.current = fresh;
    setPendingPvp(null);
    setInSetup(false);
    tutorial.triggerIfFirstTime("boxing");
    playGymCueSfx("perfect");
    syncHudNow();
    if (setupMode === "pvp") {
      sendWorldEvent(BOXING_TOPIC, { kind: "request_sync" });
      sendWorldEvent(BOXING_TOPIC, { kind: "state", state: fresh });
    }
  }

  function handleJoinPendingPvp() {
    if (!pendingPvp) return;
    simRef.current = pendingPvp;
    setSetupMode("pvp");
    setPendingPvp(null);
    setInSetup(false);
    syncHudNow();
    sendJoinPacket(pendingPvp.matchId);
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
    const fresh = createBoxingSim({
      hostId: currentUserId,
      hostName: currentUserName,
      mode: nextMode,
      difficulty: setupDiff,
      roundsToWin: setupRounds,
      hostSkinHex: selfStyle?.skinColor,
      hostHairHex: selfStyle?.hairColor,
    });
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

  const tutorialModal = tutorial.tutorialId ? (
    <WorldMinigameTutorialModal tutorialId={tutorial.tutorialId} isFirstTime={tutorial.isFirstTimeAuto} uiFx={uiFx} onClose={tutorial.closeTutorial} />
  ) : null;

  if (inSetup) {
    return (
      <>
        <BoxingPreMatchSetup
          mode={setupMode} difficulty={setupDiff} roundsToWin={setupRounds}
          pendingPvpHost={pendingPvp ? pendingPvp.blue.name : null} uiFx={uiFx}
          onSelectMode={setSetupMode} onSelectDifficulty={setSetupDiff} onSelectRounds={setSetupRounds}
          onJoinPendingPvp={handleJoinPendingPvp} onOpenTutorial={() => tutorial.openTutorial("boxing")}
          onStart={handleStartFromSetup} onExit={onExit}
        />
        {tutorialModal}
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
        onOpenSetup={handleOpenSetup} onOpenTutorial={() => tutorial.openTutorial("boxing")} onExit={onExit}
      />
      {tutorialModal}
    </>
  );
}
