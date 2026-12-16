"use client";

import { Menu, RotateCcw, Shield, Swords, Wind, X, Zap } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { MinigameMatchMenu } from "@/components/world/world-minigame-pause";
import { BoxingWinShowcase } from "@/components/world/world-win-celebration";
import type {
  BoxingSimCorner,
  BoxingSimMove,
  BoxingSimState,
} from "@/lib/world/games/boxing-sim";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const PUNCH_BTNS = [
  { move: "jab" as const, label: "JAB", title: "Jab", key: "J", cls: "h-13 w-13 [@media(max-height:520px)]:h-11 [@media(max-height:520px)]:w-11 border-amber-300/75 bg-slate-950/88 text-amber-300" },
  { move: "cross" as const, label: "CRS", title: "Cross", key: "K", cls: "h-13 w-13 [@media(max-height:520px)]:h-11 [@media(max-height:520px)]:w-11 border-orange-400/75 bg-slate-950/88 text-orange-300" },
  { move: "hook" as const, label: "HOOK", title: "Hook", key: "L", cls: "h-14 w-14 [@media(max-height:520px)]:h-12 [@media(max-height:520px)]:w-12 border-rose-400 bg-rose-600/88 text-white" },
] as const;

const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60";
const HOVER_CHIP = "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.1]";

function FighterBar({
  corner, name, hp, special, rounds, maxRounds,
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
  const clampedHp = Math.max(0, Math.min(100, Math.round(hp)));
  const clampedSp = Math.max(0, Math.min(100, Math.round(special)));
  const hpFill = clampedHp <= 25 ? "bg-rose-500" : clampedHp <= 50 ? "bg-amber-400" : isRight ? "bg-rose-400" : "bg-sky-400";

  return (
    <div className="min-w-0 flex-1 space-y-1">
      <div className={cn("flex items-center justify-between gap-1.5", isRight && "flex-row-reverse")}>
        <div className={cn("flex min-w-0 items-center gap-1.5", isRight && "flex-row-reverse")}>
          <span className={cn("h-2.5 w-1 shrink-0 rounded-full", isRight ? "bg-rose-400" : "bg-sky-400")} aria-hidden="true" />
          <span className="truncate font-mono text-[10.5px] font-bold tracking-wider text-white uppercase">{name}</span>
        </div>
        <div className={cn("flex shrink-0 items-center gap-1.5", isRight && "flex-row-reverse")}>
          <span className="font-mono text-[9.5px] font-semibold text-white/65 tabular-nums">{clampedHp}</span>
          <div className="flex items-center gap-0.5">
            {pips.map((i) => (
              <span key={i} className={cn("h-1.5 w-1.5 rounded-full", rounds > i ? "bg-amber-400" : "bg-white/20")} />
            ))}
          </div>
        </div>
      </div>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/12">
        <div className={cn("h-full rounded-full transition-[width] duration-75", isRight && "ml-auto", hpFill)} style={{ width: `${clampedHp}%` }} />
      </div>

      <div className={cn("flex items-center gap-1.5", isRight && "flex-row-reverse")}>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
          <div className={cn("h-full rounded-full transition-[width] duration-75", isRight && "ml-auto", clampedSp >= 100 ? "bg-amber-300" : "bg-cyan-400")} style={{ width: `${clampedSp}%` }} />
        </div>
        <span className={cn("font-mono text-[8.5px] font-bold tracking-wider tabular-nums", clampedSp >= 100 ? "text-amber-300" : "text-white/50")}>
          {clampedSp >= 100 ? "SUPER" : `${clampedSp}%`}
        </span>
      </div>
    </div>
  );
}

export function BoxingActiveHud({
  snap, myCorner, isHost, flashBadge, uiFx,
  onApplyMoveDir, onPerformMove, onJoinRed, onSparBot, onNextRound, onOpenSetup, onOpenTutorial, onExit,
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
  const [menuOpen, setMenuOpen] = useState(false);
  const mine = myCorner === "red" ? snap.red : snap.blue;
  const specialReady = mine.special >= 100;
  const glassSurface = cn(
    "border border-white/14 bg-slate-950/90 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
    uiFx.backdropBlur && "backdrop-blur-md",
    uiFx.cardShadows && "shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_10px_28px_-8px_rgba(0,0,0,0.65)]",
  );

  function updatePadFromClientX(clientX: number) {
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect) return;
    const rel = clientX - (rect.left + rect.width * 0.5);
    onApplyMoveDir(rel < -6 ? -1 : rel > 6 ? 1 : 0);
  }

  return (
    <>
      {/* Top Broadcast Fighter Bars (Centered) + Decoupled Top-Right Controls */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-30 flex items-start justify-between gap-2 sm:grid sm:grid-cols-[1fr_minmax(0,36rem)_1fr] [@media(max-height:520px)]:top-1.5">
        <div aria-hidden="true" className="hidden sm:block" />

        <div className={cn("pointer-events-auto flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2 sm:w-full [@media(max-height:520px)]:gap-2 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:py-1.5", glassSurface)}>
          <FighterBar corner="blue" name={snap.blue.name} hp={snap.blue.hp} special={snap.blue.special} rounds={snap.blue.roundsWon} maxRounds={snap.roundsToWin} />
          <div className="flex shrink-0 flex-col items-center border-x border-white/12 px-2.5">
            <span className="font-mono text-[9px] font-bold tracking-wider text-amber-300">R{snap.round}</span>
            <span className="font-mono text-base font-extrabold leading-tight text-white tabular-nums">{Math.ceil(snap.roundTimeLeftSec)}</span>
          </div>
          <FighterBar corner="red" name={snap.red.name} hp={snap.red.hp} special={snap.red.special} rounds={snap.red.roundsWon} maxRounds={snap.roundsToWin} />
        </div>

        <div className={cn("pointer-events-auto flex h-9 shrink-0 items-center gap-0.5 justify-self-end rounded-xl p-1", glassSurface)}>
          <button
            type="button" onClick={() => setMenuOpen(true)} aria-label="Open boxing menu" title="Match menu"
            className={cn("inline-flex h-7 w-7 items-center justify-center rounded-lg text-white/80 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white", FOCUS_RING)}
          >
            <Menu className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button" onClick={onExit} aria-label="Leave boxing ring" title="Leave ring (Esc)"
            className={cn("inline-flex h-7 w-7 items-center justify-center rounded-lg text-white/65 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white", FOCUS_RING)}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {menuOpen ? (
        <MinigameMatchMenu
          title="BOXING BOUT" theme="boxing" subtitle={`Round ${snap.round} · ${snap.mode === "pvp" ? "Online 1v1" : "Solo vs Bot"}`}
          uiFx={uiFx} onResume={() => setMenuOpen(false)} onChangeMode={onOpenSetup} onOpenTutorial={onOpenTutorial} onExit={onExit} exitLabel="Leave Ring"
        />
      ) : null}

      {mine.combo >= 2 && snap.status === "fighting" ? (
        <div className="pointer-events-none absolute top-24 left-[max(1rem,env(safe-area-inset-left))] z-30 select-none [@media(max-height:520px)]:top-16">
          <p className={cn("font-mono text-2xl font-black italic tracking-tight text-amber-300 [@media(max-height:520px)]:text-lg", uiFx.cardShadows && "drop-shadow-[0_2px_0_rgba(0,0,0,0.9)]")}>
            {mine.combo} <span className="text-base [@media(max-height:520px)]:text-xs">HITS</span>
          </p>
        </div>
      ) : null}

      {flashBadge ? (
        <div className="pointer-events-none absolute top-[88px] right-0 left-0 z-30 flex justify-center select-none [@media(max-height:520px)]:top-[68px]">
          <span className={cn("rounded-lg border border-amber-300/50 bg-slate-950/92 px-3 py-1 font-mono text-xs font-extrabold tracking-wider text-amber-300 uppercase", uiFx.cardShadows && "shadow-lg")}>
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
        <div className="pointer-events-none absolute right-4 bottom-5 left-4 z-30 flex justify-center">
          <div className={cn("pointer-events-auto flex w-full max-w-md flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5", glassSurface)}>
            <span className="font-mono text-xs font-semibold text-amber-300">{snap.callout}</span>
            <div className="flex items-center gap-1.5">
              {snap.status === "lobby" ? (
                myCorner !== "blue" ? (
                  <Button type="button" size="sm" onClick={onJoinRed} className="h-8 gap-1.5">
                    <Swords className="h-3.5 w-3.5" aria-hidden="true" />Step Into Ring
                  </Button>
                ) : (
                  <Button type="button" size="sm" variant="outline" onClick={onSparBot} className="h-8 border-white/20 bg-white/8 text-white hover:bg-white/16">Spar Bot</Button>
                )
              ) : (
                <>
                  {isHost || snap.mode === "bot" ? (
                    <Button type="button" size="sm" onClick={onNextRound} className="h-8 gap-1">
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />{snap.status === "match_over" ? "Rematch" : "Next Round"}
                    </Button>
                  ) : null}
                  <Button type="button" size="sm" variant="outline" onClick={onOpenSetup} className="h-8 border-white/20 bg-white/8 text-white hover:bg-white/16">Mode</Button>
                  <Button type="button" size="sm" variant="outline" onClick={onExit} className="h-8 border-white/20 bg-white/8 text-white hover:bg-white/16">Exit</Button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : myCorner ? (
        <>
          {/* Desktop Corner Control Bars (Zero giant touchscreen circles on PC!) */}
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-30 hidden items-end justify-between gap-4 select-none [@media(hover:hover)_and_(pointer:fine)]:flex">
            <div className="pointer-events-auto flex flex-col items-start gap-1.5">
              <span className="px-1 font-mono text-[10px] font-medium text-white/75 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">A / D Footwork</span>
              <div className={cn("flex items-center gap-1 rounded-xl p-1", glassSurface)}>
                <button
                  type="button" onPointerDown={() => onPerformMove("dodge")}
                  className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 font-mono text-[10.5px] font-semibold text-white/90 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97]", HOVER_CHIP, FOCUS_RING)}
                >
                  <Wind className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  <span>Slip</span>
                  <kbd className="rounded bg-black/35 px-1.5 py-0.5 text-[8.5px] font-bold leading-none text-white/65">W</kbd>
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onPerformMove("block", true); }}
                  onPointerUp={() => onPerformMove("block", false)}
                  onPointerCancel={() => onPerformMove("block", false)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[10.5px] font-semibold transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97]",
                    FOCUS_RING,
                    mine.guarding ? "border-cyan-300/75 bg-cyan-500/22 text-cyan-100" : cn("border-white/10 bg-white/[0.04] text-white/90", HOVER_CHIP),
                  )}
                >
                  <Shield className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                  <span>Guard</span>
                  <kbd className="rounded bg-black/35 px-1.5 py-0.5 text-[8.5px] font-bold leading-none text-white/65">S</kbd>
                </button>
              </div>
            </div>

            <div className={cn("pointer-events-auto flex items-center gap-1 rounded-xl p-1", glassSurface)}>
              {PUNCH_BTNS.map((b) => (
                <button
                  key={b.move} type="button" onPointerDown={() => onPerformMove(b.move)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[10.5px] font-semibold transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97]",
                    FOCUS_RING,
                    b.move === "hook"
                      ? "border-rose-400/50 bg-rose-500/18 text-rose-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-rose-500/28"
                      : cn("border-white/10 bg-white/[0.04] text-white/90", HOVER_CHIP),
                  )}
                >
                  <span>{b.title}</span>
                  <kbd className="rounded bg-black/35 px-1.5 py-0.5 text-[8.5px] font-bold leading-none text-white/65">{b.key}</kbd>
                </button>
              ))}
              <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-white/12" />
              <button
                type="button" onPointerDown={() => onPerformMove("special")}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[10.5px] font-bold transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97]",
                  FOCUS_RING,
                  specialReady
                    ? "border-amber-300/80 bg-amber-400/22 text-amber-100"
                    : "border-white/8 bg-white/[0.03] text-white/45",
                )}
              >
                <Zap className={cn("h-3.5 w-3.5", specialReady ? "text-amber-300" : "text-white/40")} aria-hidden="true" />
                <span>{specialReady ? "Super" : `${Math.round(mine.special)}%`}</span>
                <kbd className="rounded bg-black/35 px-1.5 py-0.5 text-[8.5px] font-bold leading-none text-white/65">SPC</kbd>
              </button>
            </div>
          </div>

          {/* Touch-Only Mobile Footwork Pad & Punch Circles */}
          <div className="pointer-events-none absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] z-30 select-none [@media(hover:hover)_and_(pointer:fine)]:hidden [@media(max-height:520px)]:bottom-[max(0.45rem,env(safe-area-inset-bottom))]">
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
            </div>
          </div>

          <div className="pointer-events-none absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-end gap-2 select-none [@media(hover:hover)_and_(pointer:fine)]:hidden [@media(max-height:520px)]:bottom-[max(0.45rem,env(safe-area-inset-bottom))] [@media(max-height:520px)]:gap-1.5">
            <div className="pointer-events-auto flex items-center gap-2 [@media(max-height:520px)]:gap-1.5">
              <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={() => onPerformMove("dodge")} className={cn("flex h-12 w-12 flex-col items-center justify-center rounded-full border border-white/30 bg-slate-950/82 text-white active:scale-95 [@media(max-height:520px)]:h-10 [@media(max-height:520px)]:w-10", uiFx.backdropBlur && "bg-slate-950/70 backdrop-blur-sm")}>
                <Wind className="h-3.5 w-3.5 text-sky-300 [@media(max-height:520px)]:h-3 [@media(max-height:520px)]:w-3" aria-hidden="true" />
                <span className="font-mono text-[8px] font-bold leading-none">SLIP</span>
              </button>
              <button
                type="button" style={{ touchAction: "manipulation" }} onPointerDown={() => onPerformMove("special")}
                className={cn(
                  "flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 transition-transform active:scale-95 [@media(max-height:520px)]:h-11 [@media(max-height:520px)]:w-11",
                  uiFx.backdropBlur && "backdrop-blur-sm",
                  specialReady ? "border-amber-300 bg-amber-400 text-slate-950" : "border-white/25 bg-slate-950/80 text-white/65",
                )}
              >
                <Zap className="h-4 w-4 [@media(max-height:520px)]:h-3.5 [@media(max-height:520px)]:w-3.5" aria-hidden="true" />
                <span className="font-mono text-[7.5px] font-black leading-none">SUPER</span>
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
              </button>
              {PUNCH_BTNS.map((b) => (
                <button key={b.move} type="button" style={{ touchAction: "manipulation" }} onPointerDown={() => onPerformMove(b.move)} className={cn("flex flex-col items-center justify-center rounded-full border-2 active:scale-95", uiFx.backdropBlur && "backdrop-blur-sm", b.cls)}>
                  <span className="font-mono text-[10px] font-black">{b.label}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="pointer-events-none absolute right-4 bottom-4 left-4 z-30 flex justify-center">
          <p className={cn("rounded-xl px-3.5 py-1.5 font-mono text-[11px] text-white/80", glassSurface)}>
            Ringside · {snap.blue.name} vs {snap.red.name}
          </p>
        </div>
      )}
    </>
  );
}
