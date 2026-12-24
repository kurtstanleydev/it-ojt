"use client";

import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Button } from "@/components/ui/button";
import { MinigameMatchMenu } from "@/components/world/world-minigame-pause";
import { WorldRacquetHotbar, type RacquetCalloutState } from "@/components/world/world-racquet-hotbar";
import { WorldRacquetSetup } from "@/components/world/world-racquet-setup";
import { triggerWorldHaptic } from "@/lib/world/game-feel";
import { createMatchId, shouldAdoptRemoteLobby } from "@/lib/world/games/multiplayer-sync";
import {
  applyRacquetNetSnapshot, createRacquetMatch, exportRacquetNetSnapshot, snapshotRacquetFrame,
  stepRacquetMatch, triggerRacquetAwaken, triggerRacquetBubble, triggerRacquetDash, triggerRacquetEmote,
  triggerRacquetJump, triggerRacquetShot, triggerRacquetSpirit,
  type BadmintonDoublesRole, type BadmintonFormat, type BadmintonSpiritId, type RacquetCameraMode, type RacquetDifficulty, type RacquetInput, type RacquetLiveFrame,
  type RacquetMatchMode, type RacquetMatchState, type RacquetNetSnapshot, type RacquetShotKind, type RacquetSport,
  type RacquetTimingGrade,
} from "@/lib/world/games/racquet-sim";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import { playGameWinFanfare } from "@/lib/world/sfx";
import { playRacquetSfx } from "@/lib/world/sfx-racquet";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import { cn } from "@/lib/utils";

const TOPIC = "ojt_racquet";
const CAM_MODES: readonly RacquetCameraMode[] = ["dynamic", "broadcast", "court-low"];
const CAM_LABELS: Record<RacquetCameraMode, string> = { dynamic: "Action Cam", broadcast: "Broadcast Cam", "court-low": "Close Cam" };
const GLAM_SERVE = ["Serve na, mare!", "Ready na, sis! Serve!"];
const GLAM_DINK = ["Slayyy slice dink!", "Soft touch, bestie!"];
const GLAM_WIN = ["Out 'yan, sis!", "Winner energy, mare!", "Slayyy point, bestie!"];

function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest("button, a, input, textarea, select, [role='dialog'], [role='menu'], [data-racquet-ui='true']"));
}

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
  const [setupFormat, setSetupFormat] = useState<BadmintonFormat>("1v1");
  const [setupDoublesRole, setSetupDoublesRole] = useState<BadmintonDoublesRole>("auto");
  const [setupSkillsEnabled, setSetupSkillsEnabled] = useState(false);
  const [activeMode, setActiveMode] = useState<RacquetMatchMode>("bot");
  const [oppLabel, setOppLabel] = useState("BOT");
  const [menuOpen, setMenuOpen] = useState(false);
  const [cameraMode, setCameraMode] = useState<RacquetCameraMode>("dynamic");
  const [pendingPvp, setPendingPvp] = useState<PendingLobby | null>(null);
  const [callout, setCallout] = useState<RacquetCalloutState | null>(null);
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
  const flashSeqRef = useRef(0);
  const chargeStartRef = useRef<number | null>(null);
  const pointerAimXRef = useRef(0);
  const pointerAimYRef = useRef(0);
  const hasMouseAimRef = useRef(false);
  const inputRef = useRef<RacquetInput>({ moveX: 0, moveZ: 0, aimX: 0, aimZ: 0 });
  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const padRef = useRef<HTMLDivElement | null>(null);
  const padPtrRef = useRef<number | null>(null);
  const padVecRef = useRef({ x: 0, z: 0 });

  const isBadminton = sport === "badminton";
  const title = isBadminton ? "Badminton" : "Pickleball";

  const setPaused = useCallback((open: boolean) => { menuOpenRef.current = open; setMenuOpen(open); }, []);
  const showFlash = useCallback((msg: string, tone: RacquetCalloutState["tone"] = "gold", grade: RacquetTimingGrade = "none") => {
    if (!msg) return;
    flashSeqRef.current += 1;
    setCallout({ seq: flashSeqRef.current, text: msg, grade, tone });
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => { setCallout(null); flashTimerRef.current = null; }, 1150);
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
    cameraModeRef.current = next; setCameraMode(next); showFlash(CAM_LABELS[next], "cyan");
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
      sendWorldEvent(TOPIC, { kind: "input", sport, matchId: matchIdRef.current, userId: currentUserId, moveX: -inputRef.current.moveX, moveZ: -inputRef.current.moveZ, shot: kind, charge });
      return;
    }
    triggerRacquetShot(sim, kind, performance.now(), "player", charge);
  }, [currentUserId, sendWorldEvent, sport]);

  const fireJump = useCallback(() => {
    const sim = simRef.current;
    if (!isBadminton || inSetupRef.current || menuOpenRef.current || sim.status !== "playing") return;
    if (sim.phase === "serve") { fireShot("drive", 0); return; }
    if (sim.mode === "pvp" && hostIdRef.current !== currentUserId) {
      if (sim.opponentJumpY <= 0.12) {
        sendWorldEvent(TOPIC, { kind: "input", sport, matchId: matchIdRef.current, userId: currentUserId, moveX: -inputRef.current.moveX, moveZ: -inputRef.current.moveZ, jump: true });
      }
      return;
    }
    triggerRacquetJump(sim, "player");
  }, [currentUserId, fireShot, isBadminton, sendWorldEvent, sport]);

  const startSwingCharge = useCallback(() => {
    const sim = simRef.current;
    if (inSetupRef.current || menuOpenRef.current || sim.status !== "playing") return;
    if (sim.phase === "serve") { fireShot("drive", 0); return; }
    if (chargeStartRef.current === null) chargeStartRef.current = performance.now();
  }, [fireShot]);

  const releaseSwingCharge = useCallback(() => {
    if (chargeStartRef.current === null) return;
    const heldMs = performance.now() - chargeStartRef.current;
    chargeStartRef.current = null;
    const sim = simRef.current;
    const myJumpY = sim.mode === "pvp" && hostIdRef.current !== currentUserId ? sim.opponentJumpY : sim.playerJumpY;
    const isTap = heldMs < 120;
    const charge = isTap ? 0 : Math.min(1, (heldMs - 115) / 380);
    const isAirSpike = isBadminton && (myJumpY > 0.14 || sim.isSelfSet);
    fireShot(isAirSpike ? "smash" : "drive", isAirSpike ? (isTap ? 0.55 : Math.max(0.68, charge)) : charge);
  }, [currentUserId, fireShot, isBadminton]);

  const cancelSwingCharge = useCallback(() => { chargeStartRef.current = null; }, []);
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
  const fireBubble = useCallback(() => {
    const sim = simRef.current;
    if (!isBadminton || inSetupRef.current || menuOpenRef.current || sim.status !== "playing") return;
    if (sim.mode === "pvp" && hostIdRef.current !== currentUserId) return;
    triggerRacquetBubble(sim);
  }, [currentUserId, isBadminton]);
  const fireEmote = useCallback(() => {
    const sim = simRef.current;
    if (!isBadminton || inSetupRef.current || menuOpenRef.current || sim.status !== "playing") return;
    if (sim.mode === "pvp" && hostIdRef.current !== currentUserId) return;
    triggerRacquetEmote(sim);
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
          if (net.status === "lobby" && hId !== currentUserId) sendWorldEvent(TOPIC, { kind: "join", sport, matchId: mid, userId: currentUserId, name: currentUserName });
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
        if (d.jump === true) triggerRacquetJump(cur, "opponent");
        if (typeof d.shot === "string") triggerRacquetShot(cur, d.shot as RacquetShotKind, performance.now(), "opponent", typeof d.charge === "number" ? d.charge : 0);
      } else if (d.kind === "leave" && mid === matchIdRef.current && !inSetupRef.current && cur.mode === "pvp") {
        cur.status = "lobby"; cur.callout = "Opponent left · waiting..."; showFlash("Opponent left", "rose"); syncHud();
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
        const heldMs = chargeStartRef.current !== null && sim.phase === "rally" ? nowMs - chargeStartRef.current : 0;
        const charging = heldMs <= 115 ? 0 : Math.min(1, (heldMs - 115) / 380);
        inputRef.current.charging = charging;
        inputRef.current.aimX = hasMouseAimRef.current ? pointerAimXRef.current : inputRef.current.moveX;
        inputRef.current.aimZ = hasMouseAimRef.current ? pointerAimYRef.current : inputRef.current.moveZ;
        if (charging > 0.28) playRacquetSfx(sport, "charge", charging * 100);
        if (isHost && !menuOpenRef.current) stepRacquetMatch(sim, inputRef.current, dt, nowMs);
        scratchRef.current ??= snapshotRacquetFrame(sim, undefined, persp, cameraModeRef.current);
        onFrameUpdate?.(snapshotRacquetFrame(sim, scratchRef.current, persp, cameraModeRef.current));
        if (sim.cueSeq !== lastCueRef.current) {
          lastCueRef.current = sim.cueSeq;
          const glam = !isBadminton && isMaleAvatar;
          const ownPoint = isHost ? sim.lastCue === "point_player" : sim.lastCue === "point_opponent";
          const oppPoint = isHost ? sim.lastCue === "point_opponent" : sim.lastCue === "point_player";
          const grade = sim.timingGrade;
          if (sim.lastCue === "kitchen_fault") { playRacquetSfx(sport, "fault"); triggerWorldHaptic("bump"); showFlash(glam ? "Kitchen fault, mare! Dink muna!" : "Kitchen fault!", "rose"); }
          else if (sim.lastCue === "wall_bounce") { playRacquetSfx(sport, "wall", sim.tension); triggerWorldHaptic("tap"); showFlash(sim.callout || "WALL BANK!", "cyan"); }
          else if (sim.lastCue === "bounce") playRacquetSfx(sport, "bounce");
          else if (sim.lastCue === "jump") { playRacquetSfx(sport, "jump"); triggerWorldHaptic("tap"); if (sim.callout) showFlash(sim.callout, "gold"); }
          else if (sim.lastCue === "set") { playRacquetSfx(sport, "set", sim.tension); triggerWorldHaptic("tap"); showFlash(sim.callout || "SET UP!", "gold"); }
          else if (sim.lastCue === "spike") { playRacquetSfx(sport, "spike", sim.tension); triggerWorldHaptic("heavy"); showFlash(sim.callout || "PERFECT SPIKE!", "gold", grade); }
          else if (sim.lastCue === "popup") { playRacquetSfx(sport, "set", sim.tension); showFlash(sim.callout || "POP-UP!", "gold"); }
          else if (sim.lastCue === "dash") { playRacquetSfx(sport, "dash"); triggerWorldHaptic("tap"); if (sim.callout === "AIR DASH!" || sim.callout === "DIVE SAVE!") showFlash(sim.callout, "cyan"); }
          else if (sim.lastCue === "spirit") {
            const spCue = sim.spiritArmed ? "spirit" : sim.lastSpiritUsed === "curve" ? "zephyr" : sim.lastSpiritUsed === "frost" ? "frost" : sim.lastSpiritUsed === "slam" ? "thunder" : "spirit";
            playRacquetSfx(sport, spCue, sim.tension); triggerWorldHaptic("heavy");
            showFlash(sim.callout, sim.lastSpiritUsed === "frost" ? "frost" : sim.lastSpiritUsed === "curve" ? "cyan" : "gold", sim.spiritArmed ? "none" : grade);
          } else if (sim.lastCue === "awaken") { playRacquetSfx(sport, "awaken", sim.tension); triggerWorldHaptic("heavy"); showFlash(sim.callout || "AWAKENED OVERDRIVE!", "gold"); }
          else if (sim.lastCue === "bubble") { playRacquetSfx(sport, sim.callout === "BUBBLE SAVE!" ? "set" : "spirit", sim.tension); triggerWorldHaptic("tap"); showFlash(sim.callout || "BUBBLE GUARD!", "cyan"); }
          else if (sim.lastCue === "emote") { triggerWorldHaptic("tap"); showFlash(sim.callout || "COURT FLEX!", "gold"); }
          else if (sim.lastCue === "smash") { playRacquetSfx(sport, isBadminton && sim.playerJumpY > 0.14 ? "spike" : "smash", sim.tension); triggerWorldHaptic("heavy"); showFlash(glam ? "Pak! Put-away smash!" : sim.callout || "SMASH!", "rose", grade); }
          else if (sim.lastCue === "drop") { playRacquetSfx(sport, "drop", sim.tension); triggerWorldHaptic("tap"); if (glam) showFlash(GLAM_DINK[sim.cueSeq % GLAM_DINK.length]!, "emerald"); else if (sim.callout) showFlash(sim.callout, "emerald", grade); }
          else if (sim.lastCue === "serve") { playRacquetSfx(sport, "serve"); if (glam) showFlash(GLAM_SERVE[sim.cueSeq % GLAM_SERVE.length]!, "cyan"); }
          else if (sim.lastCue === "drive" || sim.lastCue === "lob") { playRacquetSfx(sport, grade === "perfect" ? "perfect" : sim.lastCue, sim.tension); triggerWorldHaptic("tap"); if (grade === "perfect") showFlash(sim.callout || "PERFECT!", "emerald", grade); }
          else if (ownPoint) { playRacquetSfx(sport, "point-win"); triggerWorldHaptic("swish"); showFlash(glam ? GLAM_WIN[sim.cueSeq % GLAM_WIN.length]! : sim.callout, "emerald"); }
          else if (oppPoint || sim.lastCue === "net") { playRacquetSfx(sport, sim.lastCue === "net" ? "fault" : "point-lose"); showFlash(sim.callout, "rose"); }
        }
        if (sim.status === "finished" && reportedRef.current !== matchIdRef.current) {
          reportedRef.current = matchIdRef.current;
          if (isHost ? sim.winner === "player" : sim.winner === "opponent") {
            playGameWinFanfare("basketball");
            onComplete?.(`won ${title} (${isHost ? sim.playerScore : sim.opponentScore}-${isHost ? sim.opponentScore : sim.playerScore})`);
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
      if (k === " ") { e.preventDefault(); if (isBadminton) fireJump(); else startSwingCharge(); }
      else if (k === "f") { e.preventDefault(); startSwingCharge(); }
      else if (k === "e") { e.preventDefault(); fireShot(isBadminton && simRef.current.skillsEnabled ? "set" : "drop", 0); }
      else if (k === "j") { e.preventDefault(); fireShot("drop", 0); }
      else if (k === "k") { e.preventDefault(); fireShot("smash", 0.88); }
      else if (k === "l") { e.preventDefault(); fireShot("lob", 0); }
      else if (k === "q" || k === "shift") { e.preventDefault(); fireDash(); }
      else if (k === "c") { e.preventDefault(); cycleCamera(); }
      else if (k === "1") { e.preventDefault(); fireSpirit(); }
      else if (k === "2") { e.preventDefault(); fireAwaken(); }
      else if (k === "b") { e.preventDefault(); fireBubble(); }
      else if (k === "v") { e.preventDefault(); fireEmote(); }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ((k === "f" || (!isBadminton && k === " ")) && chargeStartRef.current !== null) { releaseSwingCharge(); return; }
      setKey(e, false);
    };
    const updatePointerAim = (clientX: number, clientY: number) => {
      hasMouseAimRef.current = true;
      pointerAimXRef.current = Math.max(-1, Math.min(1, ((clientX / Math.max(1, window.innerWidth)) * 2 - 1) * 1.18));
      pointerAimYRef.current = Math.max(-1, Math.min(1, ((clientY / Math.max(1, window.innerHeight)) * 2 - 1) * 1.24));
    };
    const onMouseDown = (e: MouseEvent) => {
      if (inSetupRef.current || menuOpenRef.current || simRef.current.status !== "playing" || isInteractiveTarget(e.target)) return;
      updatePointerAim(e.clientX, e.clientY);
      if (e.button === 0) startSwingCharge();
      else if (e.button === 2) { e.preventDefault(); fireShot(isBadminton && simRef.current.skillsEnabled ? "set" : "drop", 0); }
    };
    const onMouseUp = (e: MouseEvent) => { if (e.button === 0 && chargeStartRef.current !== null) releaseSwingCharge(); };
    const onContextMenu = (e: MouseEvent) => {
      if (!inSetupRef.current && !menuOpenRef.current && simRef.current.status === "playing" && !isInteractiveTarget(e.target)) e.preventDefault();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || inSetupRef.current || menuOpenRef.current) return;
      updatePointerAim(e.clientX, e.clientY);
    };
    const onBlur = () => {
      chargeStartRef.current = null;
      keysRef.current = { up: false, down: false, left: false, right: false };
      padVecRef.current = { x: 0, z: 0 }; setPadKnob({ x: 0, z: 0 }); syncMove();
    };
    window.addEventListener("keydown", onKeyDown); window.addEventListener("keyup", onKeyUp);
    window.addEventListener("mousedown", onMouseDown); window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("contextmenu", onContextMenu); window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("mousedown", onMouseDown); window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("contextmenu", onContextMenu); window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("blur", onBlur);
    };
  }, [cycleCamera, fireAwaken, fireBubble, fireDash, fireEmote, fireJump, fireShot, fireSpirit, isBadminton, onExit, releaseSwingCharge, setPaused, startSwingCharge, syncMove]);

  function startMatch(mode: RacquetMatchMode, diff: RacquetDifficulty, spirit: BadmintonSpiritId) {
    matchIdRef.current = createMatchId(sport); hostIdRef.current = currentUserId;
    setActiveMode(mode); setOppLabel(mode === "practice" ? "DRILL" : mode === "bot" ? (setupFormat === "2v2" && isBadminton ? "2V2 AI" : diff === "pro" ? "PRO BOT" : "BOT") : "PVP");
    simRef.current = createRacquetMatch(sport, mode, diff, spirit, { format: setupFormat, skillsEnabled: setupSkillsEnabled, doublesRole: setupDoublesRole });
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
  const onPadDown = (e: ReactPointerEvent<HTMLDivElement>) => { hasMouseAimRef.current = false; e.currentTarget.setPointerCapture(e.pointerId); padPtrRef.current = e.pointerId; updatePad(e.clientX, e.clientY); };
  const onPadMove = (e: ReactPointerEvent<HTMLDivElement>) => { if (padPtrRef.current === e.pointerId) updatePad(e.clientX, e.clientY); };
  const resetPad = () => { padPtrRef.current = null; padVecRef.current = { x: 0, z: 0 }; setPadKnob({ x: 0, z: 0 }); syncMove(); };

  if (inSetup) {
    return (
      <WorldRacquetSetup
        sport={sport} title={title} uiFx={uiFx}
        setupMode={setupMode} setupDiff={setupDiff} setupSpirit={setupSpirit}
        setupFormat={setupFormat} setupDoublesRole={setupDoublesRole} setupSkillsEnabled={setupSkillsEnabled} setupCamera={cameraMode}
        pendingHostName={pendingPvp?.hostName ?? null}
        onChangeMode={setSetupMode} onChangeDiff={setSetupDiff} onChangeSpirit={setSetupSpirit}
        onChangeFormat={setSetupFormat} onChangeDoublesRole={setSetupDoublesRole}
        onToggleSkills={() => setSetupSkillsEnabled((v) => !v)} onCycleCamera={cycleCamera}
        onJoinPvp={joinPendingPvp} onStart={() => startMatch(setupMode, setupDiff, setupSpirit)} onExit={onExit}
      />
    );
  }

  return (
    <>
      <WorldRacquetHotbar
        hud={hud} activeMode={activeMode} oppLabel={oppLabel} cameraMode={cameraMode} cameraLabel={CAM_LABELS[cameraMode]}
        uiFx={uiFx} callout={callout} padRef={padRef} padKnob={padKnob}
        onCycleCamera={cycleCamera} onOpenMenu={() => setPaused(true)} onExit={onExit}
        onFireShot={fireShot} onStartCharge={startSwingCharge} onReleaseCharge={releaseSwingCharge} onCancelCharge={cancelSwingCharge}
        onFireJump={fireJump} onFireDash={fireDash} onFireSpirit={fireSpirit} onFireAwaken={fireAwaken}
        onFireBubble={fireBubble} onFireEmote={fireEmote}
        onPadDown={onPadDown} onPadMove={onPadMove} onPadReset={resetPad}
      />
      {menuOpen ? (
        <MinigameMatchMenu
          title={title} theme={sport}
          subtitle={`First to ${hud.targetScore} · ${activeMode === "bot" ? "vs Bot" : activeMode === "pvp" ? "1v1" : "Practice"}`}
          uiFx={uiFx} onResume={() => setPaused(false)}
          onChangeMode={() => { setPaused(false); inSetupRef.current = true; setInSetup(true); }}
          onExit={onExit} exitLabel="Leave Court"
        />
      ) : null}
      {hud.status !== "playing" ? (
        <div data-racquet-ui="true" className="pointer-events-none absolute right-3 bottom-3 left-3 z-30 flex justify-center pb-[env(safe-area-inset-bottom)] sm:right-4 sm:bottom-5 sm:left-4">
          <div className={cn("pointer-events-auto flex w-full max-w-md flex-wrap items-center justify-between gap-2 rounded-xl border border-white/12 bg-[#0B0E14]/90 px-3.5 py-2.5 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_12px_32px_-8px_rgba(0,0,0,0.7)] sm:flex-nowrap sm:gap-3 sm:px-4", uiFx.backdropBlur && "backdrop-blur-md")}>
            <span className="min-w-0 truncate font-mono text-xs font-semibold text-white/90">{hud.callout}</span>
            <div className="flex shrink-0 items-center gap-1.5">
              {hud.status === "lobby"
                ? <Button type="button" size="sm" onClick={() => startMatch("bot", setupDiff, setupSpirit)} className="h-8">Play vs Bot</Button>
                : <Button type="button" size="sm" onClick={() => startMatch(activeMode, setupDiff, setupSpirit)} className="h-8 gap-1.5"><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />Rematch</Button>}
              <Button type="button" size="sm" variant="outline" onClick={onExit} className="h-8 border-white/15 bg-white/8 text-white hover:bg-white/16">Exit</Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
