"use client";

import { Play, RotateCcw, Send, ShieldAlert, Trophy, Users, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { BasketballShotLaunch } from "@/lib/world/basketball/kuroko-types";
import {
  attemptHoopsSteal,
  createHoopsLobby,
  joinHoopsTeam,
  maxPlayersPerTeam,
  passHoopsBall,
  resolveHoopsShot,
  startHoopsMultiplayerMatch,
  type HoopsFormat,
  type HoopsMultiplayerState,
  type HoopsTeam,
} from "@/lib/world/basketball/multiplayer-hoops";
import { playBasketballSfx } from "@/lib/world/sfx-basketball";

const HOOPS_TOPIC = "world_hoops";
const FORMATS: readonly HoopsFormat[] = ["1v1", "2v2", "3v3"];

interface WorldBasketballMultiplayerProps {
  currentUserId: string;
  currentUserName: string;
  sendWorldEvent: (topic: string, data: Record<string, unknown>) => void;
  subscribeWorldEvent: (
    topic: string,
    handler: (data: Record<string, unknown>) => void,
  ) => () => void;
  onLaunchShot: (shot: BasketballShotLaunch) => void;
  onCallout: (text: string) => void;
  onExit: () => void;
}

export function WorldBasketballMultiplayer({
  currentUserId,
  currentUserName,
  sendWorldEvent,
  subscribeWorldEvent,
  onLaunchShot,
  onCallout,
  onExit,
}: WorldBasketballMultiplayerProps) {
  const [game, setGame] = useState<HoopsMultiplayerState>(() =>
    createHoopsLobby(currentUserId, currentUserName, "2v2"),
  );
  const [meter, setMeter] = useState(0.5);
  const meterRef = useRef(0.5);
  const gameRef = useRef(game);
  const lastShotSeqRef = useRef(0);

  useEffect(() => {
    gameRef.current = game;
    if (game.lastShot && game.lastShot.seq !== lastShotSeqRef.current) {
      lastShotSeqRef.current = game.lastShot.seq;
      onLaunchShot(game.lastShot);
      playBasketballSfx(game.lastShot.made ? (game.lastShot.perfect ? "dunk" : "swish") : "clank");
    }
    if (game.callout) onCallout(game.callout);
  }, [game, onCallout, onLaunchShot]);

  const isHost = game.hostId === currentUserId;
  const me = game.roster.find((p) => p.id === currentUserId) ?? null;
  const holder = game.roster.find((p) => p.id === game.possessionUserId) ?? null;
  const iHaveBall = game.status === "playing" && game.possessionUserId === currentUserId;
  const iAmDefending = Boolean(
    game.status === "playing" && me && holder && me.team !== holder.team,
  );
  const teammates = me ? game.roster.filter((p) => p.team === me.team && p.id !== me.id) : [];

  const pushState = useCallback(
    (next: HoopsMultiplayerState) => {
      setGame(next);
      sendWorldEvent(HOOPS_TOPIC, { kind: "state", state: next });
    },
    [sendWorldEvent],
  );

  // Live shooting timing bar when current player holds the rock
  useEffect(() => {
    if (!iHaveBall) return;
    let raf = 0;
    const t0 = performance.now();
    function loop(now: number) {
      const v = 0.5 + Math.sin(((now - t0) / 1000) * 4.4) * 0.48;
      meterRef.current = v;
      setMeter(v);
      raf = window.requestAnimationFrame(loop);
    }
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [iHaveBall]);

  // Realtime sync over multiplexed world_hoops topic
  useEffect(() => {
    const unsub = subscribeWorldEvent(HOOPS_TOPIC, (data) => {
      const kind = data.kind;
      if (kind === "state" && data.state && typeof data.state === "object") {
        const incoming = data.state as HoopsMultiplayerState;
        setGame((prev) =>
          prev.matchId === incoming.matchId && incoming.seq < prev.seq ? prev : incoming,
        );
      } else if (kind === "request_sync") {
        if (gameRef.current.hostId === currentUserId) {
          sendWorldEvent(HOOPS_TOPIC, { kind: "state", state: gameRef.current });
        }
      } else if (kind === "join" && gameRef.current.hostId === currentUserId) {
        const next = joinHoopsTeam(
          gameRef.current,
          String(data.userId ?? ""),
          String(data.name ?? "Hooper"),
          data.team === "red" ? "red" : "blue",
        );
        pushState(next);
      } else if (kind === "action" && gameRef.current.hostId === currentUserId) {
        const actorId = String(data.actorId ?? "");
        const act = data.act;
        if (act === "pass") {
          pushState(passHoopsBall(gameRef.current, actorId, data.toId ? String(data.toId) : undefined));
        } else if (act === "steal") {
          pushState(attemptHoopsSteal(gameRef.current, actorId));
        } else if (act === "shoot") {
          const pts = data.points === 3 ? 3 : 2;
          pushState(resolveHoopsShot(gameRef.current, actorId, pts, Boolean(data.perfect)));
        }
      }
    });
    sendWorldEvent(HOOPS_TOPIC, { kind: "request_sync" });
    return unsub;
  }, [currentUserId, pushState, sendWorldEvent, subscribeWorldEvent]);

  // Host drives bots when a bot has possession in 1v1 / 2v2 / 3v3
  useEffect(() => {
    if (!isHost || game.status !== "playing") return;
    const active = game.roster.find((p) => p.id === game.possessionUserId);
    if (!active?.isBot) return;
    const id = window.setTimeout(() => {
      const cur = gameRef.current;
      const bot = cur.roster.find((p) => p.id === cur.possessionUserId);
      if (!bot?.isBot || cur.status !== "playing") return;
      const allies = cur.roster.filter((p) => p.team === bot.team && p.id !== bot.id);
      if (allies.length > 0 && Math.random() < 0.42) {
        const humanAlly = allies.find((a) => !a.isBot) ?? allies[0]!;
        pushState(passHoopsBall(cur, bot.id, humanAlly.id));
      } else {
        const pts: 2 | 3 = Math.random() < 0.35 ? 3 : 2;
        pushState(resolveHoopsShot(cur, bot.id, pts, Math.random() < 0.25));
      }
    }, 1550);
    return () => window.clearTimeout(id);
  }, [game.possessionUserId, game.roster, game.seq, game.status, isHost, pushState]);

  const handleJoin = (team: HoopsTeam) => {
    if (isHost) {
      pushState(joinHoopsTeam(gameRef.current, currentUserId, currentUserName, team));
    } else {
      sendWorldEvent(HOOPS_TOPIC, {
        kind: "join",
        userId: currentUserId,
        name: currentUserName,
        team,
      });
    }
  };

  const handleShoot = useCallback(
    (points: 2 | 3) => {
      if (!iHaveBall) return;
      const perfect = Math.abs(meterRef.current - 0.5) <= 0.14;
      if (isHost) {
        pushState(resolveHoopsShot(gameRef.current, currentUserId, points, perfect));
      } else {
        sendWorldEvent(HOOPS_TOPIC, {
          kind: "action",
          actorId: currentUserId,
          act: "shoot",
          points,
          perfect,
        });
      }
    },
    [currentUserId, iHaveBall, isHost, pushState, sendWorldEvent],
  );

  const handlePass = useCallback(() => {
    if (!iHaveBall) return;
    if (isHost) {
      pushState(passHoopsBall(gameRef.current, currentUserId));
    } else {
      sendWorldEvent(HOOPS_TOPIC, { kind: "action", actorId: currentUserId, act: "pass" });
    }
  }, [currentUserId, iHaveBall, isHost, pushState, sendWorldEvent]);

  const handleSteal = useCallback(() => {
    if (!iAmDefending) return;
    if (isHost) {
      pushState(attemptHoopsSteal(gameRef.current, currentUserId));
    } else {
      sendWorldEvent(HOOPS_TOPIC, { kind: "action", actorId: currentUserId, act: "steal" });
    }
  }, [currentUserId, iAmDefending, isHost, pushState, sendWorldEvent]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); onExit(); return; }
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (e.key === " " && iHaveBall) { e.preventDefault(); handleShoot(2); }
      else if (k === "e" && iHaveBall) { e.preventDefault(); handleShoot(3); }
      else if (k === "q" && iHaveBall) { e.preventDefault(); handlePass(); }
      else if (k === "q" && iAmDefending) { e.preventDefault(); handleSteal(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handlePass, handleShoot, handleSteal, iAmDefending, iHaveBall, onExit]);

  const cap = maxPlayersPerTeam(game.format);
  const bluePlayers = game.roster.filter((p) => p.team === "blue");
  const redPlayers = game.roster.filter((p) => p.team === "red");

  return (
    <>
      {/* Top Broadcast Full-Court Scorebug */}
      <div className="pointer-events-none absolute top-14 right-2.5 left-2.5 z-30 flex justify-center">
        <div className="pointer-events-auto w-full max-w-xl rounded-xl border border-white/15 bg-[#090D14]/92 px-3 py-2 text-white shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-xs font-black">
              <span className="rounded bg-sky-500/20 px-2 py-0.5 text-sky-400">
                BLUE {game.blueScore}
              </span>
              <span className="text-white/40">—</span>
              <span className="rounded bg-rose-500/20 px-2 py-0.5 text-rose-400">
                RED {game.redScore}
              </span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/80">
                {game.format.toUpperCase()} · TO {game.targetScore}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {holder && game.status === "playing" ? (
                <span className="hidden rounded-full bg-amber-400/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300 sm:inline">
                  BALL: {holder.name}
                </span>
              ) : null}
              <button
                type="button"
                onClick={onExit}
                aria-label="Leave basketball court"
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <p className="mt-1.5 truncate font-mono text-[10.5px] text-white/80">
            {game.callout}
          </p>
        </div>
      </div>

      {/* Bottom Interactive Dock */}
      <div className="pointer-events-none absolute right-2.5 bottom-3 left-2.5 z-30 flex justify-center">
        <div className="pointer-events-auto w-full max-w-xl rounded-xl border border-border bg-surface/96 p-3 text-foreground shadow-[var(--shadow-popover)]">
          {game.status === "lobby" ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 rounded-full bg-subtle p-0.5">
                  {FORMATS.map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      disabled={!isHost}
                      onClick={() => pushState(createHoopsLobby(currentUserId, currentUserName, fmt))}
                      className={`rounded-full px-2.5 py-1 font-mono text-[10.5px] font-bold uppercase ${
                        game.format === fmt
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground disabled:opacity-60"
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
                {isHost ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => pushState(startHoopsMultiplayerMatch(gameRef.current))}
                    className="h-8 gap-1.5"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    Tip-Off (Auto-Fill Bots)
                  </Button>
                ) : (
                  <span className="font-mono text-[10px] text-muted-foreground">
                    Host starts Tip-Off
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { team: "blue" as const, list: bluePlayers, tone: "border-sky-500/35 bg-sky-500/5" },
                    { team: "red" as const, list: redPlayers, tone: "border-rose-500/35 bg-rose-500/5" },
                  ]
                ).map(({ team, list, tone }) => (
                  <div key={team} className={`rounded-lg border p-2 ${tone}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10.5px] font-bold uppercase">
                        Team {team} ({list.length}/{cap})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleJoin(team)}
                        disabled={me?.team === team || list.length >= cap}
                        className="rounded bg-surface px-2 py-0.5 font-mono text-[10px] font-semibold hover:bg-subtle disabled:opacity-45"
                      >
                        {me?.team === team ? "Joined" : "Join"}
                      </button>
                    </div>
                    <div className="mt-1.5 space-y-0.5 text-[11px]">
                      {list.map((p) => (
                        <p key={p.id} className="truncate font-medium">
                          {p.name}
                        </p>
                      ))}
                      {list.length < cap ? (
                        <p className="text-[10px] text-muted-foreground">
                          +{cap - list.length} Bot slot{cap - list.length > 1 ? "s" : ""} if open
                        </p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : game.status === "finished" ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />
                <span>
                  Team {game.winnerTeam === "blue" ? "Blue" : "Red"} Wins {game.blueScore}–{game.redScore}!
                </span>
              </div>
              <div className="flex gap-1.5">
                {isHost ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => pushState(createHoopsLobby(currentUserId, currentUserName, game.format))}
                    className="h-8 gap-1"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Run It Back
                  </Button>
                ) : null}
                <Button type="button" size="sm" variant="outline" onClick={onExit} className="h-8">
                  Leave Court
                </Button>
              </div>
            </div>
          ) : iHaveBall ? (
            <div className="space-y-2">
              <div className="relative h-4 w-full overflow-hidden rounded-full border border-border bg-canvas">
                <div className="absolute top-0 bottom-0 left-[36%] w-[28%] bg-emerald-500/35" />
                <div
                  className="absolute top-0.5 bottom-0.5 w-2.5 -translate-x-1/2 rounded-full bg-primary"
                  style={{ left: `${meter * 100}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleShoot(2)}
                  className="h-9 font-mono text-[11px] font-bold"
                >
                  2PT / DUNK (SPC)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleShoot(3)}
                  className="h-9 font-mono text-[11px] font-bold"
                >
                  3PT ARC (E)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={teammates.length === 0}
                  onClick={handlePass}
                  className="h-9 gap-1 font-mono text-[11px] font-bold"
                >
                  <Send className="h-3 w-3" aria-hidden="true" />
                  PASS (Q)
                </Button>
              </div>
            </div>
          ) : iAmDefending ? (
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Guarding {holder?.name ?? "opponent"}...
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleSteal}
                className="h-8 gap-1.5 font-mono text-xs font-bold"
              >
                <ShieldAlert className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                SWIPE STEAL (Q)
              </Button>
            </div>
          ) : (
            <p className="text-center font-mono text-[11px] text-muted-foreground">
              {holder ? `${holder.name} has possession — watch the full-court play!` : "Live Full-Court Run"}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
