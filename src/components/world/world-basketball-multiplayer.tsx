"use client";

import { Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  formatCourtClock,
  FullCourtControlsOverlay,
  FullCourtScorebug,
} from "@/components/world/world-basketball-fullcourt-hud";
import { MinigameMatchMenu } from "@/components/world/world-minigame-pause";
import { BasketballWinHero } from "@/components/world/world-win-celebration";
import { applyFullCourtSync, createFullCourtMatch, handoffFullCourtPlayerToBot, packFullCourtSync, snapshotFullCourtFrame, stepFullCourtClientVisuals, stepFullCourtMatch } from "@/lib/world/basketball/fullcourt-sim";
import type { FullCourtFormat, FullCourtInput, FullCourtLiveFrame, FullCourtPackedSync, FullCourtRosterSpec, FullCourtTeam } from "@/lib/world/basketball/fullcourt-types";
import type { BasketballShotLaunch } from "@/lib/world/basketball/kuroko-types";
import { consumeFullCourtLatchedInputs, createMatchId, latchFullCourtInput, pickNextHumanHost, shouldAdoptRemoteLobby } from "@/lib/world/games/multiplayer-sync";
import { getWorldUiFxProfile, type WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { playGameWinFanfare } from "@/lib/world/sfx";
import { playBasketballSfx } from "@/lib/world/sfx-basketball";
import { cn } from "@/lib/utils";

export { formatCourtClock, FullCourtControlsOverlay, FullCourtScorebug };

const DEFAULT_UI_FX = getWorldUiFxProfile("balanced");

const HOOPS_TOPIC = "world_hoops";
const FORMATS: readonly FullCourtFormat[] = ["1v1", "2v2", "3v3", "5v5"];

interface LobbyState {
  matchId: string; hostId: string; format: FullCourtFormat;
  status: "lobby" | "playing"; roster: FullCourtRosterSpec[]; seq: number;
}

interface WorldBasketballMultiplayerProps {
  currentUserId: string; currentUserName: string;
  initialFormat?: FullCourtFormat;
  uiFx?: WorldUiFxProfile;
  sendWorldEvent: (topic: string, data: Record<string, unknown>) => void;
  subscribeWorldEvent: (topic: string, handler: (data: Record<string, unknown>) => void) => () => void;
  onLaunchShot: (shot: BasketballShotLaunch) => void;
  onFullCourtFrame?: (frame: FullCourtLiveFrame | null) => void;
  onCallout: (text: string) => void; onExit: () => void; onOpenSetup?: () => void; onOpenTutorial?: () => void;
}

export function WorldBasketballMultiplayer({
  currentUserId, currentUserName, initialFormat = "2v2", uiFx = DEFAULT_UI_FX,
  sendWorldEvent, subscribeWorldEvent,
  onFullCourtFrame, onCallout, onExit, onOpenSetup, onOpenTutorial,
}: WorldBasketballMultiplayerProps) {
  const [lobby, setLobby] = useState<LobbyState>(() => ({
    matchId: createMatchId("fc"), hostId: currentUserId, format: initialFormat, status: "lobby",
    roster: [{ id: currentUserId, name: currentUserName, team: "blue", isBot: false, jersey: 15 }], seq: 1,
  }));
  const lobbyRef = useRef(lobby);
  const [initialSim] = useState(() => createFullCourtMatch(initialFormat, "online", currentUserId, currentUserName));
  const simRef = useRef(initialSim);
  const [frame, setFrame] = useState<FullCourtLiveFrame>(() => snapshotFullCourtFrame(initialSim));
  const remoteInputsRef = useRef<Record<string, FullCourtInput>>({});
  const keysRef = useRef<Set<string>>(new Set());
  const stickRef = useRef({ mx: 0, mz: 0 });
  const btnRef = useRef({ shoot: false, drive: false, pass: false, steal: false, block: false });
  const frameCbRef = useRef(onFullCourtFrame);
  const calloutCbRef = useRef(onCallout);

  useEffect(() => { lobbyRef.current = lobby; frameCbRef.current = onFullCourtFrame; calloutCbRef.current = onCallout; }, [lobby, onCallout, onFullCourtFrame]);
  useEffect(() => () => frameCbRef.current?.(null), []);

  const isHost = lobby.hostId === currentUserId;
  const cap = lobby.format === "5v5" ? 5 : lobby.format === "3v3" ? 3 : lobby.format === "2v2" ? 2 : 1;
  const pushLobby = useCallback((next: LobbyState) => { lobbyRef.current = next; setLobby(next); sendWorldEvent(HOOPS_TOPIC, { kind: "fc_lobby", lobby: next }); }, [sendWorldEvent]);

  const startOnlineSim = useCallback((nextLobby: LobbyState) => {
    simRef.current = createFullCourtMatch(nextLobby.format, "online", currentUserId, currentUserName, nextLobby.roster, Date.now() & 0xffffff);
    const snap = snapshotFullCourtFrame(simRef.current);
    setFrame(snap); frameCbRef.current?.(snap); playBasketballSfx("whistle");
  }, [currentUserId, currentUserName]);

  const readLocalInput = useCallback((): FullCourtInput => {
    const k = keysRef.current; let mx = stickRef.current.mx; let mz = stickRef.current.mz;
    if (k.has("a") || k.has("arrowleft")) mx -= 1; if (k.has("d") || k.has("arrowright")) mx += 1;
    if (k.has("w") || k.has("arrowup")) mz -= 1; if (k.has("s") || k.has("arrowdown")) mz += 1;
    const inp: FullCourtInput = {
      moveX: mx, moveZ: mz, drive: k.has("shift") || btnRef.current.drive, shootHeld: k.has(" ") || btnRef.current.shoot,
      passPressed: btnRef.current.pass, stealPressed: btnRef.current.steal, blockPressed: btnRef.current.block, switchPressed: false,
    };
    btnRef.current.pass = false; btnRef.current.steal = false; btnRef.current.block = false;
    return inp;
  }, []);

  useEffect(() => {
    const unsub = subscribeWorldEvent(HOOPS_TOPIC, (data) => {
      const kind = data.kind;
      if (kind === "fc_lobby" && data.lobby && typeof data.lobby === "object") {
        const inc = data.lobby as LobbyState;
        const prev = lobbyRef.current;
        const adopt = shouldAdoptRemoteLobby(
          { matchId: prev.matchId, hostId: prev.hostId, status: prev.status, seq: prev.seq, humanCount: prev.roster.filter((r) => !r.isBot).length },
          { matchId: inc.matchId, hostId: inc.hostId, status: inc.status, seq: inc.seq, humanCount: inc.roster.filter((r) => !r.isBot).length },
        );
        if (adopt) {
          lobbyRef.current = inc;
          setLobby(inc);
          if (inc.status === "playing" && (prev.status !== "playing" || prev.matchId !== inc.matchId)) startOnlineSim(inc);
        }
      } else if (kind === "fc_request_sync" && lobbyRef.current.hostId === currentUserId) {
        sendWorldEvent(HOOPS_TOPIC, { kind: "fc_lobby", lobby: lobbyRef.current });
        if (lobbyRef.current.status === "playing") {
          sendWorldEvent(HOOPS_TOPIC, { kind: "fc_sync", matchId: lobbyRef.current.matchId, sync: packFullCourtSync(simRef.current) });
        }
      } else if (kind === "fc_join" && lobbyRef.current.hostId === currentUserId) {
        const cur = lobbyRef.current; if (cur.status !== "lobby") return;
        const uid = String(data.userId ?? ""); const name = String(data.name ?? "Hooper");
        const team: FullCourtTeam = data.team === "red" ? "red" : "blue";
        const c = cur.format === "5v5" ? 5 : cur.format === "3v3" ? 3 : cur.format === "2v2" ? 2 : 1;
        if (cur.roster.filter((r) => r.team === team && r.id !== uid).length >= c) return;
        const roster = cur.roster.some((r) => r.id === uid)
          ? cur.roster.map((r) => (r.id === uid ? { ...r, team } : r))
          : [...cur.roster, { id: uid, name, team, isBot: false, jersey: 10 + cur.roster.length * 4 }];
        pushLobby({ ...cur, roster, seq: cur.seq + 1 });
      } else if (kind === "fc_leave") {
        const uid = String(data.userId ?? "");
        const cur = lobbyRef.current;
        if (!uid || (data.matchId && data.matchId !== cur.matchId)) return;
        if (cur.hostId === currentUserId) {
          delete remoteInputsRef.current[uid];
          if (cur.status === "lobby") {
            const roster = cur.roster.filter((r) => r.id !== uid);
            if (roster.length !== cur.roster.length) pushLobby({ ...cur, roster, seq: cur.seq + 1 });
          } else {
            handoffFullCourtPlayerToBot(simRef.current, uid);
          }
        } else if (uid === cur.hostId) {
          const nextHost = pickNextHumanHost(cur.roster, uid);
          if (nextHost === currentUserId) {
            const nextRoster = cur.roster.filter((r) => r.id !== uid);
            handoffFullCourtPlayerToBot(simRef.current, uid, true);
            pushLobby({ ...cur, hostId: currentUserId, roster: nextRoster, seq: cur.seq + 1 });
          }
        }
      } else if (kind === "fc_input" && lobbyRef.current.hostId === currentUserId) {
        const uid = String(data.userId ?? "");
        if (data.matchId && data.matchId !== lobbyRef.current.matchId) return;
        if (uid && data.input && typeof data.input === "object") {
          remoteInputsRef.current[uid] = latchFullCourtInput(remoteInputsRef.current[uid], data.input as FullCourtInput);
        }
      } else if (kind === "fc_sync" && lobbyRef.current.hostId !== currentUserId && data.sync && typeof data.sync === "object") {
        if (data.matchId && data.matchId !== lobbyRef.current.matchId) return;
        const prevSim = simRef.current;
        const prevScore = prevSim.blueScore + prevSim.redScore;
        const prevCalloutSeq = prevSim.callout?.seq ?? 0;
        const prevRim = prevSim.northRimSeq + prevSim.southRimSeq;
        const prevFinished = prevSim.finished;
        applyFullCourtSync(prevSim, data.sync as FullCourtPackedSync, currentUserId);
        const nextScore = prevSim.blueScore + prevSim.redScore;
        if (prevSim.finished && !prevFinished) {
          playBasketballSfx("buzzer");
          const wonOnline = (prevSim.blueScore >= prevSim.redScore ? "blue" : "red") === prevSim.localTeam;
          if (wonOnline) playGameWinFanfare("basketball");
        }
        else if (nextScore > prevScore) playBasketballSfx(prevSim.callout?.text.includes("DUNK") ? "dunk" : "swish");
        else if (prevSim.northRimSeq + prevSim.southRimSeq > prevRim) playBasketballSfx("clank");
        if (prevSim.callout && prevSim.callout.seq !== prevCalloutSeq) {
          calloutCbRef.current(prevSim.callout.text);
          if (prevSim.callout.text.includes("BLOCK")) playBasketballSfx("block");
          else if (prevSim.callout.text.includes("STEAL")) playBasketballSfx("steal");
          else if (prevSim.callout.text.includes("ANKLE")) playBasketballSfx("ankle-break");
          else if (prevSim.callout.text.includes("QUARTER") || prevSim.callout.text.includes("CLOCK")) playBasketballSfx("whistle");
        }
        const snap = snapshotFullCourtFrame(prevSim);
        frameCbRef.current?.(snap);
        if (prevSim.finished && !prevFinished) setFrame(snap);
      }
    });
    sendWorldEvent(HOOPS_TOPIC, { kind: "fc_request_sync" });
    return () => {
      unsub();
      sendWorldEvent(HOOPS_TOPIC, { kind: "fc_leave", matchId: lobbyRef.current.matchId, userId: currentUserId });
    };
  }, [currentUserId, pushLobby, sendWorldEvent, startOnlineSim, subscribeWorldEvent]);

  useEffect(() => {
    if (lobby.status !== "playing") return;
    let raf = 0; let lastMs = performance.now(); let syncAcc = 0; let uiAcc = 0; let lastCalloutSeq = 0; let finishSent = false;
    function tick(now: number) {
      const dt = Math.min(0.05, (now - lastMs) / 1000); lastMs = now;
      const sim = simRef.current;
      if (sim.finished) {
        if (!finishSent) {
          finishSent = true;
          const snap = snapshotFullCourtFrame(sim);
          frameCbRef.current?.(snap);
          setFrame(snap);
        }
        return;
      }
      const localInp = readLocalInput(); syncAcc += dt; uiAcc += dt;
      if (lobbyRef.current.hostId === currentUserId) {
        const res = stepFullCourtMatch(sim, dt, { ...remoteInputsRef.current, [currentUserId]: localInp });
        consumeFullCourtLatchedInputs(remoteInputsRef.current);
        if (res.sfx) playBasketballSfx(res.sfx);
        if (sim.callout && sim.callout.seq !== lastCalloutSeq) {
          lastCalloutSeq = sim.callout.seq;
          calloutCbRef.current(sim.callout.text);
        }
        const snap = snapshotFullCourtFrame(sim); frameCbRef.current?.(snap);
        if (res.finished) {
          finishSent = true;
          setFrame(snap);
          if (res.finished.winner === sim.localTeam) playGameWinFanfare("basketball");
          sendWorldEvent(HOOPS_TOPIC, { kind: "fc_sync", matchId: lobbyRef.current.matchId, sync: packFullCourtSync(sim) });
          return;
        }
        if (uiAcc >= 0.032) { uiAcc = 0; setFrame(snap); }
        if (syncAcc >= 0.055) { syncAcc = 0; sendWorldEvent(HOOPS_TOPIC, { kind: "fc_sync", matchId: lobbyRef.current.matchId, sync: packFullCourtSync(sim) }); }
      } else {
        stepFullCourtClientVisuals(sim, dt);
        const snap = snapshotFullCourtFrame(sim); frameCbRef.current?.(snap);
        if (uiAcc >= 0.04) { uiAcc = 0; setFrame(snap); }
        if (syncAcc >= 0.05 || localInp.passPressed || localInp.blockPressed || localInp.stealPressed) {
          syncAcc = 0; sendWorldEvent(HOOPS_TOPIC, { kind: "fc_input", matchId: lobbyRef.current.matchId, userId: currentUserId, input: localInp });
        }
      }
      raf = window.requestAnimationFrame(tick);
    }
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [currentUserId, lobby.status, readLocalInput, sendWorldEvent]);

  useEffect(() => {
    function onDown(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); onExit(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift", " "].includes(k)) {
        if (k === " " || k.startsWith("arrow")) e.preventDefault();
        keysRef.current.add(k);
        if (k === " " && !e.repeat) btnRef.current.block = true;
        if (k === "shift" && !e.repeat) btnRef.current.steal = true;
      } else if (!e.repeat && k === "q") btnRef.current.pass = true;
      else if (!e.repeat && k === "e") { btnRef.current.steal = true; btnRef.current.drive = true; }
    }
    function onUp(e: KeyboardEvent) { const k = e.key.toLowerCase(); keysRef.current.delete(k); if (k === "e") btnRef.current.drive = false; }
    function clearKeys() { keysRef.current.clear(); btnRef.current.shoot = false; btnRef.current.drive = false; }
    window.addEventListener("keydown", onDown); window.addEventListener("keyup", onUp); window.addEventListener("blur", clearKeys);
    return () => { window.removeEventListener("keydown", onDown); window.removeEventListener("keyup", onUp); window.removeEventListener("blur", clearKeys); };
  }, [onExit]);

  const [menuOpen, setMenuOpen] = useState(false);
  const joinTeam = (team: FullCourtTeam) => {
    if (isHost) {
      const roster = lobby.roster.some((r) => r.id === currentUserId)
        ? lobby.roster.map((r) => (r.id === currentUserId ? { ...r, team } : r))
        : [...lobby.roster, { id: currentUserId, name: currentUserName, team, isBot: false, jersey: 15 }];
      pushLobby({ ...lobby, roster, seq: lobby.seq + 1 });
    } else sendWorldEvent(HOOPS_TOPIC, { kind: "fc_join", userId: currentUserId, name: currentUserName, team });
  };

  return (
    <>
      <FullCourtScorebug
        frame={frame}
        uiFx={uiFx}
        mode="online"
        onOpenMenu={() => setMenuOpen(true)}
        onExit={onExit}
      />

      {menuOpen && !frame.finished ? (
        <MinigameMatchMenu
          title="ONLINE HOOPS"
          theme="basketball"
          subtitle={`Online · ${lobby.format.toUpperCase()}`}
          uiFx={uiFx}
          onResume={() => setMenuOpen(false)}
          onChangeMode={onOpenSetup}
          onOpenTutorial={onOpenTutorial}
          tutorialLabel="Controls & Guide"
          onExit={onExit}
          exitLabel="Leave Court"
        />
      ) : null}

      {lobby.status === "lobby" ? (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-30 flex justify-center pb-[env(safe-area-inset-bottom)] sm:bottom-4">
          <div className={cn("pointer-events-auto max-h-[82dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-xl border border-white/15 p-3 text-white sm:p-3.5", uiFx.panelSurfaceClass)}>
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-full bg-white/10 p-0.5">
                {FORMATS.map((fmt) => (
                  <button key={fmt} type="button" disabled={!isHost} onClick={() => pushLobby({ ...lobby, format: fmt, seq: lobby.seq + 1 })}
                    className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase ${lobby.format === fmt ? "bg-sky-500 text-white" : "text-white/70 hover:text-white"}`}>{fmt}</button>
                ))}
              </div>
              {isHost ? (
                <Button type="button" size="sm" onClick={() => { const st: LobbyState = { ...lobby, status: "playing", seq: lobby.seq + 1 }; pushLobby(st); startOnlineSim(st); }}
                  className="h-8 gap-1.5 bg-sky-500 font-mono text-xs font-bold text-white hover:bg-sky-400">
                  <Play className="h-3.5 w-3.5" aria-hidden="true" /> Tip-Off
                </Button>
              ) : <span className="font-mono text-[10px] text-white/65">Waiting for host</span>}
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {(["blue", "red"] as const).map((team) => {
                const list = lobby.roster.filter((p) => p.team === team);
                return (
                  <div key={team} className={`rounded-lg border p-2 ${team === "blue" ? "border-sky-400/40 bg-blue-950/50" : "border-rose-400/40 bg-red-950/50"}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-black uppercase">{team} ({list.length}/{cap})</span>
                      <button type="button" onClick={() => joinTeam(team)} disabled={list.some((p) => p.id === currentUserId) || list.length >= cap}
                        className="rounded bg-white/15 px-2 py-0.5 font-mono text-[10px] font-bold hover:bg-white/25 disabled:opacity-45">{list.some((p) => p.id === currentUserId) ? "In" : "Join"}</button>
                    </div>
                    <div className="mt-1 space-y-0.5 text-[11px]">
                      {list.map((p) => <p key={p.id} className="truncate font-medium">{p.name}</p>)}
                      {list.length < cap ? <p className="font-mono text-[9.5px] text-white/55">+{cap - list.length} Bot fill</p> : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : frame.finished ? (
        <div className={cn("pointer-events-none absolute inset-0 z-40 flex items-center justify-center p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4", uiFx.scrimClass)}>
          <div className={cn("pointer-events-auto max-h-[92dvh] w-full max-w-sm overflow-y-auto overscroll-contain rounded-xl border border-white/20 p-4 text-white [@media(max-height:520px)]:p-3", uiFx.panelSurfaceClass)}>
            <BasketballWinHero
              title={(frame.blueScore >= frame.redScore ? "blue" : "red") === frame.localTeam ? "TEAM VICTORY!" : `${frame.blueScore >= frame.redScore ? "BLUE" : "RED"} TEAM WINS`}
              subtitle={`Final ${frame.blueScore} – ${frame.redScore} · Online ${lobby.format.toUpperCase()}`}
              accentHex={frame.blueScore >= frame.redScore ? "#38BDF8" : "#EF4444"}
              isUserWin={(frame.blueScore >= frame.redScore ? "blue" : "red") === frame.localTeam}
              uiFx={uiFx}
            />
            <div className="mt-3 flex gap-2">
              {isHost ? <Button type="button" size="sm" onClick={() => pushLobby({ ...lobby, status: "lobby", seq: lobby.seq + 1 })} className="h-8 flex-1 gap-1 bg-sky-500 text-white hover:bg-sky-400"><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Rematch</Button> : null}
              <Button type="button" size="sm" variant="outline" onClick={onExit} className="h-8 flex-1">Leave</Button>
            </div>
          </div>
        </div>
      ) : (
        <FullCourtControlsOverlay
          frame={frame} uiFx={uiFx}
          onStickChange={(mx, mz) => { stickRef.current = { mx, mz }; }}
          onShootDown={() => { btnRef.current.shoot = true; btnRef.current.block = true; }}
          onShootUp={() => { btnRef.current.shoot = false; }}
          onPassOrSwitch={() => { btnRef.current.pass = true; }}
          onDriveDown={() => { btnRef.current.drive = true; btnRef.current.steal = true; }}
          onDriveUp={() => { btnRef.current.drive = false; }}
        />
      )}
    </>
  );
}
