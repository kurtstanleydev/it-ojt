"use client";

import { HelpCircle, RotateCcw, Shield, SlidersHorizontal, Swords, Wind, X, Zap } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { BoxingWinShowcase } from "@/components/world/world-win-celebration";
import type {
  BoxingSimCorner,
  BoxingSimMove,
  BoxingSimState,
} from "@/lib/world/games/boxing-sim";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const PUNCH_BTNS = [
  { move: "jab" as const, label: "JAB", key: "J", cls: "h-13 w-13 [@media(max-height:520px)]:h-11 [@media(max-height:520px)]:w-11 border-amber-300/75 bg-slate-950/82 text-amber-300" },
  { move: "cross" as const, label: "CRS", key: "K", cls: "h-13 w-13 [@media(max-height:520px)]:h-11 [@media(max-height:520px)]:w-11 border-orange-400/75 bg-slate-950/82 text-orange-300" },
  { move: "hook" as const, label: "HOOK", key: "L", cls: "h-14 w-14 [@media(max-height:520px)]:h-12 [@media(max-height:520px)]:w-12 border-rose-400 bg-rose-600/88 text-white" },
] as const;

function FighterBar({
  corner,
  name,
  hp,
  special,
  rounds,
  maxRounds,
}: {
  corner: BoxingSimCorner;
  name: string;
  hp: number;
  special: number;
  rounds: number;
  maxRounds: number;
}) {
  const isRight = corner === "red";
  const pips = maxRounds === 1 ? [0] : [0, 1];
  const badge = (
    <div className={`shrink-0 rounded-md border p-0.5 ${isRight ? "border-rose-400/60 bg-rose-950/90" : "border-blue-400/60 bg-blue-950/90"}`}>
      <svg viewBox="0 0 28 28" className="h-6 w-6" aria-hidden="true">
        <rect x="3" y="3" width="22" height="22" rx="5" fill={isRight ? "#B91C1C" : "#1D4ED8"} />
        <path d="M8 10h12v9a6 6 0 0 1-12 0v-9Z" fill="#0F172A" />
        <rect x="9.5" y="7" width="9" height="4" rx="2" fill="#FACC15" />
        <rect x="11" y="13.5" width="6" height="2.2" rx="1" fill="#F8FAFC" />
      </svg>
      <div className="mt-0.5 flex justify-center gap-0.5">
        {pips.map((i) => (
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

export function BoxingActiveHud({
  snap,
  myCorner,
  isHost,
  flashBadge,
  uiFx,
  onApplyMoveDir,
  onPerformMove,
  onJoinRed,
  onSparBot,
  onNextRound,
  onOpenSetup,
  onOpenTutorial,
  onExit,
}: {
  snap: BoxingSimState;
  myCorner: BoxingSimCorner | null;
  isHost: boolean;
  flashBadge: string | null;
  uiFx: WorldUiFxProfile;
  onApplyMoveDir: (dir: -1 | 0 | 1) => void;
  onPerformMove: (move: BoxingSimMove, guardActive?: boolean) => void;
  onJoinRed: () => void;
  onSparBot: () => void;
  onNextRound: () => void;
  onOpenSetup: () => void;
  onOpenTutorial?: () => void;
  onExit: () => void;
}) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const padPointerRef = useRef<number | null>(null);
  const mine = myCorner === "red" ? snap.red : snap.blue;
  const specialReady = mine.special >= 100;

  function updatePadFromClientX(clientX: number) {
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect) return;
    const rel = clientX - (rect.left + rect.width * 0.5);
    onApplyMoveDir(rel < -6 ? -1 : rel > 6 ? 1 : 0);
  }

  return (
    <>
      {/* Top Broadcast Stick N Move Fighter Bars */}
      <div className="pointer-events-none absolute top-3 right-[max(0.625rem,env(safe-area-inset-right))] left-[max(0.625rem,env(safe-area-inset-left))] z-30 flex justify-center [@media(max-height:520px)]:top-1.5">
        <div className={cn("pointer-events-auto flex w-full max-w-2xl items-center gap-1.5 rounded-xl border border-white/15 px-2 py-1.5 text-white [@media(max-height:520px)]:py-1", uiFx.hudPillClass)}>
          <FighterBar corner="blue" name={snap.blue.name} hp={snap.blue.hp} special={snap.blue.special} rounds={snap.blue.roundsWon} maxRounds={snap.roundsToWin} />
          <div className="flex shrink-0 flex-col items-center gap-1 px-1">
            <div className="flex items-center gap-1">
              <span className="rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-[10px] font-black text-amber-300">R{snap.round}</span>
              <span className="w-6 text-center font-mono text-xs font-black tabular-nums">{Math.ceil(snap.roundTimeLeftSec)}</span>
              <button type="button" onClick={onExit} aria-label="Leave boxing ring" className="inline-flex h-5 w-5 items-center justify-center rounded bg-white/10 text-white/80 hover:bg-white/20 hover:text-white">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onOpenSetup}
                className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2 py-0.5 font-mono text-[9px] font-bold text-white/85 hover:bg-white/20"
              >
                <SlidersHorizontal className="h-2.5 w-2.5" aria-hidden="true" />
                Mode
              </button>
              {onOpenTutorial ? (
                <button
                  type="button"
                  onClick={onOpenTutorial}
                  title="How to play & controls"
                  aria-label="Open boxing tutorial"
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/12 text-sky-200 hover:bg-white/20 hover:text-white"
                >
                  <HelpCircle className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>
          <FighterBar corner="red" name={snap.red.name} hp={snap.red.hp} special={snap.red.special} rounds={snap.red.roundsWon} maxRounds={snap.roundsToWin} />
        </div>
      </div>

      {mine.combo >= 2 && snap.status === "fighting" ? (
        <div className="pointer-events-none absolute top-28 left-[max(1rem,env(safe-area-inset-left))] z-30 select-none sm:top-32 [@media(max-height:520px)]:top-16">
          <p className={cn("font-mono text-2xl font-black italic tracking-tight text-amber-300 [@media(max-height:520px)]:text-lg", uiFx.cardShadows && "drop-shadow-[0_2px_0_rgba(0,0,0,0.9)]")}>
            {mine.combo} <span className="text-base [@media(max-height:520px)]:text-xs">HITS</span>
          </p>
        </div>
      ) : null}

      {flashBadge ? (
        <div className="pointer-events-none absolute top-28 right-0 left-0 z-30 flex justify-center select-none sm:top-32 [@media(max-height:520px)]:top-16">
          <span className={cn("rounded-full border border-amber-300/60 bg-slate-950/90 px-3.5 py-1 font-mono text-sm font-black italic tracking-wider text-amber-300", uiFx.cardShadows && "shadow-lg")}>
            {flashBadge}
          </span>
        </div>
      ) : null}

      {snap.status === "round_over" || snap.status === "match_over" ? (
        <BoxingWinShowcase
          winnerName={(snap.winnerCorner ?? (snap.blue.phase === "victory" ? "blue" : "red")) === "blue" ? snap.blue.name : snap.red.name}
          roundsScore={`${snap.blue.roundsWon} – ${snap.red.roundsWon}`}
          isUserWin={
            myCorner !== null &&
            (snap.status === "match_over"
              ? snap.winnerCorner === myCorner
              : (myCorner === "blue" ? snap.blue.phase === "victory" : snap.red.phase === "victory"))
          }
          isMatchOver={snap.status === "match_over"}
          uiFx={uiFx}
        />
      ) : null}

      {snap.status !== "fighting" ? (
        <div className="pointer-events-none absolute right-3 bottom-5 left-3 z-30 flex justify-center">
          <div className={cn("pointer-events-auto flex w-full max-w-md flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 px-3.5 py-2.5 text-white", uiFx.panelSurfaceClass)}>
            <span className="font-mono text-xs font-bold text-amber-300">{snap.callout}</span>
            <div className="flex items-center gap-1.5">
              {snap.status === "lobby" ? (
                myCorner !== "blue" ? (
                  <Button type="button" size="sm" onClick={onJoinRed} className="h-8 gap-1.5">
                    <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                    Step Into Ring
                  </Button>
                ) : (
                  <Button type="button" size="sm" variant="outline" onClick={onSparBot} className="h-8 border-white/25 bg-white/10 text-white hover:bg-white/20">
                    Spar Bot
                  </Button>
                )
              ) : (
                <>
                  {isHost || snap.mode === "bot" ? (
                    <Button type="button" size="sm" onClick={onNextRound} className="h-8 gap-1">
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      {snap.status === "match_over" ? "Rematch" : "Next Round"}
                    </Button>
                  ) : null}
                  <Button type="button" size="sm" variant="outline" onClick={onOpenSetup} className="h-8 border-white/25 bg-white/10 text-white hover:bg-white/20">
                    Mode
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={onExit} className="h-8 border-white/25 bg-white/10 text-white hover:bg-white/20">
                    Exit
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : myCorner ? (
        <>
          <div className="pointer-events-none absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] z-30 select-none [@media(max-height:520px)]:bottom-[max(0.45rem,env(safe-area-inset-bottom))]">
            <div
              ref={padRef} role="group" aria-label="Footwork Left and Right" style={{ touchAction: "none" }}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); padPointerRef.current = e.pointerId; updatePadFromClientX(e.clientX); }}
              onPointerMove={(e) => { if (padPointerRef.current === e.pointerId) updatePadFromClientX(e.clientX); }}
              onPointerUp={(e) => { if (padPointerRef.current === e.pointerId) { padPointerRef.current = null; onApplyMoveDir(0); } }}
              onPointerCancel={() => { padPointerRef.current = null; onApplyMoveDir(0); }}
              className={cn(
                "pointer-events-auto relative grid h-28 w-28 grid-cols-2 overflow-hidden rounded-full border-2 border-white/35 bg-slate-950/78 [@media(max-height:520px)]:h-22 [@media(max-height:520px)]:w-22",
                uiFx.backdropBlur && "bg-slate-950/60 backdrop-blur-sm",
                uiFx.cardShadows && "shadow-lg",
              )}
            >
              <div className={`flex items-center justify-center border-r border-white/25 font-mono text-xl font-black transition-colors [@media(max-height:520px)]:text-base ${mine.moveDir === -1 ? "bg-amber-400/35 text-amber-200" : "text-white/80"}`}>L</div>
              <div className={`flex items-center justify-center font-mono text-xl font-black transition-colors [@media(max-height:520px)]:text-base ${mine.moveDir === 1 ? "bg-amber-400/35 text-amber-200" : "text-white/80"}`}>R</div>
              <span className="pointer-events-none absolute right-0 bottom-1.5 left-0 text-center font-mono text-[8.5px] font-bold text-white/60 [@media(max-height:520px)]:hidden">A / D</span>
            </div>
          </div>

          <div className="pointer-events-none absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-end gap-2 select-none [@media(max-height:520px)]:bottom-[max(0.45rem,env(safe-area-inset-bottom))] [@media(max-height:520px)]:gap-1.5">
            <div className="pointer-events-auto flex items-center gap-2 [@media(max-height:520px)]:gap-1.5">
              <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={() => onPerformMove("dodge")} className={cn("flex h-12 w-12 flex-col items-center justify-center rounded-full border border-white/30 bg-slate-950/82 text-white active:scale-95 [@media(max-height:520px)]:h-10 [@media(max-height:520px)]:w-10", uiFx.backdropBlur && "bg-slate-950/70 backdrop-blur-sm")}>
                <Wind className="h-3.5 w-3.5 text-sky-300 [@media(max-height:520px)]:h-3 [@media(max-height:520px)]:w-3" aria-hidden="true" />
                <span className="font-mono text-[8px] font-bold leading-none">SLIP</span>
                <span className="font-mono text-[7.5px] leading-none text-white/65 [@media(max-height:520px)]:hidden">W</span>
              </button>
              <button
                type="button"
                style={{ touchAction: "manipulation" }}
                onPointerDown={() => onPerformMove("special")}
                className={cn(
                  "flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 transition-transform active:scale-95 [@media(max-height:520px)]:h-11 [@media(max-height:520px)]:w-11",
                  uiFx.backdropBlur && "backdrop-blur-sm",
                  specialReady
                    ? cn("border-amber-300 bg-amber-400 text-slate-950", uiFx.ambientGlow && "shadow-[0_0_18px_rgba(250,204,21,0.7)]")
                    : "border-white/25 bg-slate-950/80 text-white/65",
                )}
              >
                <Zap className="h-4 w-4 [@media(max-height:520px)]:h-3.5 [@media(max-height:520px)]:w-3.5" aria-hidden="true" />
                <span className="font-mono text-[7.5px] font-black leading-none">SUPER</span>
                <span className="font-mono text-[7px] leading-none opacity-75 [@media(max-height:520px)]:hidden">SPC</span>
              </button>
            </div>
            <div className="pointer-events-auto flex items-center gap-2 [@media(max-height:520px)]:gap-1.5">
              <button
                type="button" style={{ touchAction: "manipulation" }}
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onPerformMove("block", true); }}
                onPointerUp={() => onPerformMove("block", false)}
                onPointerCancel={() => onPerformMove("block", false)}
                className={cn(
                  "flex h-13 w-13 flex-col items-center justify-center rounded-full border-2 active:scale-95 [@media(max-height:520px)]:h-11 [@media(max-height:520px)]:w-11",
                  uiFx.backdropBlur && "backdrop-blur-sm",
                  mine.guarding ? "border-cyan-300 bg-cyan-500/35 text-white" : "border-white/30 bg-slate-950/80 text-white",
                )}
              >
                <Shield className="h-3.5 w-3.5 text-cyan-300 [@media(max-height:520px)]:h-3 [@media(max-height:520px)]:w-3" aria-hidden="true" />
                <span className="font-mono text-[8px] font-bold leading-none">GRD</span>
                <span className="font-mono text-[7.5px] leading-none text-white/65 [@media(max-height:520px)]:hidden">S</span>
              </button>
              {PUNCH_BTNS.map((b) => (
                <button key={b.move} type="button" style={{ touchAction: "manipulation" }} onPointerDown={() => onPerformMove(b.move)} className={cn("flex flex-col items-center justify-center rounded-full border-2 active:scale-95", uiFx.backdropBlur && "backdrop-blur-sm", b.cls)}>
                  <span className="font-mono text-[10px] font-black">{b.label}</span>
                  <span className="font-mono text-[8.5px] opacity-80">{b.key}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="pointer-events-none absolute right-3 bottom-4 left-3 z-30 flex justify-center">
          <p className="rounded-full border border-white/15 bg-slate-950/88 px-3 py-1 font-mono text-[11px] text-white/80">
            Ringside · {snap.blue.name} vs {snap.red.name}
          </p>
        </div>
      )}
    </>
  );
}
