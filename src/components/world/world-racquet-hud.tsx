"use client";

import { Camera, Flame, Menu, RotateCcw, Sparkles, Wind, X, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { MinigameMatchMenu } from "@/components/world/world-minigame-pause";
import { WorldRacquetSetup } from "@/components/world/world-racquet-setup";
import { triggerWorldHaptic } from "@/lib/world/game-feel";
import { createMatchId, shouldAdoptRemoteLobby } from "@/lib/world/games/multiplayer-sync";
import {
  applyRacquetNetSnapshot, createRacquetMatch, exportRacquetNetSnapshot, snapshotRacquetFrame,
  stepRacquetMatch, triggerRacquetAwaken, triggerRacquetDash, triggerRacquetShot, triggerRacquetSpirit,
  type BadmintonSpiritId, type RacquetCameraMode, type RacquetDifficulty, type RacquetInput, type RacquetLiveFrame,
  type RacquetMatchMode, type RacquetMatchState, type RacquetNetSnapshot, type RacquetShotKind, type RacquetSport,
} from "@/lib/world/games/racquet-sim";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import { playGameWinFanfare } from "@/lib/world/sfx";
import { playRacquetSfx } from "@/lib/world/sfx-racquet";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import { cn } from "@/lib/utils";

const TOPIC = "ojt_racquet";
const CAM_MODES: readonly RacquetCameraMode[] = ["dynamic", "broadcast", "court-low"];
const CAM_LABELS: Record<RacquetCameraMode, string> = {
  dynamic: "Action Cam",
  broadcast: "Broadcast Cam",
  "court-low": "Close Cam",
};
const GLAM_SERVE = ["Serve na, mare!", "Ready na, sis! Serve!"];
const GLAM_DINK = ["Slayyy slice dink!", "Soft touch, bestie!"];
const GLAM_WIN = ["Out 'yan, sis!", "Winner energy, mare!", "Slayyy point, bestie!"];

export interface WorldRacquetHudProps {
  sport: RacquetSport;
  currentUserId: string;
  currentUserName: string;
  isMaleAvatar?: boolean;
  graphicsQuality?: WorldGraphicsQuality;
  sendWorldEvent: (topic: string, data: Record<string, unknown>) => void;
  subscribeWorldEvent: (topic: string, handler: (data: Record<string, unknown>) => void) => () => void;
  onFrameUpdate?: (frame: RacquetLiveFrame | null) => void;
  onComplete?: (summary: string) => void;
  onExit: () => void;
}

interface PendingLobby { matchId: string; hostId: string; hostName: string; net: RacquetNetSnapshot; }

export function WorldRacquetHud({
  sport, currentUserId, currentUserName, isMaleAvatar = false, graphicsQuality = "balanced",
  sendWorldEvent, subscribeWorldEvent, onFrameUpdate, onComplete, onExit,
}: WorldRacquetHudProps) {
  const uiFx = getWorldUiFxProfile(graphicsQuality);
  const [inSetup, setInSetup] = useState(true);
  const [setupMode, setSetupMode] = useState<RacquetMatchMode>("bot");
  const [setupDiff, setSetupDiff] = useState<RacquetDifficulty>("casual");
  const [setupSpirit, setSetupSpirit] = useState<BadmintonSpiritId>("curve");
  const [activeMode, setActiveMode] = useState<RacquetMatchMode>("bot");
  const [oppLabel, setOppLabel] = useState("BOT");
  const [menuOpen, setMenuOpen] = useState(false);
  const [cameraMode, setCameraMode] = useState<RacquetCameraMode>("dynamic");
  const [pendingPvp, setPendingPvp] = useState<PendingLobby | null>(null);
  const [flashText, setFlashText] = useState<string | null>(null);
  const [padKnob, setPadKnob] = useState({ x: 0, z: 0 });
  const [hud, setHud] = useState<RacquetLiveFrame>(() => snapshotRacquetFrame(createRacquetMatch(sport, "bot", "casual", "curve")));

  const simRef = useRef<RacquetMatchState>(createRacquetMatch(sport, "bot", "casual", "curve"));
  const scratchRef = useRef<RacquetLiveFrame | null>(null);
  const matchIdRef = useRef(createMatchId(sport));
  const hostIdRef = useRef(currentUserId);
  const inSetupRef = useRef(true);
  const menuOpenRef = useRef(false);
  const cameraModeRef = useRef<RacquetCameraMode>("dynamic");
  const lastCueRef = useRef(0);
  const reportedRef = useRef<string | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const chargeStartRef = useRef<number | null>(null);
  const inputRef = useRef<RacquetInput>({ moveX: 0, moveZ: 0 });
  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const padRef = useRef<HTMLDivElement | null>(null);
  const padPtrRef = useRef<number | null>(null);
  const padVecRef = useRef({ x: 0, z: 0 });

  const isBadminton = sport === "badminton";
  const title = isBadminton ? "Badminton" : "Pickleball";

  const setPaused = useCallback((open: boolean) => { menuOpenRef.current = open; setMenuOpen(open); }, []);
  const showFlash = useCallback((msg: string) => {
    if (!msg) return;
    setFlashText(msg);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => { setFlashText(null); flashTimerRef.current = null; }, 1100);
  }, []);

  const getPerspective = useCallback(
    () => (simRef.current.mode === "pvp" && hostIdRef.current !== currentUserId ? "opponent" : "player"),
    [currentUserId],
  );
  const syncHud = useCallback(
    () => setHud(snapshotRacquetFrame(simRef.current, undefined, getPerspective(), cameraModeRef.current)),
    [getPerspective],
  );
  const cycleCamera = useCallback(() => {
    const next = CAM_MODES[(CAM_MODES.indexOf(cameraModeRef.current) + 1) % CAM_MODES.length]!;
    cameraModeRef.current = next;
    setCameraMode(next);
    showFlash(CAM_LABELS[next]);
  }, [showFlash]);
  const syncMove = useCallback(() => {
    const k = keysRef.current;
    const kx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    const kz = (k.down ? 1 : 0) - (k.up ? 1 : 0);
    inputRef.current.moveX = kx !== 0 ? kx : padVecRef.current.x;
    inputRef.current.moveZ = kz !== 0 ? kz : padVecRef.current.z;
  }, []);

  const fireShot = useCallback((kind: RacquetShotKind, charge = 0) => {
    const sim = simRef.current;
    if (inSetupRef.current || menuOpenRef.current || sim.status !== "playing") return;
    if (sim.mode === "pvp" && hostIdRef.current !== currentUserId) {
      sendWorldEvent(TOPIC, {
        kind: "input", sport, matchId: matchIdRef.current, userId: currentUserId,
        moveX: -inputRef.current.moveX, moveZ: -inputRef.current.moveZ, shot: kind, charge,
      });
      return;
    }
    triggerRacquetShot(sim, kind, performance.now(), "player", charge);
  }, [currentUserId, sendWorldEvent, sport]);

  const fireDash = useCallback(() => {
    const sim = simRef.current;
    if (inSetupRef.current || menuOpenRef.current || sim.status !== "playing") return;
    if (sim.mode === "pvp" && hostIdRef.current !== currentUserId) return;
    triggerRacquetDash(sim, inputRef.current.moveX, inputRef.current.moveZ, "player");
  }, [currentUserId]);

  const fireSpirit = useCallback(() => {
    const sim = simRef.current;
    if (!isBadminton || inSetupRef.current || menuOpenRef.current || sim.status !== "playing") return;
    if (sim.mode === "pvp" && hostIdRef.current !== currentUserId) return;
    triggerRacquetSpirit(sim);
  }, [currentUserId, isBadminton]);

  const fireAwaken = useCallback(() => {
    const sim = simRef.current;
    if (!isBadminton || inSetupRef.current || menuOpenRef.current || sim.status !== "playing") return;
    if (sim.mode === "pvp" && hostIdRef.current !== currentUserId) return;
    triggerRacquetAwaken(sim);
  }, [currentUserId, isBadminton]);

  useEffect(() => {
    sendWorldEvent(TOPIC, { kind: "request_sync", sport });
    return subscribeWorldEvent(TOPIC, (d) => {
      if (d.sport !== sport) return;
      const cur = simRef.current;
      const mid = typeof d.matchId === "string" ? d.matchId : "";
      if (d.kind === "state" && d.net && typeof d.net === "object") {
        const net = d.net as RacquetNetSnapshot;
        const hId = typeof d.hostId === "string" ? d.hostId : "";
        const hName = typeof d.hostName === "string" ? d.hostName : "Teammate";
        if (inSetupRef.current) {
          setPendingPvp(net.status === "lobby" && hId !== currentUserId ? { matchId: mid, hostId: hId, hostName: hName, net } : (p) => (p?.matchId === mid ? null : p));
          return;
        }
        if (cur.mode !== "pvp") return;
        if (mid === matchIdRef.current) {
          if (hostIdRef.current === currentUserId || net.seq < cur.seq) return;
          applyRacquetNetSnapshot(cur, net); syncHud(); return;
        }
        const adopt = shouldAdoptRemoteLobby(
          { matchId: matchIdRef.current, hostId: hostIdRef.current, status: cur.status, seq: cur.seq, humanCount: cur.status === "lobby" ? 1 : 2 },
          { matchId: mid, hostId: hId, status: net.status, seq: net.seq, humanCount: net.status === "lobby" ? 1 : 2 },
        );
        if (adopt) {
          matchIdRef.current = mid; hostIdRef.current = hId; setOppLabel(hName);
          applyRacquetNetSnapshot(cur, net); syncHud();
          if (net.status === "lobby" && hId !== currentUserId) {
            sendWorldEvent(TOPIC, { kind: "join", sport, matchId: mid, userId: currentUserId, name: currentUserName });
          }
        }
      } else if (d.kind === "request_sync" && !inSetupRef.current && cur.mode === "pvp" && hostIdRef.current === currentUserId) {
        sendWorldEvent(TOPIC, { kind: "state", sport, matchId: matchIdRef.current, hostId: currentUserId, hostName: currentUserName, net: exportRacquetNetSnapshot(cur) });
      } else if (d.kind === "join" && !inSetupRef.current && cur.mode === "pvp" && hostIdRef.current === currentUserId && mid === matchIdRef.current && cur.status === "lobby") {
        const jName = typeof d.name === "string" ? d.name : "Teammate";
        setOppLabel(jName); cur.status = "playing"; cur.callout = `${jName} joined! Tap to serve`; cur.seq += 1;
        playRacquetSfx(sport, "perfect");
        sendWorldEvent(TOPIC, { kind: "state", sport, matchId: matchIdRef.current, hostId: currentUserId, hostName: currentUserName, net: exportRacquetNetSnapshot(cur) });
        syncHud();
      } else if (d.kind === "input" && !inSetupRef.current && cur.mode === "pvp" && hostIdRef.current === currentUserId && mid === matchIdRef.current) {
        cur.oppMoveX = typeof d.moveX === "number" ? d.moveX : 0;
        cur.oppMoveZ = typeof d.moveZ === "number" ? d.moveZ : 0;
        const ch = typeof d.charge === "number" ? d.charge : 0;
        if (typeof d.shot === "string") triggerRacquetShot(cur, d.shot as RacquetShotKind, performance.now(), "opponent", ch);
      } else if (d.kind === "leave" && mid === matchIdRef.current && !inSetupRef.current && cur.mode === "pvp") {
        cur.status = "lobby"; cur.callout = "Opponent left · waiting..."; showFlash("Opponent left"); syncHud();
      }
    });
  }, [currentUserId, currentUserName, sendWorldEvent, showFlash, sport, subscribeWorldEvent, syncHud]);

  useEffect(() => {
    let rafId = 0, lastMs = performance.now(), hudAcc = 0, netAcc = 0;
    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      const sim = simRef.current;
      if (!inSetupRef.current) {
        const isHost = sim.mode !== "pvp" || hostIdRef.current === currentUserId;
        const persp = isHost ? "player" : "opponent";
        inputRef.current.charging =
          chargeStartRef.current !== null && sim.phase === "rally"
            ? Math.min(1, (nowMs - chargeStartRef.current) / 420)
            : 0;
        if (isHost && !menuOpenRef.current) stepRacquetMatch(sim, inputRef.current, dt, nowMs);
        scratchRef.current ??= snapshotRacquetFrame(sim, undefined, persp, cameraModeRef.current);
        onFrameUpdate?.(snapshotRacquetFrame(sim, scratchRef.current, persp, cameraModeRef.current));
        if (sim.cueSeq !== lastCueRef.current) {
          lastCueRef.current = sim.cueSeq;
          const glam = !isBadminton && isMaleAvatar;
          const ownPoint = isHost ? sim.lastCue === "point_player" : sim.lastCue === "point_opponent";
          const oppPoint = isHost ? sim.lastCue === "point_opponent" : sim.lastCue === "point_player";
          if (sim.lastCue === "kitchen_fault") { playRacquetSfx(sport, "fault"); triggerWorldHaptic("bump"); showFlash(glam ? "Kitchen fault, mare! Dink muna!" : "Kitchen fault!"); }
          else if (sim.lastCue === "wall_bounce") { playRacquetSfx(sport, "wall", sim.tension); triggerWorldHaptic("tap"); showFlash("WALL BOUNCE!"); }
          else if (sim.lastCue === "bounce") { playRacquetSfx(sport, "bounce"); }
          else if (sim.lastCue === "dash") { playRacquetSfx(sport, "dash"); triggerWorldHaptic("tap"); }
          else if (sim.lastCue === "spirit") { playRacquetSfx(sport, "spirit", sim.tension); triggerWorldHaptic("heavy"); showFlash(sim.callout); }
          else if (sim.lastCue === "awaken") { playRacquetSfx(sport, "awaken", sim.tension); triggerWorldHaptic("heavy"); showFlash(sim.callout); }
          else if (sim.lastCue === "smash") { playRacquetSfx(sport, "smash", sim.tension); triggerWorldHaptic("heavy"); showFlash(glam ? "Pak! Put-away smash!" : sim.callout || "SMASH!"); }
          else if (sim.lastCue === "drop") { playRacquetSfx(sport, "drop", sim.tension); triggerWorldHaptic("tap"); if (glam) showFlash(GLAM_DINK[sim.cueSeq % GLAM_DINK.length]!); else if (sim.callout) showFlash(sim.callout); }
          else if (sim.lastCue === "serve") { playRacquetSfx(sport, "serve"); if (glam) showFlash(GLAM_SERVE[sim.cueSeq % GLAM_SERVE.length]!); }
          else if (sim.lastCue === "drive" || sim.lastCue === "lob") { playRacquetSfx(sport, sim.timingGrade === "perfect" ? "perfect" : sim.lastCue, sim.tension); triggerWorldHaptic("tap"); if (sim.timingGrade === "perfect") showFlash(sim.callout || "PERFECT!"); }
          else if (ownPoint) { playRacquetSfx(sport, "point-win"); triggerWorldHaptic("swish"); showFlash(glam ? GLAM_WIN[sim.cueSeq % GLAM_WIN.length]! : sim.callout); }
          else if (oppPoint || sim.lastCue === "net") { playRacquetSfx(sport, sim.lastCue === "net" ? "fault" : "point-lose"); showFlash(sim.callout); }
        }
        if (sim.status === "finished" && reportedRef.current !== matchIdRef.current) {
          reportedRef.current = matchIdRef.current;
          const didWin = isHost ? sim.winner === "player" : sim.winner === "opponent";
          if (didWin) {
            playGameWinFanfare("basketball");
            const myScore = isHost ? sim.playerScore : sim.opponentScore;
            const rivalScore = isHost ? sim.opponentScore : sim.playerScore;
            onComplete?.(`won ${title} (${myScore}-${rivalScore})`);
          }
        }
        hudAcc += dt; netAcc += dt;
        if (sim.mode === "pvp" && netAcc >= 0.07) {
          netAcc = 0;
          if (isHost) sendWorldEvent(TOPIC, { kind: "state", sport, matchId: matchIdRef.current, hostId: currentUserId, hostName: currentUserName, net: exportRacquetNetSnapshot(sim) });
          else sendWorldEvent(TOPIC, { kind: "input", sport, matchId: matchIdRef.current, userId: currentUserId, moveX: -inputRef.current.moveX, moveZ: -inputRef.current.moveZ });
        }
        if (hudAcc >= 0.08) { hudAcc = 0; syncHud(); }
      } else onFrameUpdate?.(null);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (!inSetupRef.current && simRef.current.mode === "pvp") sendWorldEvent(TOPIC, { kind: "leave", sport, matchId: matchIdRef.current, userId: currentUserId });
      onFrameUpdate?.(null);
    };
  }, [currentUserId, currentUserName, isBadminton, isMaleAvatar, onComplete, onFrameUpdate, sendWorldEvent, showFlash, sport, syncHud, title]);

  useEffect(() => {
    const setKey = (e: KeyboardEvent, down: boolean) => {
      const k = e.key.toLowerCase();
      if (k === "w" || e.key === "ArrowUp") keysRef.current.up = down;
      else if (k === "s" || e.key === "ArrowDown") keysRef.current.down = down;
      else if (k === "a" || e.key === "ArrowLeft") keysRef.current.left = down;
      else if (k === "d" || e.key === "ArrowRight") keysRef.current.right = down;
      else return false;
      syncMove(); return true;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); if (inSetupRef.current) onExit(); else setPaused(!menuOpenRef.current); return; }
      if (inSetupRef.current || menuOpenRef.current || e.ctrlKey || e.metaKey || e.altKey) return;
      if (setKey(e, true)) { e.preventDefault(); return; }
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === " ") {
        e.preventDefault();
        if (simRef.current.phase === "serve") { fireShot("drive", 0); return; }
        chargeStartRef.current = performance.now();
      }
      else if (k === "j" || k === "e") { e.preventDefault(); fireShot("drop"); }
      else if (k === "k") { e.preventDefault(); fireShot("smash"); }
      else if (k === "l") { e.preventDefault(); fireShot("lob"); }
      else if (k === "q" || k === "shift") { e.preventDefault(); fireDash(); }
      else if (k === "c") { e.preventDefault(); cycleCamera(); }
      else if (k === "1") { e.preventDefault(); fireSpirit(); }
      else if (k === "2") { e.preventDefault(); fireAwaken(); }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === " " && chargeStartRef.current !== null) {
        const heldMs = performance.now() - chargeStartRef.current;
        chargeStartRef.current = null;
        fireShot("drive", Math.min(1, heldMs / 420));
        return;
      }
      setKey(e, false);
    };
    const onBlur = () => {
      chargeStartRef.current = null;
      keysRef.current = { up: false, down: false, left: false, right: false };
      padVecRef.current = { x: 0, z: 0 }; setPadKnob({ x: 0, z: 0 }); syncMove();
    };
    window.addEventListener("keydown", onKeyDown); window.addEventListener("keyup", onKeyUp); window.addEventListener("blur", onBlur);
    return () => { window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); window.removeEventListener("blur", onBlur); };
  }, [cycleCamera, fireAwaken, fireDash, fireShot, fireSpirit, onExit, setPaused, syncMove]);

  function startMatch(mode: RacquetMatchMode, diff: RacquetDifficulty, spirit: BadmintonSpiritId) {
    matchIdRef.current = createMatchId(sport); hostIdRef.current = currentUserId;
    setActiveMode(mode);
    setOppLabel(mode === "practice" ? "DRILL" : mode === "bot" ? (diff === "pro" ? "PRO BOT" : "BOT") : "PVP");
    simRef.current = createRacquetMatch(sport, mode, diff, spirit);
    lastCueRef.current = 0; reportedRef.current = null; inSetupRef.current = false;
    setPaused(false); setInSetup(false); syncHud();
    if (mode === "pvp") sendWorldEvent(TOPIC, { kind: "state", sport, matchId: matchIdRef.current, hostId: currentUserId, hostName: currentUserName, net: exportRacquetNetSnapshot(simRef.current) });
  }

  function joinPendingPvp() {
    if (!pendingPvp) return;
    matchIdRef.current = pendingPvp.matchId; hostIdRef.current = pendingPvp.hostId;
    setActiveMode("pvp"); setOppLabel(pendingPvp.hostName);
    const fresh = createRacquetMatch(sport, "pvp", "casual", setupSpirit);
    applyRacquetNetSnapshot(fresh, pendingPvp.net);
    simRef.current = fresh; inSetupRef.current = false;
    setPaused(false); setPendingPvp(null); setInSetup(false); syncHud();
    sendWorldEvent(TOPIC, { kind: "join", sport, matchId: pendingPvp.matchId, userId: currentUserId, name: currentUserName });
  }

  function updatePad(clientX: number, clientY: number) {
    const r = padRef.current?.getBoundingClientRect();
    if (!r) return;
    const x = Math.max(-1, Math.min(1, (clientX - (r.left + r.width * 0.5)) / (r.width * 0.42)));
    const z = Math.max(-1, Math.min(1, (clientY - (r.top + r.height * 0.5)) / (r.height * 0.42)));
    padVecRef.current.x = x; padVecRef.current.z = z; setPadKnob({ x, z }); syncMove();
  }
  function resetPad() { padPtrRef.current = null; padVecRef.current = { x: 0, z: 0 }; setPadKnob({ x: 0, z: 0 }); syncMove(); }

  if (inSetup) {
    return (
      <WorldRacquetSetup
        sport={sport} title={title} uiFx={uiFx}
        setupMode={setupMode} setupDiff={setupDiff} setupSpirit={setupSpirit}
        pendingHostName={pendingPvp?.hostName ?? null}
        onChangeMode={setSetupMode} onChangeDiff={setSetupDiff} onChangeSpirit={setSetupSpirit}
        onJoinPvp={joinPendingPvp} onStart={() => startMatch(setupMode, setupDiff, setupSpirit)} onExit={onExit}
      />
    );
  }

  const isGuestView = hud.perspective === "opponent";
  const myScore = isGuestView ? hud.opponentScore : hud.playerScore;
  const rivalScore = isGuestView ? hud.playerScore : hud.opponentScore;
  const tensionTone = hud.tension >= 80 ? "bg-rose-500" : hud.tension >= 55 ? "bg-amber-400" : hud.tension >= 30 ? "bg-sky-400" : "bg-emerald-400";

  return (
    <>
      <div className="pointer-events-none absolute top-2.5 right-3 left-3 z-30 flex flex-col items-center gap-1 [@media(max-height:520px)]:top-1.5">
        <div className={cn("pointer-events-auto flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 font-mono text-xs font-bold text-white", uiFx.hudPillClass)}>
          <span className={cn("h-2 w-2 rounded-full", isBadminton ? "bg-emerald-400" : "bg-rose-400")} />
          <span className="tabular-nums">{activeMode === "practice" ? `PRACTICE · RALLY ${hud.rallyCount}` : `YOU ${myScore} - ${rivalScore} ${oppLabel} · R${hud.rallyCount}`}</span>
          {isBadminton ? (
            <div className="flex items-center gap-1.5 border-l border-white/15 pl-2">
              <div className="h-1.5 w-14 overflow-hidden rounded-full bg-white/15" title={`Rally Tension ${hud.tension}%`}>
                <div className={cn("h-full transition-[width] duration-150", tensionTone)} style={{ width: `${hud.tension}%` }} />
              </div>
              <span className={cn("text-[10px] tabular-nums", hud.awakenTimer > 0 ? "text-amber-300" : "text-white/70")}>
                {hud.awakenTimer > 0 ? `AWK ${hud.awakenTimer.toFixed(1)}s` : `${Math.round(hud.awakening)}%`}
              </span>
            </div>
          ) : hud.popUpReady ? (
            <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[9.5px] font-black text-slate-950">POP-UP!</span>
          ) : null}
          <button type="button" onClick={cycleCamera} title={`Switch camera (${CAM_LABELS[cameraMode]} · C)`} aria-label="Switch court camera" className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/12 text-white/90 hover:bg-white/22"><Camera className="h-3.5 w-3.5" aria-hidden="true" /></button>
          <button type="button" onClick={() => setPaused(true)} aria-label="Pause match" className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/12 text-white/90 hover:bg-white/22"><Menu className="h-3.5 w-3.5" aria-hidden="true" /></button>
          <button type="button" onClick={onExit} aria-label="Leave court" className="inline-flex h-6 w-6 items-center justify-center rounded-full text-white/75 hover:bg-white/20 hover:text-white"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>
        </div>
      </div>

      {flashText ? (
        <div className="pointer-events-none absolute top-12 right-0 left-0 z-30 flex justify-center">
          <span className="rounded-full border border-amber-300/60 bg-slate-950/90 px-3 py-1 font-mono text-xs font-black tracking-wide text-amber-300">{flashText}</span>
        </div>
      ) : null}

      {menuOpen ? (
        <MinigameMatchMenu title={title} theme={sport} subtitle={`First to ${hud.targetScore} · ${activeMode === "bot" ? "vs Bot" : activeMode === "pvp" ? "1v1" : "Practice"}`} uiFx={uiFx} onResume={() => setPaused(false)} onChangeMode={() => { setPaused(false); inSetupRef.current = true; setInSetup(true); }} onExit={onExit} exitLabel="Leave Court" />
      ) : null}

      {hud.status !== "playing" ? (
        <div className="pointer-events-none absolute right-3 bottom-5 left-3 z-30 flex justify-center">
          <div className={cn("pointer-events-auto flex w-full max-w-md items-center justify-between gap-2 rounded-xl border border-white/15 px-3.5 py-2.5 text-white", uiFx.panelSurfaceClass)}>
            <span className="font-mono text-xs font-bold text-amber-300">{hud.callout}</span>
            <div className="flex items-center gap-1.5">
              {hud.status === "lobby" ? <Button type="button" size="sm" onClick={() => startMatch("bot", setupDiff, setupSpirit)} className="h-8">Play vs Bot</Button> : <Button type="button" size="sm" onClick={() => startMatch(activeMode, setupDiff, setupSpirit)} className="h-8 gap-1"><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />Rematch</Button>}
              <Button type="button" size="sm" variant="outline" onClick={onExit} className="h-8 border-white/25 bg-white/10 text-white hover:bg-white/20">Exit</Button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="pointer-events-none absolute right-3 bottom-2.5 left-3 z-30 hidden justify-center [@media(hover:hover)_and_(pointer:fine)]:flex">
            <div className={cn("flex items-center gap-2 rounded-full border border-white/15 px-3.5 py-1 font-mono text-[10.5px] font-semibold text-white/85", uiFx.hudPillClass)}>
              <span>WASD</span><span className="text-white/30">·</span>
              <span className="text-sky-300">Space {isBadminton ? "Power Swing" : "Topspin"}</span><span className="text-white/30">·</span>
              <span className="text-emerald-300">{isBadminton ? "E/J Set" : "J Slice Dink"}</span><span className="text-white/30">·</span>
              <span className="text-rose-300">K Smash</span><span className="text-white/30">·</span>
              <span className="text-cyan-300">Q {isBadminton ? "Dash" : "Lunge"}</span><span className="text-white/30">·</span>
              <span className="text-white/75">C Cam</span>
              {isBadminton ? (<><span className="text-white/30">·</span><span className={hud.spiritCooldown <= 0 ? "text-amber-300" : "text-white/40"}>1 {hud.spirit.toUpperCase()}</span><span className="text-white/30">·</span><span className={hud.awakening >= 100 ? "text-yellow-300" : "text-white/40"}>2 Awaken</span></>) : (<><span className="text-white/30">·</span><span className="text-amber-300">L Lob</span></>)}
            </div>
          </div>

          <div className="pointer-events-none absolute bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-[max(0.65rem,env(safe-area-inset-left))] z-30 flex flex-col items-start gap-1.5 select-none [@media(hover:hover)_and_(pointer:fine)]:hidden">
            <button
              type="button" style={{ touchAction: "manipulation" }}
              onPointerDown={(e) => { e.preventDefault(); fireDash(); }}
              className={cn("pointer-events-auto inline-flex h-9 items-center gap-1 rounded-full border px-3 font-mono text-[10px] font-black shadow-lg active:scale-95", hud.dashCooldown <= 0 ? "border-cyan-300/80 bg-slate-950/90 text-cyan-200" : "border-white/15 bg-slate-950/65 text-white/40")}
            >
              <Wind className="h-3.5 w-3.5" aria-hidden="true" />
              {hud.dashCooldown <= 0 ? (isBadminton ? "DASH" : "LUNGE") : `${hud.dashCooldown.toFixed(1)}s`}
            </button>
            <div
              ref={padRef} role="group" aria-label="Court movement pad" style={{ touchAction: "none" }}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); padPtrRef.current = e.pointerId; updatePad(e.clientX, e.clientY); }}
              onPointerMove={(e) => { if (padPtrRef.current === e.pointerId) updatePad(e.clientX, e.clientY); }}
              onPointerUp={() => resetPad()} onPointerCancel={resetPad} onLostPointerCapture={resetPad}
              className={cn("pointer-events-auto relative flex h-26 w-26 items-center justify-center rounded-full border-2 bg-slate-950/78 [@media(max-height:520px)]:h-22 [@media(max-height:520px)]:w-22", hud.inSweetSpot ? "border-emerald-400/75" : "border-white/30", uiFx.backdropBlur && "backdrop-blur-sm")}
            >
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 h-px bg-white/12" />
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-3 w-px bg-white/12" />
              <span aria-hidden="true" className="pointer-events-none h-9 w-9 rounded-full border border-white/55 bg-white/28 shadow-md [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8" style={{ transform: `translate(${Math.round(padKnob.x * 26)}px, ${Math.round(padKnob.z * 26)}px)` }} />
            </div>
          </div>

          <div className="pointer-events-none absolute right-[max(0.65rem,env(safe-area-inset-right))] bottom-[max(0.65rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-end gap-1.5 select-none [@media(hover:hover)_and_(pointer:fine)]:hidden">
            {isBadminton ? (
              <div className="flex items-center gap-1.5">
                <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); fireSpirit(); }} className={cn("pointer-events-auto inline-flex h-9 items-center gap-1 rounded-full border px-2.5 font-mono text-[9.5px] font-black shadow-lg active:scale-95", hud.spiritArmed ? "border-amber-300 bg-amber-400 text-slate-950" : hud.spiritCooldown <= 0 ? "border-sky-300/80 bg-slate-950/90 text-sky-200" : "border-white/15 bg-slate-950/65 text-white/40")}>
                  <Zap className="h-3 w-3" aria-hidden="true" />{hud.spiritCooldown <= 0 ? hud.spirit.toUpperCase() : `${hud.spiritCooldown.toFixed(0)}s`}
                </button>
                <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); fireAwaken(); }} className={cn("pointer-events-auto inline-flex h-9 items-center gap-1 rounded-full border px-2.5 font-mono text-[9.5px] font-black shadow-lg active:scale-95", hud.awakening >= 100 ? "border-yellow-300 bg-yellow-400 text-slate-950" : "border-white/15 bg-slate-950/65 text-white/45")}>
                  <Sparkles className="h-3 w-3" aria-hidden="true" />{hud.awakening >= 100 ? "AWAKEN" : `${Math.round(hud.awakening)}%`}
                </button>
              </div>
            ) : null}
            <div className="flex items-end gap-1.5">
              <div className="flex flex-col items-end gap-1.5">
                <div className="flex items-center gap-1.5">
                  <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); fireShot("lob"); }} className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border-2 border-amber-300/80 bg-slate-950/88 font-mono text-[9px] font-black text-amber-200 shadow-lg active:scale-95">{isBadminton ? "CLEAR" : "LOB"}</button>
                  <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); fireShot("drop"); }} className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border-2 border-emerald-300/80 bg-slate-950/88 font-mono text-[9px] font-black text-emerald-200 shadow-lg active:scale-95">{isBadminton ? "SET" : "DINK"}</button>
                </div>
                <button
                  type="button" style={{ touchAction: "manipulation" }}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    if (simRef.current.phase === "serve") { fireShot("drive", 0); return; }
                    chargeStartRef.current = performance.now();
                  }}
                  onPointerUp={() => {
                    if (chargeStartRef.current === null) return;
                    const ms = performance.now() - chargeStartRef.current;
                    chargeStartRef.current = null;
                    fireShot("drive", Math.min(1, ms / 420));
                  }}
                  onPointerCancel={() => { chargeStartRef.current = null; }}
                  className={cn("pointer-events-auto relative flex h-13 w-23 items-center justify-center overflow-hidden rounded-2xl border-2 bg-slate-950/90 font-mono text-[10.5px] font-black shadow-lg active:scale-95 [@media(max-height:520px)]:h-11", hud.playerCharge > 0.15 ? "border-amber-300 text-amber-200" : hud.inSweetSpot ? "border-emerald-300 text-emerald-200" : "border-sky-300/85 text-sky-200")}
                >
                  {hud.playerCharge > 0.05 ? (
                    <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 bg-amber-400/30" style={{ width: `${Math.round(hud.playerCharge * 100)}%` }} />
                  ) : null}
                  <span className="relative z-10">{isBadminton ? "SWING" : "TOPSPIN"}</span>
                </button>
              </div>
              <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); fireShot("smash"); }} className={cn("pointer-events-auto flex h-[104px] w-15 flex-col items-center justify-center gap-1 rounded-2xl border-2 font-mono text-white shadow-xl active:scale-95 [@media(max-height:520px)]:h-[92px] [@media(max-height:520px)]:w-14", hud.popUpReady ? "border-yellow-200 bg-amber-500 text-slate-950" : hud.inSweetSpot ? "border-amber-300 bg-rose-500" : "border-rose-400 bg-rose-600/92")}>
                <Flame className="h-4.5 w-4.5" aria-hidden="true" />
                <span className="text-[9.5px] font-black leading-none">{hud.popUpReady ? "PUTAWAY" : "SMASH"}</span>
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
