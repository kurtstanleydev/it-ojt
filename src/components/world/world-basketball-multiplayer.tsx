"use client";

import { HelpCircle, Play, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { BasketballWinHero } from "@/components/world/world-win-celebration";
import { applyFullCourtSync, createFullCourtMatch, handoffFullCourtPlayerToBot, packFullCourtSync, snapshotFullCourtFrame, stepFullCourtClientVisuals, stepFullCourtMatch } from "@/lib/world/basketball/fullcourt-sim";
import type { FullCourtFormat, FullCourtInput, FullCourtLiveFrame, FullCourtPackedSync, FullCourtRosterSpec, FullCourtTeam } from "@/lib/world/basketball/fullcourt-types";
import type { BasketballShotLaunch } from "@/lib/world/basketball/kuroko-types";
import { consumeFullCourtLatchedInputs, createMatchId, latchFullCourtInput, pickNextHumanHost, shouldAdoptRemoteLobby } from "@/lib/world/games/multiplayer-sync";
import { getWorldUiFxProfile, type WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { playGameWinFanfare } from "@/lib/world/sfx";
import { playBasketballSfx } from "@/lib/world/sfx-basketball";
import { cn } from "@/lib/utils";

const DEFAULT_UI_FX = getWorldUiFxProfile("balanced");

const HOOPS_TOPIC = "world_hoops";
const FORMATS: readonly FullCourtFormat[] = ["1v1", "2v2", "3v3"];

export function formatCourtClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Shared NBA Live Mobile Thumbstick + Curved Shot Meter + 3 Circular Tactile Action Buttons. */
export function FullCourtControlsOverlay({
  frame, uiFx = DEFAULT_UI_FX, onStickChange, onShootDown, onShootUp, onPassOrSwitch, onDriveDown, onDriveUp,
}: {
  frame: FullCourtLiveFrame;
  uiFx?: WorldUiFxProfile;
  onStickChange: (mx: number, mz: number) => void;
  onShootDown: () => void; onShootUp: () => void;
  onPassOrSwitch: () => void; onDriveDown: () => void; onDriveUp: () => void;
}) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const ptrRef = useRef<number | null>(null);
  const onOffense = frame.possessionTeam === null || frame.possessionTeam === frame.localTeam;
  const ctrl = frame.players.find((p) => p.id === frame.controlledPlayerId);
  const arcLen = 132;

  const updateStick = (cx: number, cy: number) => {
    const pad = padRef.current; if (!pad) return;
    const r = pad.getBoundingClientRect(); const maxR = r.width * 0.36;
    const rx = cx - (r.left + r.width / 2); const ry = cy - (r.top + r.height / 2);
    const d = Math.hypot(rx, ry); const cl = Math.min(d, maxR);
    const nx = d > 0.01 ? (rx / d) * (cl / maxR) : 0; const nz = d > 0.01 ? (ry / d) * (cl / maxR) : 0;
    if (knobRef.current) knobRef.current.style.transform = `translate3d(${nx * maxR}px, ${nz * maxR}px, 0)`;
    onStickChange(nx, nz);
  };
  const resetStick = () => { ptrRef.current = null; if (knobRef.current) knobRef.current.style.transform = "translate3d(0,0,0)"; onStickChange(0, 0); };

  return (
    <>
      {frame.callout ? (
        <div className="pointer-events-none absolute top-16 left-1/2 z-30 -translate-x-1/2 [@media(max-height:520px)]:top-12">
          <div className={cn(
            "rounded-md border-l-4 bg-[#090D16]/94 px-3.5 py-1 font-mono text-xs font-black tracking-widest text-white uppercase",
            uiFx.backdropBlur && "bg-[#090D16]/88 backdrop-blur-sm",
            uiFx.cardShadows && "shadow-xl",
            frame.callout.tone === "gold" ? "border-amber-400 text-amber-300" : frame.callout.tone === "green" ? "border-emerald-400 text-emerald-300"
              : frame.callout.tone === "blue" ? "border-sky-400" : "border-rose-500",
          )}>{frame.callout.text}</div>
        </div>
      ) : null}

      {frame.charging || frame.gradeTimer > 0 ? (
        <div className="pointer-events-none absolute top-1/2 right-6 z-30 flex -translate-y-1/2 flex-col items-center gap-1">
          <span className={`rounded-full border bg-[#090D16]/92 px-2.5 py-0.5 font-mono text-[10px] font-black uppercase ${
            !frame.charging && frame.lastGrade === "GREEN" ? "border-emerald-400 text-emerald-400"
              : !frame.charging && frame.lastGrade === "GOOD" ? "border-sky-400 text-sky-300"
              : !frame.charging && frame.lastGrade ? "border-rose-400 text-rose-400" : "border-white/25 text-white"
          }`}>{!frame.charging && frame.lastGrade ? (frame.lastGrade === "GREEN" ? "GREEN!" : frame.lastGrade) : frame.canDunk ? "DUNK" : `${frame.shotPoints}PT`}</span>
          <svg viewBox="0 0 64 148" className={cn("h-36 w-16 [@media(max-height:520px)]:h-24 [@media(max-height:520px)]:w-11", uiFx.cardShadows && "drop-shadow-lg")} aria-hidden="true">
            <path d="M 16 136 Q 52 74 16 12" fill="none" stroke="rgba(9,13,22,0.85)" strokeWidth="14" strokeLinecap="round" />
            <path d="M 16 136 Q 52 74 16 12" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="8" strokeLinecap="round" />
            <path d="M 16 136 Q 52 74 16 12" fill="none" stroke="#22C55E" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(frame.sweetMax - frame.sweetMin) * arcLen} ${arcLen}`} strokeDashoffset={`${-frame.sweetMin * arcLen}`} />
            <path d="M 16 136 Q 52 74 16 12" fill="none" stroke="#38BDF8" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${Math.max(0, Math.min(1, frame.shotMeter)) * arcLen} ${arcLen}`} />
          </svg>
        </div>
      ) : null}

      <div className="pointer-events-none absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] z-30 flex flex-col items-center gap-1.5 [@media(max-height:520px)]:bottom-[max(0.45rem,env(safe-area-inset-bottom))]">
        {ctrl ? (
          <div className={cn("flex items-center gap-1.5 rounded-full bg-[#090D16]/88 px-2 py-0.5", uiFx.backdropBlur && "bg-[#090D16]/78 backdrop-blur-sm")}>
            <span className="font-mono text-[9px] font-bold text-white/80">{ctrl.name} #{ctrl.jersey}</span>
            <div className="h-1.5 w-12 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-sky-400 transition-[width] duration-75" style={{ width: `${Math.round(ctrl.stamina)}%` }} />
            </div>
          </div>
        ) : null}
        <div
          ref={padRef}
          onPointerDown={(e) => { ptrRef.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); updateStick(e.clientX, e.clientY); }}
          onPointerMove={(e) => { if (ptrRef.current === e.pointerId) updateStick(e.clientX, e.clientY); }}
          onPointerUp={resetStick} onPointerCancel={resetStick}
          className={cn(
            "pointer-events-auto relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-white/35 bg-slate-950/55 [touch-action:none] [@media(max-height:520px)]:h-20 [@media(max-height:520px)]:w-20",
            uiFx.backdropBlur && "bg-white/15 backdrop-blur-[2px]",
            uiFx.cardShadows && "shadow-2xl",
          )}
        >
          <div className="pointer-events-none absolute inset-2.5 rounded-full border border-white/25" />
          <div ref={knobRef} className="h-12 w-12 rounded-full border-2 border-white/60 bg-gradient-to-b from-slate-200/80 to-slate-600/85 [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:w-9" />
          <span className="pointer-events-none absolute bottom-1.5 hidden font-mono text-[8.5px] font-black text-white/75 [@media(hover:hover)_and_(pointer:fine)]:block">WASD</span>
        </div>
      </div>

      <div className="pointer-events-none absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-end gap-2.5 select-none [@media(max-height:520px)]:bottom-[max(0.45rem,env(safe-area-inset-bottom))] [@media(max-height:520px)]:gap-1.5">
        <button type="button" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onShootDown(); }} onPointerUp={onShootUp} onPointerCancel={onShootUp}
          className={cn("pointer-events-auto flex h-20 w-20 flex-col items-center justify-center rounded-full border-[3px] border-sky-300/85 bg-gradient-to-b from-slate-700/92 to-slate-950/95 text-white ring-2 ring-black/45 active:scale-95 [touch-action:manipulation] [@media(max-height:520px)]:h-15 [@media(max-height:520px)]:w-15", uiFx.cardShadows && "shadow-2xl")}>
          <span className="font-mono text-[10px] font-black tracking-wider text-sky-200 [@media(max-height:520px)]:text-[9px]">{onOffense ? (frame.canDunk ? "DUNK" : "SHOOT") : "BLOCK"}</span>
          <svg viewBox="0 0 36 32" className="mt-0.5 h-7 w-8 stroke-white [@media(max-height:520px)]:h-5 [@media(max-height:520px)]:w-6" fill="none" strokeWidth="2.1" aria-hidden="true">
            <rect x="4" y="3" width="28" height="17" rx="2" /><rect x="13" y="10" width="10" height="7" />
            <ellipse cx="18" cy="21" rx="6.5" ry="2.2" stroke="#F97316" /><path d="M12.5 22 L15 29 M18 23 L18 29 M23.5 22 L21 29" strokeOpacity="0.85" />
          </svg>
          <span className="font-mono text-[8px] text-white/55 [@media(max-height:520px)]:hidden">SPC</span>
        </button>
        <div className="flex items-center gap-3 [@media(max-height:520px)]:gap-2">
          <button type="button" onPointerDown={onPassOrSwitch}
            className={cn("pointer-events-auto flex h-[68px] w-[68px] flex-col items-center justify-center rounded-full border-[2.5px] border-sky-200/75 bg-gradient-to-b from-slate-700/90 to-slate-950/95 text-white ring-2 ring-black/45 active:scale-95 [touch-action:manipulation] [@media(max-height:520px)]:h-[52px] [@media(max-height:520px)]:w-[52px]", uiFx.cardShadows && "shadow-xl")}>
            <span className="font-mono text-[9.5px] font-black tracking-wider [@media(max-height:520px)]:text-[8.5px]">{onOffense ? "PASS" : "SWITCH"}</span>
            <svg viewBox="0 0 32 26" className="mt-0.5 h-5 w-6 stroke-white [@media(max-height:520px)]:h-4 [@media(max-height:520px)]:w-5" fill="none" strokeWidth="2" aria-hidden="true">
              <circle cx="15" cy="11" r="7" /><path d="M5 20 Q15 25 26 17 M22 14 L27 17 L23 22" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="font-mono text-[8px] text-white/55 [@media(max-height:520px)]:hidden">Q</span>
          </button>
          <button type="button" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onDriveDown(); }} onPointerUp={onDriveUp} onPointerCancel={onDriveUp}
            className={cn("pointer-events-auto flex h-[68px] w-[68px] flex-col items-center justify-center rounded-full border-[2.5px] border-amber-300/80 bg-gradient-to-b from-slate-700/90 to-slate-950/95 text-white ring-2 ring-black/45 active:scale-95 [touch-action:manipulation] [@media(max-height:520px)]:h-[52px] [@media(max-height:520px)]:w-[52px]", uiFx.cardShadows && "shadow-xl")}>
            <span className="font-mono text-[9.5px] font-black tracking-wider text-amber-200 [@media(max-height:520px)]:text-[8.5px]">{onOffense ? "DRIVE" : "STEAL"}</span>
            <svg viewBox="0 0 32 24" className="mt-0.5 h-5 w-6 stroke-white [@media(max-height:520px)]:h-4 [@media(max-height:520px)]:w-5" fill="none" strokeWidth="2" aria-hidden="true">
              <path d="M4 16 L11 16 L17 7 L25 14 L27 18 L9 18 Z" strokeLinejoin="round" /><path d="M3 10 H10 M2 13 H8" strokeLinecap="round" />
            </svg>
            <span className="font-mono text-[8px] text-white/55 [@media(max-height:520px)]:hidden">SHIFT</span>
          </button>
        </div>
      </div>
    </>
  );
}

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
  const cap = lobby.format === "3v3" ? 3 : lobby.format === "2v2" ? 2 : 1;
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
        const c = cur.format === "3v3" ? 3 : cur.format === "2v2" ? 2 : 1;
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
      <div className="pointer-events-none absolute top-2.5 right-3 left-3 z-40 flex justify-center [@media(max-height:520px)]:top-1.5">
        <div className={cn("pointer-events-auto flex max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto rounded-lg border border-white/20 px-2.5 py-1.5 text-white [scrollbar-width:none] [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1", uiFx.hudPillClass)}>
          <span className="rounded bg-gradient-to-r from-rose-600 to-amber-500 px-1.5 py-0.5 font-mono text-[10px] font-black italic">OJT LIVE</span>
          <span className="rounded bg-blue-700 px-2 py-0.5 font-mono text-xs font-black tabular-nums">BLU {frame.blueScore}</span>
          <span className="rounded bg-red-700 px-2 py-0.5 font-mono text-xs font-black tabular-nums">RED {frame.redScore}</span>
          <span className="font-mono text-[11px] font-bold tabular-nums">Q{frame.quarter} {formatCourtClock(frame.clockSec)}</span>
          <span className="rounded bg-red-600 px-1.5 py-0.5 font-mono text-[10.5px] font-black tabular-nums">:{String(Math.ceil(frame.shotClockSec)).padStart(2, "0")}</span>
          <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-sky-300">ONLINE {lobby.format}</span>
          {onOpenSetup ? (
            <button type="button" onClick={onOpenSetup} className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-white/85 hover:bg-white/20 hover:text-white">
              <SlidersHorizontal className="h-2.5 w-2.5" aria-hidden="true" />
              Mode
            </button>
          ) : null}
          {onOpenTutorial ? (
            <button type="button" onClick={onOpenTutorial} title="How to play & controls" aria-label="Open basketball tutorial" className="inline-flex h-6 w-6 items-center justify-center rounded bg-white/10 text-sky-200 hover:bg-white/20 hover:text-white">
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
          <button type="button" onClick={onExit} aria-label="Leave court" className="inline-flex h-6 w-6 items-center justify-center rounded text-white/70 hover:bg-white/15 hover:text-white"><X className="h-3.5 w-3.5" /></button>
        </div>
      </div>

      {lobby.status === "lobby" ? (
        <div className="pointer-events-none absolute inset-x-3 bottom-4 z-30 flex justify-center">
          <div className={cn("pointer-events-auto w-full max-w-md rounded-xl border border-white/15 p-3.5 text-white", uiFx.panelSurfaceClass)}>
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
        <div className={cn("pointer-events-none absolute inset-0 z-40 flex items-center justify-center p-4", uiFx.scrimClass)}>
          <div className={cn("pointer-events-auto w-full max-w-sm rounded-xl border border-white/20 p-4 text-white", uiFx.panelSurfaceClass)}>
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
