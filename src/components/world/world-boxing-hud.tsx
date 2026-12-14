"use client";

import { Bot, Flame, RotateCcw, Shield, Swords, Users, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  applyBoxingAction,
  createBoxingMatch,
  joinBoxingBlueCorner,
  startNextBoxingRound,
  stepBoxingTick,
  type BoxingCorner,
  type BoxingMatchState,
  type BoxingMoveKind,
} from "@/lib/world/games/boxing-engine";
import { playGymCueSfx } from "@/lib/world/sfx";
import type { GymWorkoutLiveState } from "@/lib/world/types";

const BOXING_TOPIC = "moby_boxing";

interface WorldBoxingHudProps {
  currentUserId: string;
  currentUserName: string;
  sendWorldEvent: (topic: string, data: Record<string, unknown>) => void;
  subscribeWorldEvent: (
    topic: string,
    handler: (data: Record<string, unknown>) => void,
  ) => () => void;
  onPoseUpdate: (pose: GymWorkoutLiveState) => void;
  onComplete: (summary: string) => void;
  onExit: () => void;
}

export function WorldBoxingHud({
  currentUserId,
  currentUserName,
  sendWorldEvent,
  subscribeWorldEvent,
  onPoseUpdate,
  onComplete,
  onExit,
}: WorldBoxingHudProps) {
  const [match, setMatch] = useState<BoxingMatchState>(() =>
    createBoxingMatch({ hostId: currentUserId, hostName: currentUserName, mode: "bot" }),
  );
  const matchRef = useRef(match);
  const impactSeqRef = useRef(0);
  const reportedRef = useRef<string | null>(null);

  useEffect(() => {
    matchRef.current = match;
    if (match.status === "match_over" && reportedRef.current !== `${match.matchId}-${match.seq}`) {
      reportedRef.current = `${match.matchId}-${match.seq}`;
      const winName = match.winnerCorner === "red" ? match.red.name : match.blue.name;
      onComplete(`won a Moby Gym Boxing bout (${winName} ${match.red.roundsWon}-${match.blue.roundsWon})`);
    }
  }, [match, onComplete]);

  const myCorner: BoxingCorner | null =
    match.red.id === currentUserId
      ? "red"
      : match.blue.id === currentUserId
        ? "blue"
        : null;

  const isHost = match.hostId === currentUserId;

  const broadcastState = useCallback(
    (next: BoxingMatchState) => {
      if (next.mode === "pvp") {
        sendWorldEvent(BOXING_TOPIC, { kind: "state", state: next });
      }
    },
    [sendWorldEvent],
  );

  // Sync PvP boxing events across Moby Gym players
  useEffect(() => {
    const unsub = subscribeWorldEvent(BOXING_TOPIC, (data) => {
      const kind = data.kind;
      if (kind === "state" && data.state && typeof data.state === "object") {
        const incoming = data.state as BoxingMatchState;
        setMatch((prev) => {
          if (incoming.mode !== "pvp") return prev;
          if (prev.mode === "pvp" && prev.matchId === incoming.matchId && incoming.seq < prev.seq) {
            return prev;
          }
          return incoming;
        });
      } else if (kind === "request_sync") {
        const cur = matchRef.current;
        if (cur.mode === "pvp" && cur.hostId === currentUserId) {
          sendWorldEvent(BOXING_TOPIC, { kind: "state", state: cur });
        }
      } else if (kind === "join") {
        const uid = String(data.userId ?? "");
        const name = String(data.name ?? "Fighter");
        const cur = matchRef.current;
        if (cur.mode === "pvp" && cur.hostId === currentUserId && cur.status === "lobby") {
          const next = joinBoxingBlueCorner(cur, uid, name);
          setMatch(next);
          sendWorldEvent(BOXING_TOPIC, { kind: "state", state: next });
          playGymCueSfx("perfect");
        }
      } else if (kind === "move") {
        const cur = matchRef.current;
        if (cur.mode === "pvp" && cur.hostId === currentUserId && cur.status === "fighting") {
          const corner = data.corner === "blue" ? "blue" : "red";
          const move = data.move as BoxingMoveKind;
          const guardActive = data.guardActive !== false;
          const next = applyBoxingAction(cur, corner, move, performance.now(), guardActive);
          setMatch(next);
          sendWorldEvent(BOXING_TOPIC, { kind: "state", state: next });
        }
      }
    });
    return unsub;
  }, [currentUserId, sendWorldEvent, subscribeWorldEvent]);

  const emitPose = useCallback(
    (move: BoxingMoveKind) => {
      impactSeqRef.current += 1;
      onPoseUpdate({
        kind: "boxing-bag",
        phase: move === "hook" ? 0.95 : move === "cross" ? 0.72 : move === "jab" ? 0.5 : 0.15,
        intensity: move === "hook" ? 1 : move === "block" ? 0.25 : 0.75,
        side: move === "jab" ? -1 : move === "cross" || move === "hook" ? 1 : 0,
        impactSeq: impactSeqRef.current,
        trackProgress: 0,
      });
    },
    [onPoseUpdate],
  );

  const performMove = useCallback(
    (move: BoxingMoveKind, guardActive = true) => {
      const cur = matchRef.current;
      if (cur.status !== "fighting") return;
      const corner: BoxingCorner | null =
        cur.red.id === currentUserId ? "red" : cur.blue.id === currentUserId ? "blue" : null;
      if (!corner) return;

      emitPose(move);
      if (move === "hook") playGymCueSfx("perfect");
      else if (move === "jab" || move === "cross") playGymCueSfx("punch");

      if (cur.mode === "pvp" && !isHost) {
        sendWorldEvent(BOXING_TOPIC, { kind: "move", corner, move, guardActive });
        return;
      }
      const next = applyBoxingAction(cur, corner, move, performance.now(), guardActive);
      setMatch(next);
      broadcastState(next);
    },
    [broadcastState, currentUserId, emitPose, isHost, sendWorldEvent],
  );

  // Simulation tick (host runs round clock, stamina regen & Bot AI)
  useEffect(() => {
    if (match.status !== "fighting") return;
    if (match.mode === "pvp" && !isHost) return;
    let lastMs = performance.now();
    let syncAcc = 0;
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastMs) / 1000);
      lastMs = now;
      const prev = matchRef.current;
      const next = stepBoxingTick(prev, dt, now);
      if (next !== prev) {
        setMatch(next);
        syncAcc += dt;
        if (next.mode === "pvp" && (syncAcc >= 0.35 || next.status !== prev.status)) {
          syncAcc = 0;
          sendWorldEvent(BOXING_TOPIC, { kind: "state", state: next });
        }
      }
    }, 65);
    return () => window.clearInterval(id);
  }, [isHost, match.mode, match.status, sendWorldEvent]);

  // Keyboard controls: J/1 Jab, K/2 Cross, L/3 Hook, S Hold Guard, W Slip, Escape Exit
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onExit();
        return;
      }
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === "j" || k === "1") { e.preventDefault(); performMove("jab"); }
      else if (k === "k" || k === "2") { e.preventDefault(); performMove("cross"); }
      else if (k === "l" || k === "3" || e.key === " ") { e.preventDefault(); performMove("hook"); }
      else if (k === "w" || k === "arrowup") { e.preventDefault(); performMove("dodge"); }
      else if (k === "s" || k === "arrowdown") { e.preventDefault(); performMove("block", true); }
    }
    function onKeyUp(e: KeyboardEvent) {
      const k = e.key.toLowerCase();
      if (k === "s" || k === "arrowdown") performMove("block", false);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [onExit, performMove]);

  function switchMode(nextMode: "bot" | "pvp") {
    const fresh = createBoxingMatch({
      hostId: currentUserId,
      hostName: currentUserName,
      mode: nextMode,
    });
    setMatch(fresh);
    if (nextMode === "pvp") {
      sendWorldEvent(BOXING_TOPIC, { kind: "request_sync" });
      sendWorldEvent(BOXING_TOPIC, { kind: "state", state: fresh });
    }
  }

  function handleJoinBlue() {
    if (match.mode !== "pvp" || match.status !== "lobby") return;
    if (isHost) return;
    sendWorldEvent(BOXING_TOPIC, {
      kind: "join",
      userId: currentUserId,
      name: currentUserName,
    });
  }

  function handleNextRound() {
    const next = startNextBoxingRound(matchRef.current);
    setMatch(next);
    broadcastState(next);
    playGymCueSfx("perfect");
  }

  return (
    <>
      {/* Top Broadcast Fighter HUD */}
      <div className="pointer-events-none absolute top-14 right-2.5 left-2.5 z-30 flex justify-center">
        <div className="pointer-events-auto w-full max-w-xl rounded-xl border border-border bg-surface/95 p-2.5 text-foreground shadow-[var(--shadow-popover)] backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 rounded-full bg-subtle p-0.5">
              <button
                type="button"
                onClick={() => switchMode("bot")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold ${
                  match.mode === "bot"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Bot className="h-3 w-3" aria-hidden="true" />
                vs Bot
              </button>
              <button
                type="button"
                onClick={() => switchMode("pvp")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold ${
                  match.mode === "pvp"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Users className="h-3 w-3" aria-hidden="true" />
                1v1 Online
              </button>
            </div>
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold">
              <span className="rounded bg-subtle px-1.5 py-0.5 text-primary">
                R{match.round}
              </span>
              <span className="tabular-nums">{Math.ceil(match.roundTimeLeftSec)}s</span>
            </div>
            <button
              type="button"
              onClick={onExit}
              aria-label="Leave boxing ring"
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2.5">
            {(
              [
                { corner: "red", fighter: match.red, bar: "bg-rose-500", text: "text-rose-500" },
                { corner: "blue", fighter: match.blue, bar: "bg-sky-500", text: "text-sky-500" },
              ] as const
            ).map(({ corner, fighter, bar, text }) => (
              <div key={corner} className="space-y-1">
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className={`truncate font-semibold ${text}`}>
                    {fighter.name}
                    {fighter.guarding ? " [GUARD]" : ""}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] font-bold tabular-nums">
                    {fighter.roundsWon}/2 · {Math.ceil(fighter.hp)} HP
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-subtle">
                  <div
                    className={`h-full transition-all duration-100 ${bar}`}
                    style={{ width: `${Math.max(0, fighter.hp)}%` }}
                  />
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                  <div
                    className="h-full bg-amber-400 transition-all duration-100"
                    style={{ width: `${Math.max(0, fighter.stamina)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="mt-2 truncate rounded-md bg-subtle/80 px-2.5 py-1 text-center font-mono text-[10.5px] font-semibold text-foreground">
            {match.callout}
          </p>
        </div>
      </div>

      {/* Bottom Ring Controls */}
      <div className="pointer-events-none absolute right-2.5 bottom-3 left-2.5 z-30 flex justify-center">
        <div className="pointer-events-auto w-full max-w-lg rounded-xl border border-border bg-surface/96 p-2.5 text-foreground shadow-[var(--shadow-popover)]">
          {match.status === "lobby" ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs">
                <p className="font-semibold">Open 1v1 Ring Challenge</p>
                <p className="text-[11px] text-muted-foreground">
                  {myCorner === "red"
                    ? "Waiting for a teammate to step into the Blue Corner..."
                    : `${match.red.name} is waiting in the Red Corner!`}
                </p>
              </div>
              {myCorner !== "red" ? (
                <Button type="button" size="sm" onClick={handleJoinBlue} className="h-8 gap-1.5">
                  <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                  Step Into Ring
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => switchMode("bot")}
                  className="h-8"
                >
                  Spar Bot Instead
                </Button>
              )}
            </div>
          ) : match.status === "round_over" || match.status === "match_over" ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Flame className="h-4 w-4 text-amber-500" aria-hidden="true" />
                <span>{match.callout}</span>
              </div>
              <div className="flex gap-1.5">
                {isHost || match.mode === "bot" ? (
                  <Button type="button" size="sm" onClick={handleNextRound} className="h-8 gap-1">
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    {match.status === "match_over" ? "Rematch" : "Next Round"}
                  </Button>
                ) : null}
                <Button type="button" size="sm" variant="outline" onClick={onExit} className="h-8">
                  Exit Ring
                </Button>
              </div>
            </div>
          ) : myCorner ? (
            <div className="grid grid-cols-5 gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onPointerDown={() => performMove("jab")}
                className="h-10 flex-col gap-0 px-1 font-mono text-[10px] font-bold select-none"
              >
                <span>JAB</span>
                <span className="text-[9px] text-muted-foreground">J</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onPointerDown={() => performMove("cross")}
                className="h-10 flex-col gap-0 px-1 font-mono text-[10px] font-bold select-none"
              >
                <span>CROSS</span>
                <span className="text-[9px] text-muted-foreground">K</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onPointerDown={() => performMove("hook")}
                className="h-10 flex-col gap-0 px-1 font-mono text-[10px] font-bold select-none"
              >
                <span>HOOK</span>
                <span className="text-[9px] opacity-80">L / SPC</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onPointerDown={() => performMove("block", true)}
                onPointerUp={() => performMove("block", false)}
                onPointerLeave={() => performMove("block", false)}
                className="h-10 flex-col gap-0 px-1 font-mono text-[10px] font-bold select-none"
              >
                <span className="inline-flex items-center gap-0.5">
                  <Shield className="h-3 w-3" aria-hidden="true" />
                  GUARD
                </span>
                <span className="text-[9px] text-muted-foreground">Hold S</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onPointerDown={() => performMove("dodge")}
                className="h-10 flex-col gap-0 px-1 font-mono text-[10px] font-bold select-none"
              >
                <span>SLIP</span>
                <span className="text-[9px] text-muted-foreground">W</span>
              </Button>
            </div>
          ) : (
            <p className="text-center font-mono text-[11px] text-muted-foreground">
              Ringside Spectator · {match.red.name} vs {match.blue.name}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
