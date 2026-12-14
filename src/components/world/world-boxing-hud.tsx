"use client";

import { Bot, RotateCcw, Shield, Swords, Users, Wind, X, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  createBoxingSim,
  joinBoxingSimRed,
  setBoxingSimGuard,
  setBoxingSimMoveDir,
  snapshotBoxingPose,
  startNextBoxingSimRound,
  stepBoxingSim,
  triggerBoxingSimMove,
  type BoxingLivePose,
  type BoxingSimCorner,
  type BoxingSimMove,
  type BoxingSimState,
} from "@/lib/world/games/boxing-sim";
import { playGymCueSfx } from "@/lib/world/sfx";
import type { GymWorkoutLiveState, WorldAvatarStyle } from "@/lib/world/types";

const BOXING_TOPIC = "moby_boxing";
const PUNCH_BTNS = [
  { move: "jab" as const, label: "JAB", key: "J", cls: "h-13 w-13 border-amber-300/75 bg-slate-950/75 text-amber-300" },
  { move: "cross" as const, label: "CRS", key: "K", cls: "h-13 w-13 border-orange-400/75 bg-slate-950/75 text-orange-300" },
  { move: "hook" as const, label: "HOOK", key: "L", cls: "h-14 w-14 border-rose-400 bg-rose-600/85 text-white" },
] as const;

interface WorldBoxingHudProps {
  currentUserId: string;
  currentUserName: string;
  selfStyle?: WorldAvatarStyle;
  sendWorldEvent: (topic: string, data: Record<string, unknown>) => void;
  subscribeWorldEvent: (topic: string, handler: (data: Record<string, unknown>) => void) => () => void;
  onPoseUpdate: (pose: GymWorkoutLiveState) => void;
  onBoxingPoseUpdate?: (pose: BoxingLivePose | null) => void;
  onComplete: (summary: string) => void;
  onExit: () => void;
}

function FighterBar({
  corner, name, hp, special, rounds,
}: {
  corner: BoxingSimCorner; name: string; hp: number; special: number; rounds: number;
}) {
  const isRight = corner === "red";
  const badge = (
    <div className={`shrink-0 rounded-md border p-0.5 ${isRight ? "border-rose-400/60 bg-rose-950/90" : "border-blue-400/60 bg-blue-950/90"}`}>
      <svg viewBox="0 0 28 28" className="h-6 w-6" aria-hidden="true">
        <rect x="3" y="3" width="22" height="22" rx="5" fill={isRight ? "#B91C1C" : "#1D4ED8"} />
        <path d="M8 10h12v9a6 6 0 0 1-12 0v-9Z" fill="#0F172A" />
        <rect x="9.5" y="7" width="9" height="4" rx="2" fill="#FACC15" />
        <rect x="11" y="13.5" width="6" height="2.2" rx="1" fill="#F8FAFC" />
      </svg>
      <div className="mt-0.5 flex justify-center gap-0.5">
        {[0, 1].map((i) => (
          <span key={i} className={`h-1.5 w-1.5 rounded-full ${rounds > i ? "bg-amber-400" : "bg-white/25"}`} />
        ))}
      </div>
    </div>
  );
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1.5">
      {!isRight ? badge : null}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="relative h-5 overflow-hidden rounded-sm border border-white/20 bg-rose-600/85">
          <div className={`${isRight ? "ml-auto" : ""} h-full bg-amber-400 transition-[width] duration-75`} style={{ width: `${Math.max(0, Math.round(hp))}%` }} />
          <span className={`absolute inset-y-0 ${isRight ? "right-1.5" : "left-1.5"} flex items-center truncate font-mono text-[10px] font-black tracking-wide text-slate-950 uppercase`}>
            {name}
          </span>
        </div>
        <div className={`flex items-center gap-1 ${isRight ? "flex-row-reverse" : ""}`}>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
            <div className={`${isRight ? "ml-auto" : ""} h-full transition-[width] duration-75 ${special >= 100 ? "bg-amber-300" : "bg-cyan-400"}`} style={{ width: `${Math.round(special)}%` }} />
          </div>
          <span className="font-mono text-[8.5px] font-bold tracking-wider text-cyan-300">SPECIAL</span>
        </div>
      </div>
      {isRight ? badge : null}
    </div>
  );
}

export function WorldBoxingHud({
  currentUserId, currentUserName, selfStyle, sendWorldEvent, subscribeWorldEvent,
  onPoseUpdate, onBoxingPoseUpdate, onComplete, onExit,
}: WorldBoxingHudProps) {
  const [snap, setSnap] = useState<BoxingSimState>(() =>
    createBoxingSim({
      hostId: currentUserId, hostName: currentUserName, mode: "bot",
      hostSkinHex: selfStyle?.skinColor, hostHairHex: selfStyle?.hairColor,
    }),
  );
  const simRef = useRef<BoxingSimState>(snap);
  const [flashBadge, setFlashBadge] = useState<string | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const lastImpactSeqRef = useRef(0);
  const lastCalloutSeqRef = useRef(snap.calloutSeq);
  const reportedRef = useRef<string | null>(null);
  const padRef = useRef<HTMLDivElement | null>(null);
  const padPointerRef = useRef<number | null>(null);
  const heldKeysRef = useRef({ left: false, right: false });

  const syncHudNow = useCallback(() => setSnap(simRef.current), []);

  const showFlash = useCallback((text: string) => {
    setFlashBadge(text);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => { setFlashBadge(null); flashTimerRef.current = null; }, 950);
  }, []);

  const broadcastState = useCallback(
    (s: BoxingSimState) => { if (s.mode === "pvp") sendWorldEvent(BOXING_TOPIC, { kind: "state", state: s }); },
    [sendWorldEvent],
  );

  useEffect(() => {
    return subscribeWorldEvent(BOXING_TOPIC, (data) => {
      const cur = simRef.current;
      if (data.kind === "state" && data.state && typeof data.state === "object") {
        const inc = data.state as BoxingSimState;
        if (inc.mode !== "pvp" || (cur.mode === "pvp" && cur.matchId === inc.matchId && inc.seq < cur.seq)) return;
        simRef.current = inc;
        syncHudNow();
      } else if (data.kind === "request_sync" && cur.mode === "pvp" && cur.hostId === currentUserId) {
        sendWorldEvent(BOXING_TOPIC, { kind: "state", state: cur });
      } else if (data.kind === "join" && cur.mode === "pvp" && cur.hostId === currentUserId) {
        const next = joinBoxingSimRed(
          cur, String(data.userId ?? ""), String(data.name ?? "Fighter"),
          typeof data.skinHex === "string" ? data.skinHex : undefined,
          typeof data.hairHex === "string" ? data.hairHex : undefined,
        );
        if (next !== cur) { simRef.current = next; broadcastState(next); playGymCueSfx("perfect"); syncHudNow(); }
      } else if (data.kind === "move" && cur.mode === "pvp" && cur.hostId === currentUserId) {
        const corner: BoxingSimCorner = data.corner === "red" ? "red" : "blue";
        const move = data.move as BoxingSimMove;
        const next = move === "block"
          ? setBoxingSimGuard(cur, corner, data.guardActive !== false)
          : triggerBoxingSimMove(cur, corner, move);
        if (next !== cur) { simRef.current = next; broadcastState(next); syncHudNow(); }
      } else if (data.kind === "moveDir" && cur.mode === "pvp" && cur.hostId === currentUserId) {
        const corner: BoxingSimCorner = data.corner === "red" ? "red" : "blue";
        simRef.current = setBoxingSimMoveDir(cur, corner, data.dir === -1 ? -1 : data.dir === 1 ? 1 : 0);
      }
    });
  }, [broadcastState, currentUserId, sendWorldEvent, subscribeWorldEvent, syncHudNow]);

  const applyMoveDir = useCallback(
    (dir: -1 | 0 | 1) => {
      const cur = simRef.current;
      const corner: BoxingSimCorner | null = cur.blue.id === currentUserId ? "blue" : cur.red.id === currentUserId ? "red" : null;
      if (!corner) return;
      simRef.current = setBoxingSimMoveDir(cur, corner, dir);
      if (cur.mode === "pvp" && cur.hostId !== currentUserId) sendWorldEvent(BOXING_TOPIC, { kind: "moveDir", corner, dir });
      setSnap(simRef.current);
    },
    [currentUserId, sendWorldEvent],
  );

  const performMove = useCallback(
    (move: BoxingSimMove, guardActive = true) => {
      const cur = simRef.current;
      if (cur.status !== "fighting") return;
      const corner: BoxingSimCorner | null = cur.blue.id === currentUserId ? "blue" : cur.red.id === currentUserId ? "red" : null;
      if (!corner) return;
      const mine = corner === "blue" ? cur.blue : cur.red;
      const resolved: BoxingSimMove = move === "special" && mine.special < 100 ? "hook" : move;
      if (resolved === "dodge") playGymCueSfx("step");

      if (cur.mode === "pvp" && cur.hostId !== currentUserId) {
        sendWorldEvent(BOXING_TOPIC, { kind: "move", corner, move: resolved, guardActive });
        return;
      }
      const next = resolved === "block"
        ? setBoxingSimGuard(cur, corner, guardActive)
        : triggerBoxingSimMove(cur, corner, resolved);
      if (next !== cur) { simRef.current = next; broadcastState(next); syncHudNow(); }
    },
    [broadcastState, currentUserId, sendWorldEvent, syncHudNow],
  );

  // Continuous 60fps Stick N Move simulation loop streaming directly to 3D Ring Boxers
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
      const isHostOrBot = prev.mode === "bot" || prev.hostId === currentUserId;
      const next = isHostOrBot ? stepBoxingSim(prev, dt) : prev;
      simRef.current = next;
      onBoxingPoseUpdate?.(snapshotBoxingPose(next, true));

      if (next.impactSeq !== lastImpactSeqRef.current) {
        lastImpactSeqRef.current = next.impactSeq;
        playGymCueSfx(
          next.impactKind === "ko" ? "fanfare" : next.impactKind === "special" || next.impactKind === "counter" ? "perfect" : next.impactKind === "block" ? "good" : "punch",
        );
        onPoseUpdate({
          kind: "boxing-bag", phase: next.impactKind === "special" ? 1 : 0.72,
          intensity: next.impactKind === "block" ? 0.35 : 0.9,
          side: next.blue.phase === "strike" ? -1 : 1, impactSeq: next.impactSeq, trackProgress: 0,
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
        netAcc = 0; sendWorldEvent(BOXING_TOPIC, { kind: "state", state: next });
      }
      if (hudAcc >= 0.06 || next.status !== prev.status || next.seq !== prev.seq) {
        hudAcc = 0; syncHudNow();
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      onBoxingPoseUpdate?.(null);
    };
  }, [currentUserId, onBoxingPoseUpdate, onComplete, onPoseUpdate, sendWorldEvent, showFlash, syncHudNow]);

  // Keyboard: A/D/Arrows footwork, J/K/L punches, Space Special, S Guard, W Slip, Esc Exit
  useEffect(() => {
    const syncDir = () => applyMoveDir(heldKeysRef.current.left && !heldKeysRef.current.right ? -1 : heldKeysRef.current.right && !heldKeysRef.current.left ? 1 : 0);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onExit(); return; }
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

  function switchMode(nextMode: "bot" | "pvp") {
    const fresh = createBoxingSim({ hostId: currentUserId, hostName: currentUserName, mode: nextMode, hostSkinHex: selfStyle?.skinColor, hostHairHex: selfStyle?.hairColor });
    simRef.current = fresh;
    syncHudNow();
    if (nextMode === "pvp") {
      sendWorldEvent(BOXING_TOPIC, { kind: "request_sync" });
      sendWorldEvent(BOXING_TOPIC, { kind: "state", state: fresh });
    }
  }
  function handleJoinRed() {
    if (snap.mode !== "pvp" || snap.status !== "lobby" || snap.hostId === currentUserId) return;
    sendWorldEvent(BOXING_TOPIC, { kind: "join", userId: currentUserId, name: currentUserName, skinHex: selfStyle?.skinColor, hairHex: selfStyle?.hairColor });
  }
  function handleNextRound() {
    const next = startNextBoxingSimRound(simRef.current);
    simRef.current = next; broadcastState(next); playGymCueSfx("perfect"); syncHudNow();
  }
  function updatePadFromClientX(clientX: number) {
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect) return;
    const rel = clientX - (rect.left + rect.width * 0.5);
    applyMoveDir(rel < -6 ? -1 : rel > 6 ? 1 : 0);
  }

  const myCorner: BoxingSimCorner | null = snap.blue.id === currentUserId ? "blue" : snap.red.id === currentUserId ? "red" : null;
  const mine = myCorner === "red" ? snap.red : snap.blue;
  const isHost = snap.hostId === currentUserId;
  const specialReady = mine.special >= 100;

  return (
    <>
      {/* Top Broadcast Stick N Move Fighter Bars */}
      <div className="pointer-events-none absolute top-3 right-2.5 left-2.5 z-30 flex justify-center">
        <div className="pointer-events-auto flex w-full max-w-2xl items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/85 px-2 py-1.5 text-white shadow-[var(--shadow-popover)] backdrop-blur-md">
          <FighterBar corner="blue" name={snap.blue.name} hp={snap.blue.hp} special={snap.blue.special} rounds={snap.blue.roundsWon} />
          <div className="flex shrink-0 flex-col items-center gap-1 px-1">
            <div className="flex items-center gap-1">
              <span className="rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-[10px] font-black text-amber-300">R{snap.round}</span>
              <span className="w-6 text-center font-mono text-xs font-black tabular-nums">{Math.ceil(snap.roundTimeLeftSec)}</span>
              <button type="button" onClick={onExit} aria-label="Leave boxing ring" className="inline-flex h-5 w-5 items-center justify-center rounded bg-white/10 text-white/80 hover:bg-white/20 hover:text-white">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="inline-flex rounded-full bg-white/10 p-0.5">
              {(["bot", "pvp"] as const).map((m) => (
                <button
                  key={m} type="button" onClick={() => switchMode(m)}
                  className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold ${snap.mode === m ? "bg-amber-400 text-slate-950" : "text-white/75 hover:text-white"}`}
                >
                  {m === "bot" ? <Bot className="h-2.5 w-2.5" aria-hidden="true" /> : <Users className="h-2.5 w-2.5" aria-hidden="true" />}
                  {m === "bot" ? "Bot" : "1v1"}
                </button>
              ))}
            </div>
          </div>
          <FighterBar corner="red" name={snap.red.name} hp={snap.red.hp} special={snap.red.special} rounds={snap.red.roundsWon} />
        </div>
      </div>

      {/* Floating Bold Yellow Combo Badge + Brief 1s Impact Flash */}
      {mine.combo >= 2 && snap.status === "fighting" ? (
        <div className="pointer-events-none absolute top-32 left-4 z-30 select-none">
          <p className="font-mono text-2xl font-black italic tracking-tight text-amber-300 drop-shadow-[0_2px_0_rgba(0,0,0,0.9)]">
            {mine.combo} <span className="text-base">HITS</span>
          </p>
        </div>
      ) : null}
      {flashBadge ? (
        <div className="pointer-events-none absolute top-32 right-0 left-0 z-30 flex justify-center select-none">
          <span className="rounded-full border border-amber-300/60 bg-slate-950/80 px-3.5 py-1 font-mono text-sm font-black italic tracking-wider text-amber-300 shadow-lg">
            {flashBadge}
          </span>
        </div>
      ) : null}

      {/* Lobby / Round Over / Match Over Strip OR Active Stick N Move Arcade Controls */}
      {snap.status !== "fighting" ? (
        <div className="pointer-events-none absolute right-3 bottom-5 left-3 z-30 flex justify-center">
          <div className="pointer-events-auto flex w-full max-w-md flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-slate-950/90 px-3.5 py-2.5 text-white shadow-[var(--shadow-popover)] backdrop-blur-md">
            <span className="font-mono text-xs font-bold text-amber-300">{snap.callout}</span>
            <div className="flex items-center gap-1.5">
              {snap.status === "lobby" ? (
                myCorner !== "blue" ? (
                  <Button type="button" size="sm" onClick={handleJoinRed} className="h-8 gap-1.5">
                    <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                    Step Into Ring
                  </Button>
                ) : (
                  <Button type="button" size="sm" variant="outline" onClick={() => switchMode("bot")} className="h-8 border-white/25 bg-white/10 text-white hover:bg-white/20">
                    Spar Bot
                  </Button>
                )
              ) : (
                <>
                  {isHost || snap.mode === "bot" ? (
                    <Button type="button" size="sm" onClick={handleNextRound} className="h-8 gap-1">
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      {snap.status === "match_over" ? "Rematch" : "Next Round"}
                    </Button>
                  ) : null}
                  <Button type="button" size="sm" variant="outline" onClick={onExit} className="h-8 border-white/25 bg-white/10 text-white hover:bg-white/20">
                    Exit Ring
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : myCorner ? (
        <>
          {/* Bottom-Left Circular L | R Tactile Footwork Pad */}
          <div className="pointer-events-none absolute bottom-4 left-4 z-30 select-none">
            <div
              ref={padRef} role="group" aria-label="Footwork Left and Right" style={{ touchAction: "none" }}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); padPointerRef.current = e.pointerId; updatePadFromClientX(e.clientX); }}
              onPointerMove={(e) => { if (padPointerRef.current === e.pointerId) updatePadFromClientX(e.clientX); }}
              onPointerUp={(e) => { if (padPointerRef.current === e.pointerId) { padPointerRef.current = null; applyMoveDir(0); } }}
              onPointerCancel={() => { padPointerRef.current = null; applyMoveDir(0); }}
              className="pointer-events-auto relative grid h-28 w-28 grid-cols-2 overflow-hidden rounded-full border-2 border-white/35 bg-slate-950/60 shadow-lg backdrop-blur-sm"
            >
              <div className={`flex items-center justify-center border-r border-white/25 font-mono text-xl font-black transition-colors ${mine.moveDir === -1 ? "bg-amber-400/35 text-amber-200" : "text-white/80"}`}>L</div>
              <div className={`flex items-center justify-center font-mono text-xl font-black transition-colors ${mine.moveDir === 1 ? "bg-amber-400/35 text-amber-200" : "text-white/80"}`}>R</div>
              <span className="pointer-events-none absolute right-0 bottom-1.5 left-0 text-center font-mono text-[8.5px] font-bold text-white/60">A / D</span>
            </div>
          </div>

          {/* Bottom-Right Circular Arcade Punch / Guard / Slip / Special Cluster */}
          <div className="pointer-events-none absolute right-4 bottom-4 z-30 flex flex-col items-end gap-2 select-none">
            <div className="pointer-events-auto flex items-center gap-2">
              <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={() => performMove("dodge")} className="flex h-12 w-12 flex-col items-center justify-center rounded-full border border-white/30 bg-slate-950/70 text-white backdrop-blur-sm active:scale-95">
                <Wind className="h-4 w-4 text-sky-300" aria-hidden="true" />
                <span className="font-mono text-[8.5px] font-bold">SLIP W</span>
              </button>
              <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={() => performMove("special")} className={`flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 backdrop-blur-sm transition-transform active:scale-95 ${specialReady ? "border-amber-300 bg-amber-400 text-slate-950 shadow-[0_0_18px_rgba(250,204,21,0.7)]" : "border-white/25 bg-slate-950/70 text-white/65"}`}>
                <Zap className="h-5 w-5" aria-hidden="true" />
                <span className="font-mono text-[8px] font-black">SPC</span>
              </button>
            </div>
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button" style={{ touchAction: "manipulation" }}
                onPointerDown={() => performMove("block", true)} onPointerUp={() => performMove("block", false)}
                onPointerLeave={() => performMove("block", false)} onPointerCancel={() => performMove("block", false)}
                className={`flex h-13 w-13 flex-col items-center justify-center rounded-full border-2 backdrop-blur-sm active:scale-95 ${mine.guarding ? "border-cyan-300 bg-cyan-500/35 text-white" : "border-white/30 bg-slate-950/70 text-white"}`}
              >
                <Shield className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <span className="font-mono text-[8px] font-bold">GRD S</span>
              </button>
              {PUNCH_BTNS.map((b) => (
                <button key={b.move} type="button" style={{ touchAction: "manipulation" }} onPointerDown={() => performMove(b.move)} className={`flex flex-col items-center justify-center rounded-full border-2 backdrop-blur-sm active:scale-95 ${b.cls}`}>
                  <span className="font-mono text-[10px] font-black">{b.label}</span>
                  <span className="font-mono text-[8.5px] opacity-80">{b.key}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="pointer-events-none absolute right-3 bottom-4 left-3 z-30 flex justify-center">
          <p className="rounded-full border border-white/15 bg-slate-950/80 px-3 py-1 font-mono text-[11px] text-white/80">
            Ringside · {snap.blue.name} vs {snap.red.name}
          </p>
        </div>
      )}
    </>
  );
}
