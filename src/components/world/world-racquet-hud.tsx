"use client";

import { Bot, Dumbbell, Flame, Menu, Play, RotateCcw, Users, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { MinigameMatchMenu } from "@/components/world/world-minigame-pause";
import { triggerWorldHaptic } from "@/lib/world/game-feel";
import { createMatchId, shouldAdoptRemoteLobby } from "@/lib/world/games/multiplayer-sync";
import {
  applyRacquetNetSnapshot, createRacquetMatch, exportRacquetNetSnapshot, snapshotRacquetFrame,
  stepRacquetMatch, triggerRacquetShot,
  type RacquetDifficulty, type RacquetInput, type RacquetLiveFrame, type RacquetMatchMode,
  type RacquetMatchState, type RacquetNetSnapshot, type RacquetShotKind, type RacquetSport,
} from "@/lib/world/games/racquet-sim";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import { playGameWinFanfare, playGymCueSfx } from "@/lib/world/sfx";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import { cn } from "@/lib/utils";

const TOPIC = "ojt_racquet";
const GLAM_SERVE = ["Serve na, mare!", "Ready na, sis! Serve!"];
const GLAM_DINK = ["Slayyy dink shot!", "Soft touch, bestie!"];
const GLAM_WIN = ["Out 'yan, sis!", "Winner energy, mare!", "Slayyy point, bestie!"];
const MODE_TABS = [
  { id: "practice" as const, label: "Practice", Icon: Dumbbell },
  { id: "bot" as const, label: "vs Bot", Icon: Bot },
  { id: "pvp" as const, label: "1v1 PvP", Icon: Users },
];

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
  const [activeMode, setActiveMode] = useState<RacquetMatchMode>("bot");
  const [oppLabel, setOppLabel] = useState("BOT");
  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingPvp, setPendingPvp] = useState<PendingLobby | null>(null);
  const [flashText, setFlashText] = useState<string | null>(null);
  const [padKnob, setPadKnob] = useState({ x: 0, z: 0 });
  const [hud, setHud] = useState<RacquetLiveFrame>(() => snapshotRacquetFrame(createRacquetMatch(sport, "bot", "casual")));

  const simRef = useRef<RacquetMatchState>(createRacquetMatch(sport, "bot", "casual"));
  const scratchRef = useRef<RacquetLiveFrame | null>(null);
  const matchIdRef = useRef(createMatchId(sport));
  const hostIdRef = useRef(currentUserId);
  const inSetupRef = useRef(true);
  const menuOpenRef = useRef(false);
  const lastCueRef = useRef(0);
  const reportedRef = useRef<string | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const inputRef = useRef<RacquetInput>({ moveX: 0, moveZ: 0 });
  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const padRef = useRef<HTMLDivElement | null>(null);
  const padPtrRef = useRef<number | null>(null);
  const padVecRef = useRef({ x: 0, z: 0 });

  const isBadminton = sport === "badminton";
  const title = isBadminton ? "OJT Badminton" : "OJT Pickleball";

  const setPaused = useCallback((open: boolean) => {
    menuOpenRef.current = open;
    setMenuOpen(open);
  }, []);

  const showFlash = useCallback((msg: string) => {
    if (!msg) return;
    setFlashText(msg);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => { setFlashText(null); flashTimerRef.current = null; }, 1150);
  }, []);

  const getPerspective = useCallback(
    () => (simRef.current.mode === "pvp" && hostIdRef.current !== currentUserId ? "opponent" : "player"),
    [currentUserId],
  );

  const syncHud = useCallback(
    () => setHud(snapshotRacquetFrame(simRef.current, undefined, getPerspective())),
    [getPerspective],
  );

  const syncMove = useCallback(() => {
    const k = keysRef.current;
    const kx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    const kz = (k.down ? 1 : 0) - (k.up ? 1 : 0);
    inputRef.current.moveX = kx !== 0 ? kx : padVecRef.current.x;
    inputRef.current.moveZ = kz !== 0 ? kz : padVecRef.current.z;
  }, []);

  const fireShot = useCallback((kind: RacquetShotKind) => {
    const sim = simRef.current;
    if (inSetupRef.current || menuOpenRef.current || sim.status !== "playing") return;
    if (sim.mode === "pvp" && hostIdRef.current !== currentUserId) {
      sendWorldEvent(TOPIC, {
        kind: "input", sport, matchId: matchIdRef.current, userId: currentUserId,
        moveX: -inputRef.current.moveX, moveZ: -inputRef.current.moveZ, shot: kind,
      });
      return;
    }
    triggerRacquetShot(sim, kind, performance.now(), "player");
  }, [currentUserId, sendWorldEvent, sport]);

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
        playGymCueSfx("perfect");
        sendWorldEvent(TOPIC, { kind: "state", sport, matchId: matchIdRef.current, hostId: currentUserId, hostName: currentUserName, net: exportRacquetNetSnapshot(cur) });
        syncHud();
      } else if (d.kind === "input" && !inSetupRef.current && cur.mode === "pvp" && hostIdRef.current === currentUserId && mid === matchIdRef.current) {
        cur.oppMoveX = typeof d.moveX === "number" ? d.moveX : 0;
        cur.oppMoveZ = typeof d.moveZ === "number" ? d.moveZ : 0;
        if (typeof d.shot === "string") triggerRacquetShot(cur, d.shot as RacquetShotKind, performance.now(), "opponent");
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
        if (isHost && !menuOpenRef.current) stepRacquetMatch(sim, inputRef.current, dt, nowMs);
        scratchRef.current ??= snapshotRacquetFrame(sim, undefined, persp);
        onFrameUpdate?.(snapshotRacquetFrame(sim, scratchRef.current, persp));
        if (sim.cueSeq !== lastCueRef.current) {
          lastCueRef.current = sim.cueSeq;
          const glam = !isBadminton && isMaleAvatar;
          const ownPoint = isHost ? sim.lastCue === "point_player" : sim.lastCue === "point_opponent";
          const oppPoint = isHost ? sim.lastCue === "point_opponent" : sim.lastCue === "point_player";
          if (sim.lastCue === "kitchen_fault") { playGymCueSfx("miss"); triggerWorldHaptic("bump"); showFlash(glam ? "Kitchen fault, mare! Dink muna!" : "Kitchen fault!"); }
          else if (sim.lastCue === "smash") { playGymCueSfx("punch"); triggerWorldHaptic("heavy"); showFlash(glam ? "Pak! Smash energy!" : sim.callout || "SMASH!"); }
          else if (sim.lastCue === "drop") { playGymCueSfx("good"); triggerWorldHaptic("tap"); if (glam) showFlash(GLAM_DINK[sim.cueSeq % GLAM_DINK.length]!); else if (sim.timingGrade === "perfect") showFlash("PERFECT DROP!"); }
          else if (sim.lastCue === "serve") { playGymCueSfx("good"); if (glam) showFlash(GLAM_SERVE[sim.cueSeq % GLAM_SERVE.length]!); }
          else if (sim.lastCue === "drive" || sim.lastCue === "lob") { playGymCueSfx(sim.timingGrade === "perfect" ? "perfect" : "step"); triggerWorldHaptic("tap"); if (sim.timingGrade === "perfect") showFlash("PERFECT!"); }
          else if (ownPoint) { playGymCueSfx("perfect"); triggerWorldHaptic("swish"); showFlash(glam ? GLAM_WIN[sim.cueSeq % GLAM_WIN.length]! : sim.callout); }
          else if (oppPoint || sim.lastCue === "net") { playGymCueSfx("miss"); showFlash(sim.callout); }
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
      if (e.key === "Escape") {
        e.preventDefault();
        if (inSetupRef.current) onExit();
        else setPaused(!menuOpenRef.current);
        return;
      }
      if (inSetupRef.current || menuOpenRef.current || e.ctrlKey || e.metaKey || e.altKey) return;
      if (setKey(e, true)) { e.preventDefault(); return; }
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === " ") { e.preventDefault(); fireShot("drive"); }
      else if (k === "j") { e.preventDefault(); fireShot("drop"); }
      else if (k === "k") { e.preventDefault(); fireShot("smash"); }
      else if (k === "l") { e.preventDefault(); fireShot("lob"); }
    };
    const onKeyUp = (e: KeyboardEvent) => { setKey(e, false); };
    const onBlur = () => {
      keysRef.current = { up: false, down: false, left: false, right: false };
      padVecRef.current = { x: 0, z: 0 };
      setPadKnob({ x: 0, z: 0 });
      syncMove();
    };
    window.addEventListener("keydown", onKeyDown); window.addEventListener("keyup", onKeyUp); window.addEventListener("blur", onBlur);
    return () => { window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); window.removeEventListener("blur", onBlur); };
  }, [fireShot, onExit, setPaused, syncMove]);

  function startMatch(mode: RacquetMatchMode, diff: RacquetDifficulty) {
    matchIdRef.current = createMatchId(sport); hostIdRef.current = currentUserId;
    setActiveMode(mode);
    setOppLabel(mode === "practice" ? "DRILL" : mode === "bot" ? (diff === "pro" ? "PRO BOT" : "BOT") : "PVP");
    simRef.current = createRacquetMatch(sport, mode, diff);
    lastCueRef.current = 0; reportedRef.current = null; inSetupRef.current = false;
    setPaused(false); setInSetup(false); syncHud();
    if (mode === "pvp") sendWorldEvent(TOPIC, { kind: "state", sport, matchId: matchIdRef.current, hostId: currentUserId, hostName: currentUserName, net: exportRacquetNetSnapshot(simRef.current) });
  }

  function joinPendingPvp() {
    if (!pendingPvp) return;
    matchIdRef.current = pendingPvp.matchId; hostIdRef.current = pendingPvp.hostId;
    setActiveMode("pvp"); setOppLabel(pendingPvp.hostName);
    const fresh = createRacquetMatch(sport, "pvp", "casual");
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
    padVecRef.current.x = x;
    padVecRef.current.z = z;
    setPadKnob({ x, z });
    syncMove();
  }

  function resetPad() {
    padPtrRef.current = null;
    padVecRef.current = { x: 0, z: 0 };
    setPadKnob({ x: 0, z: 0 });
    syncMove();
  }

  if (inSetup) {
    return (
      <div className={cn("pointer-events-auto absolute inset-0 z-40 flex items-center justify-center p-3 [@media(max-height:520px)]:p-1.5", uiFx.scrimClass)}>
        <div className={cn("w-full max-w-[420px] max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/18 p-4 text-white [@media(max-height:520px)]:max-w-[540px] [@media(max-height:520px)]:p-3", uiFx.panelSurfaceClass)}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-black tracking-tight uppercase">{title}</h2>
              <p className="font-mono text-[10px] text-white/65">{isBadminton ? "High-drag shuttlecock · No ground bounce" : "1 bounce rule · Stay out of the Kitchen"}</p>
            </div>
            <button type="button" onClick={onExit} aria-label="Close match setup" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white/80 hover:bg-white/18 hover:text-white"><X className="h-4 w-4" aria-hidden="true" /></button>
          </div>
          {pendingPvp ? (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2">
              <p className="truncate text-xs font-semibold text-white">{pendingPvp.hostName} opened a 1v1 court</p>
              <Button type="button" size="sm" onClick={joinPendingPvp} className="h-8 shrink-0 bg-emerald-400 font-black text-zinc-950 hover:bg-emerald-300">Join 1v1</Button>
            </div>
          ) : null}
          <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-white/8 p-1">
            {MODE_TABS.map(({ id, label, Icon }) => (
              <button key={id} type="button" onClick={() => setSetupMode(id)} className={cn("inline-flex h-9 items-center justify-center gap-1 rounded-lg font-mono text-[11px] font-bold transition-colors", setupMode === id ? (isBadminton ? "bg-emerald-400 text-slate-950" : "bg-sky-400 text-slate-950") : "text-white/80 hover:bg-white/10")}>
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />{label}
              </button>
            ))}
          </div>
          {setupMode === "bot" ? (
            <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-xl border border-white/12 bg-white/5 p-2">
              {(["casual", "pro"] as const).map((d) => (
                <button key={d} type="button" onClick={() => setSetupDiff(d)} className={cn("h-8 rounded-lg font-mono text-[11px] font-bold uppercase transition-colors", setupDiff === d ? "bg-white text-slate-950" : "bg-white/10 text-white/80 hover:bg-white/18")}>{d === "casual" ? "Casual Bot" : "Pro Bot"}</button>
              ))}
            </div>
          ) : null}
          <p className="mt-2.5 font-mono text-[10px] text-white/60">WASD / Arrows move · Space {isBadminton ? "Drive" : "Drive"} · J {isBadminton ? "Drop" : "Dink"} · K Smash · L {isBadminton ? "Clear" : "Lob"}</p>
          <Button type="button" onClick={() => startMatch(setupMode, setupDiff)} className="mt-3 h-10 w-full gap-1.5 font-mono text-xs font-black uppercase">
            <Play className="h-3.5 w-3.5" aria-hidden="true" />Step Onto Court
          </Button>
        </div>
      </div>
    );
  }

  const isGuestView = hud.perspective === "opponent";
  const myScore = isGuestView ? hud.opponentScore : hud.playerScore;
  const rivalScore = isGuestView ? hud.playerScore : hud.opponentScore;

  return (
    <>
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-30 flex justify-center [@media(max-height:520px)]:top-1.5">
        <div className={cn("pointer-events-auto flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 font-mono text-xs font-bold text-white", uiFx.hudPillClass)}>
          <span className={cn("h-2 w-2 rounded-full", isBadminton ? "bg-emerald-400" : "bg-rose-400")} />
          <span className="tabular-nums">{activeMode === "practice" ? `PRACTICE · RALLY ${hud.rallyCount}` : `YOU ${myScore} - ${rivalScore} ${oppLabel} · RALLY ${hud.rallyCount}`}</span>
          <button type="button" onClick={() => setPaused(true)} aria-label="Pause match" className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/12 text-white/90 hover:bg-white/22"><Menu className="h-3.5 w-3.5" aria-hidden="true" /></button>
          <button type="button" onClick={onExit} aria-label="Leave court" className="inline-flex h-6 w-6 items-center justify-center rounded-full text-white/75 hover:bg-white/20 hover:text-white"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>
        </div>
      </div>
      {flashText ? (
        <div className="pointer-events-none absolute top-14 right-0 left-0 z-30 flex justify-center">
          <span className="rounded-full border border-amber-300/60 bg-slate-950/90 px-3 py-1 font-mono text-xs font-black tracking-wide text-amber-300">{flashText}</span>
        </div>
      ) : null}
      {menuOpen ? (
        <MinigameMatchMenu title={title.toUpperCase()} subtitle={`First to ${hud.targetScore} · ${activeMode.toUpperCase()}`} uiFx={uiFx} onResume={() => setPaused(false)} onChangeMode={() => { setPaused(false); inSetupRef.current = true; setInSetup(true); }} onExit={onExit} exitLabel="Leave Court" />
      ) : null}
      {hud.status !== "playing" ? (
        <div className="pointer-events-none absolute right-3 bottom-5 left-3 z-30 flex justify-center">
          <div className={cn("pointer-events-auto flex w-full max-w-md items-center justify-between gap-2 rounded-xl border border-white/15 px-3.5 py-2.5 text-white", uiFx.panelSurfaceClass)}>
            <span className="font-mono text-xs font-bold text-amber-300">{hud.callout}</span>
            <div className="flex items-center gap-1.5">
              {hud.status === "lobby" ? <Button type="button" size="sm" onClick={() => startMatch("bot", setupDiff)} className="h-8">Play vs Bot</Button> : <Button type="button" size="sm" onClick={() => startMatch(activeMode, setupDiff)} className="h-8 gap-1"><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />Rematch</Button>}
              <Button type="button" size="sm" variant="outline" onClick={onExit} className="h-8 border-white/25 bg-white/10 text-white hover:bg-white/20">Exit</Button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Clean desktop keyboard legend (hidden on coarse touch screens) */}
          <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-30 hidden justify-center [@media(hover:hover)_and_(pointer:fine)]:flex">
            <div className={cn("flex items-center gap-2 rounded-full border border-white/15 px-3.5 py-1.5 font-mono text-[10.5px] font-semibold text-white/85", uiFx.hudPillClass)}>
              <span>WASD Move</span>
              <span className="text-white/30">·</span>
              <span className="text-sky-300">Space Drive</span>
              <span className="text-white/30">·</span>
              <span className="text-emerald-300">J {isBadminton ? "Drop" : "Dink"}</span>
              <span className="text-white/30">·</span>
              <span className="text-rose-300">K Smash</span>
              <span className="text-white/30">·</span>
              <span className="text-amber-300">L {isBadminton ? "Clear" : "Lob"}</span>
            </div>
          </div>

          {/* Touch-only left court joystick + ergonomic thumb-arc 4-shot cluster */}
          <div className="pointer-events-none absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] z-30 select-none [@media(hover:hover)_and_(pointer:fine)]:hidden">
            <div
              ref={padRef} role="group" aria-label="Court movement pad" style={{ touchAction: "none" }}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); padPtrRef.current = e.pointerId; updatePad(e.clientX, e.clientY); }}
              onPointerMove={(e) => { if (padPtrRef.current === e.pointerId) updatePad(e.clientX, e.clientY); }}
              onPointerUp={(e) => { if (padPtrRef.current === e.pointerId) resetPad(); }}
              onPointerCancel={resetPad}
              onLostPointerCapture={resetPad}
              className={cn("pointer-events-auto relative flex h-28 w-28 items-center justify-center rounded-full border-2 bg-slate-950/78 [@media(max-height:520px)]:h-22 [@media(max-height:520px)]:w-22", hud.inSweetSpot ? "border-emerald-400/75" : "border-white/30", uiFx.backdropBlur && "backdrop-blur-sm")}
            >
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 h-px bg-white/12" />
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-3 w-px bg-white/12" />
              <span
                aria-hidden="true"
                className="pointer-events-none h-10 w-10 rounded-full border border-white/55 bg-white/28 shadow-md [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8"
                style={{ transform: `translate(${Math.round(padKnob.x * 28)}px, ${Math.round(padKnob.z * 28)}px)` }}
              />
            </div>
          </div>
          <div className="pointer-events-none absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex items-end gap-2 select-none [@media(hover:hover)_and_(pointer:fine)]:hidden">
            <div className="flex flex-col items-end gap-1.5">
              <div className="flex items-center gap-1.5">
                <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); fireShot("lob"); }} className="pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-amber-300/80 bg-slate-950/88 font-mono text-[9.5px] font-black text-amber-200 shadow-lg active:scale-95 [@media(max-height:520px)]:h-11 [@media(max-height:520px)]:w-11">{isBadminton ? "CLEAR" : "LOB"}</button>
                <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); fireShot("drop"); }} className="pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-emerald-300/80 bg-slate-950/88 font-mono text-[9.5px] font-black text-emerald-200 shadow-lg active:scale-95 [@media(max-height:520px)]:h-11 [@media(max-height:520px)]:w-11">{isBadminton ? "DROP" : "DINK"}</button>
              </div>
              <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); fireShot("drive"); }} className={cn("pointer-events-auto flex h-14 w-24 items-center justify-center rounded-2xl border-2 bg-slate-950/90 font-mono text-[11px] font-black shadow-lg active:scale-95 [@media(max-height:520px)]:h-12 [@media(max-height:520px)]:w-22", hud.inSweetSpot ? "border-emerald-300 text-emerald-200" : "border-sky-300/85 text-sky-200")}>DRIVE</button>
            </div>
            <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); fireShot("smash"); }} className={cn("pointer-events-auto flex h-[110px] w-16 flex-col items-center justify-center gap-1 rounded-2xl border-2 font-mono text-white shadow-xl active:scale-95 [@media(max-height:520px)]:h-[96px] [@media(max-height:520px)]:w-14", hud.inSweetSpot ? "border-amber-300 bg-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.6)]" : "border-rose-400 bg-rose-600/92")}>
              <Flame className="h-4.5 w-4.5" aria-hidden="true" />
              <span className="text-[10px] font-black leading-none">SMASH</span>
            </button>
          </div>
        </>
      )}
    </>
  );
}
