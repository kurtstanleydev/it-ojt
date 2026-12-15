"use client";

import { Bot, Play, RotateCcw, Sparkles, UserMinus, Users, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UnoCardFace } from "@/components/world/world-uno-card";
import type { UnoSetupMode } from "@/components/world/world-uno-fx";
import { UnoWinHero } from "@/components/world/world-win-celebration";
import { canPlayUnoCard, type UnoCard, type UnoMatchState, type UnoPlayer } from "@/lib/world/games/uno-engine";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

export function UnoPreMatchSetup({
  match,
  setupMode,
  soloSeats,
  handSize,
  isHost,
  selfJoined,
  openOnlineMatch,
  uiFx,
  onSelectMode,
  onSelectSoloSeats,
  onSelectHandSize,
  onJoinOpenOnline,
  onJoinTable,
  onAddBot,
  onRemoveBot,
  onDealMatch,
}: {
  match: UnoMatchState;
  setupMode: UnoSetupMode;
  soloSeats: 2 | 3 | 4;
  handSize: 5 | 7;
  isHost: boolean;
  selfJoined: boolean;
  openOnlineMatch?: UnoMatchState | null;
  uiFx: WorldUiFxProfile;
  onSelectMode: (mode: UnoSetupMode) => void;
  onSelectSoloSeats: (seats: 2 | 3 | 4) => void;
  onSelectHandSize: (size: 5 | 7) => void;
  onJoinOpenOnline?: () => void;
  onJoinTable: () => void;
  onAddBot: () => void;
  onRemoveBot: (id: string) => void;
  onDealMatch: () => void;
}) {
  const effectiveSeats = setupMode === "solo" ? soloSeats : Math.max(2, match.players.length);

  return (
    <div
      className={cn(
        "m-auto max-h-full w-full max-w-[470px] overflow-y-auto rounded-2xl border border-white/20 p-3.5 sm:p-5 [@media(max-height:520px)]:max-w-[580px] [@media(max-height:520px)]:p-2.5",
        uiFx.panelSurfaceClass,
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="-rotate-6 inline-flex h-8 items-center rounded-lg border-2 border-white bg-red-600 px-2.5 font-sans text-sm font-black italic text-amber-300">
            UNO
          </span>
          <div>
            <h2 className="text-sm font-bold leading-tight text-white">Playroom UNO Setup</h2>
            <p className="font-mono text-[10px] text-emerald-300/90">
              Choose table mode &amp; hand size before dealing
            </p>
          </div>
        </div>
        <span className="rounded-full border border-white/15 bg-white/8 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-white/75">
          {uiFx.quality}
        </span>
      </div>

      {setupMode === "solo" && openOnlineMatch && onJoinOpenOnline ? (
        <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-3 py-2">
          <div className="min-w-0">
            <p className="font-mono text-[9.5px] font-black tracking-wider text-emerald-300 uppercase">
              Open Online Table
            </p>
            <p className="truncate text-xs font-bold text-white">
              {openOnlineMatch.players[0]?.name ?? "Teammate"} · {openOnlineMatch.players.length}/4 seated
            </p>
          </div>
          <Button type="button" size="sm" onClick={onJoinOpenOnline} className="h-8 shrink-0 bg-emerald-400 font-black text-zinc-950 hover:bg-emerald-300">
            Join Seat
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white/8 p-1">
        <button
          type="button"
          onClick={() => onSelectMode("solo")}
          className={cn(
            "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg font-mono text-[11px] font-bold transition-colors",
            setupMode === "solo" ? "bg-amber-400 text-zinc-950" : "text-white/80 hover:bg-white/10",
          )}
        >
          <Bot className="h-3.5 w-3.5" aria-hidden="true" />
          Solo vs Bots
        </button>
        <button
          type="button"
          onClick={() => onSelectMode("online")}
          className={cn(
            "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg font-mono text-[11px] font-bold transition-colors",
            setupMode === "online" ? "bg-emerald-400 text-zinc-950" : "text-white/80 hover:bg-white/10",
          )}
        >
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          Online Table
        </button>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-white/12 bg-white/5 p-2">
          <p className="mb-1.5 font-mono text-[9.5px] font-bold tracking-wider text-white/60 uppercase">
            {setupMode === "solo" ? "Table Size" : "Seats Filled"}
          </p>
          {setupMode === "solo" ? (
            <div className="grid grid-cols-3 gap-1">
              {([2, 3, 4] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onSelectSoloSeats(n)}
                  className={cn(
                    "h-7 rounded-md font-mono text-[11px] font-black transition-colors",
                    soloSeats === n ? "bg-white text-zinc-950" : "bg-white/10 text-white/80 hover:bg-white/18",
                  )}
                >
                  {n}P
                </button>
              ))}
            </div>
          ) : (
            <p className="flex h-7 items-center font-mono text-xs font-bold text-emerald-300 tabular-nums">
              {match.players.length} / 4 joined
            </p>
          )}
        </div>

        <div className="rounded-xl border border-white/12 bg-white/5 p-2">
          <p className="mb-1.5 font-mono text-[9.5px] font-bold tracking-wider text-white/60 uppercase">
            Starting Hand
          </p>
          <div className="grid grid-cols-2 gap-1">
            {([
              { size: 7 as const, label: "7 Classic" },
              { size: 5 as const, label: "5 Turbo" },
            ] as const).map((opt) => (
              <button
                key={opt.size}
                type="button"
                disabled={setupMode === "online" && !isHost}
                onClick={() => onSelectHandSize(opt.size)}
                className={cn(
                  "inline-flex h-7 items-center justify-center gap-0.5 rounded-md font-mono text-[10.5px] font-black transition-colors",
                  handSize === opt.size ? "bg-white text-zinc-950" : "bg-white/10 text-white/80 hover:bg-white/18",
                )}
              >
                {opt.size === 5 ? <Zap className="h-2.5 w-2.5" aria-hidden="true" /> : null}
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {setupMode === "online" ? (
        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          {Array.from({ length: 4 }, (_, idx) => {
            const p = match.players[idx];
            if (!p) {
              return (
                <div key={`empty-${idx}`} className="flex h-10 items-center justify-between rounded-xl border border-dashed border-white/20 bg-white/5 px-2.5 text-[11px] text-white/45">
                  <span>Open Seat</span>
                  <span className="font-mono text-[9.5px]">#{idx + 1}</span>
                </div>
              );
            }
            return (
              <div key={p.id} className="flex h-10 items-center justify-between gap-1.5 rounded-xl border border-white/20 bg-white/10 px-2.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  {p.isBot ? <Bot className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" /> : <Users className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />}
                  <span className="truncate text-[11.5px] font-semibold text-white">{p.name}</span>
                </div>
                {isHost && p.isBot ? (
                  <button type="button" onClick={() => onRemoveBot(p.id)} aria-label={`Remove ${p.name}`} className="rounded p-1 text-white/60 hover:bg-white/15 hover:text-red-300">
                    <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <span className="font-mono text-[9.5px] text-white/55">#{idx + 1}</span>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-2.5 flex items-center justify-between rounded-xl border border-amber-300/25 bg-amber-400/10 px-3 py-2 font-mono text-[11px] text-amber-100">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            You vs {soloSeats - 1} Studio Bot{soloSeats - 1 > 1 ? "s" : ""}
          </span>
          <span className="font-bold text-amber-300">{handSize} cards each</span>
        </div>
      )}

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {setupMode === "online" && !selfJoined ? (
            <Button type="button" size="sm" onClick={onJoinTable}>Join Table</Button>
          ) : null}
          {setupMode === "online" && isHost && match.players.length < 4 ? (
            <Button type="button" size="sm" variant="outline" onClick={onAddBot} className="h-9 border-white/25 bg-white/10 text-white hover:bg-white/20">
              <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              Add Bot
            </Button>
          ) : null}
        </div>
        {setupMode === "solo" || isHost ? (
          <Button type="button" size="sm" onClick={onDealMatch} className="h-9 gap-1.5 bg-amber-400 px-4 font-black text-zinc-950 hover:bg-amber-300">
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Deal Cards ({effectiveSeats}P)
          </Button>
        ) : (
          <span className="font-mono text-[11px] text-emerald-200/80">Waiting for host to deal...</span>
        )}
      </div>
    </div>
  );
}

export function UnoBottomHandTray({
  match,
  selfPlayer,
  currentUserName,
  currentActorName,
  topCard,
  isMyTurn,
  hasPlayableCard,
  canShoutUno,
  hasCatchableOpponent,
  highlightUnoPractice = false,
  dealSeq,
  isShaking,
  uiFx,
  onPlayCard,
  onCallUno,
}: {
  match: UnoMatchState;
  selfPlayer: UnoPlayer | null;
  currentUserName: string;
  currentActorName: string;
  topCard: UnoCard | undefined;
  isMyTurn: boolean;
  hasPlayableCard: boolean;
  canShoutUno: boolean;
  hasCatchableOpponent: boolean;
  highlightUnoPractice?: boolean;
  dealSeq: number;
  isShaking: boolean;
  uiFx: WorldUiFxProfile;
  onPlayCard: (card: UnoCard) => void;
  onCallUno: () => void;
}) {
  const selfInitials = currentUserName.split(/\s+/).slice(0, 2).map((s) => s[0]?.toUpperCase() ?? "").join("");
  const handLen = selfPlayer?.hand.length ?? 0;
  const overlapClass = handLen >= 11 ? "-ml-7 sm:-ml-6" : handLen >= 8 ? "-ml-5 sm:-ml-4" : "-ml-3 sm:-ml-2.5";
  const isUrgentUno = Boolean(canShoutUno && handLen === 1);
  const unoActiveCta = canShoutUno || hasCatchableOpponent || highlightUnoPractice;

  return (
    <div className={cn("relative z-20 flex items-end justify-between gap-2 pt-1", isShaking && uiFx.microMotion && "uno-seat-shake")}>
      <div className="hidden shrink-0 flex-col items-center gap-1 sm:flex [@media(max-height:520px)]:hidden">
        <div className={cn("flex h-13 w-13 items-center justify-center rounded-xl border-2 bg-emerald-700 font-mono text-sm font-black text-white", uiFx.cardShadows && "shadow-lg", uiFx.microMotion && "transition-transform", isMyTurn ? "scale-105 border-amber-300 ring-4 ring-amber-400/55" : "border-white/35 opacity-85")}>
          {selfInitials || "YOU"}
        </div>
        <span className="max-w-[92px] truncate rounded-full bg-black/55 px-2 py-0.5 text-[10.5px] font-bold text-white">{currentUserName}</span>
      </div>

      {selfPlayer ? (
        <div className="flex min-w-0 flex-1 flex-col items-center">
          <span className="mb-1 rounded-full bg-black/50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-100 [@media(max-height:520px)]:mb-0.5 [@media(max-height:520px)]:text-[9px]">
            {isMyTurn ? (hasPlayableCard ? "Your turn — tap a highlighted card" : "No match — tap the Draw Pile") : `${currentActorName}'s turn`}
          </span>
          <div className="w-full overflow-x-auto px-3 pb-1 pt-5 [scrollbar-width:none] [@media(max-height:520px)]:pt-2 [@media(max-height:520px)]:pb-0">
            <div className="mx-auto flex w-max items-end justify-center px-1">
            {selfPlayer.hand.map((card, idx) => {
              const playable = isMyTurn && canPlayUnoCard(card, topCard, match.activeColor);
              const mid = (selfPlayer.hand.length - 1) / 2;
              const fanAngle = Math.max(-18, Math.min(18, (idx - mid) * 3.2));
              const arcDrop = Math.min(14, Math.abs(idx - mid) * 2.2);
              return (
                <button
                  key={`${dealSeq}-${card.id}`}
                  type="button"
                  disabled={!playable}
                  onClick={() => onPlayCard(card)}
                  aria-label={`Play ${card.color} ${card.value}`}
                  style={{ transform: `translateY(${playable ? arcDrop - 6 : arcDrop + 2}px) rotate(${fanAngle}deg)` }}
                  className={cn("group relative shrink-0 focus-visible:outline-none", idx > 0 && overlapClass, playable ? "cursor-pointer hover:z-30" : "cursor-not-allowed opacity-50 saturate-75")}
                >
                  <div
                    style={uiFx.dealStagger ? { animationDelay: `${Math.min(idx, 10) * 42}ms` } : undefined}
                    className={cn(uiFx.dealStagger && "uno-card-deal")}
                  >
                    <UnoCardFace
                      card={card}
                      size="lg"
                      uiFx={uiFx}
                      className={cn(
                        uiFx.microMotion && "transition-transform duration-150",
                        playable && "ring-2 ring-amber-300",
                        playable && uiFx.ambientGlow && "shadow-[0_0_18px_rgba(250,204,21,0.48)]",
                        playable && uiFx.microMotion && "group-hover:-translate-y-4 group-hover:scale-105 group-active:scale-95",
                      )}
                    />
                  </div>
                </button>
              );
            })}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 text-center font-mono text-xs text-emerald-100/80">Spectating live UNO match</div>
      )}

      <div className="flex shrink-0 flex-col items-end justify-end pb-1">
        {unoActiveCta ? (
          <button
            type="button"
            onClick={onCallUno}
            title="Shout UNO (U) or Catch a rival who forgot UNO"
            className={cn(
              "inline-flex h-12 items-center gap-1.5 rounded-full border-2 border-amber-200 bg-linear-to-b from-red-500 to-red-700 px-4 font-sans text-xs font-black italic tracking-wide text-amber-200 sm:h-14 sm:px-5 sm:text-sm [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:text-xs",
              uiFx.microMotion && "animate-pulse transition-transform hover:scale-105 active:scale-95",
              uiFx.ambientGlow && "shadow-[0_0_24px_rgba(239,68,68,0.75)]",
            )}
          >
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            {isUrgentUno ? "SHOUT UNO!" : canShoutUno ? "UNO!" : hasCatchableOpponent ? "CATCH!" : "UNO!"}
          </button>
        ) : selfPlayer?.saidUno ? (
          <span className="rounded-full border border-amber-300/60 bg-red-600/90 px-3 py-1.5 font-mono text-[10.5px] font-black text-amber-200">UNO SAFE</span>
        ) : (
          <button
            type="button"
            onClick={onCallUno}
            title="Activates when you have 1–2 cards left (or to CATCH a rival at 1 card)"
            className="inline-flex h-10 flex-col items-center justify-center rounded-full border border-white/25 bg-black/45 px-3.5 font-mono leading-none text-white/75 transition-colors hover:border-amber-300/60 hover:text-amber-200 active:scale-95"
          >
            <span className="text-[10.5px] font-black">UNO</span>
            <span className="mt-0.5 text-[8px] font-semibold text-white/50">≤2 cards</span>
          </button>
        )}
      </div>
    </div>
  );
}

export function UnoFinishedOverlay({
  match,
  currentUserId,
  isHost,
  uiFx,
  onPlayAgain,
  onBackToSetup,
  onClose,
}: {
  match: UnoMatchState;
  currentUserId: string;
  isHost: boolean;
  uiFx: WorldUiFxProfile;
  onPlayAgain: () => void;
  onBackToSetup: () => void;
  onClose: () => void;
}) {
  const winnerName = match.players.find((p) => p.id === match.winnerId)?.name ?? "Player";
  const isUserWin = match.winnerId === currentUserId;
  return (
    <div className={cn("absolute inset-0 z-30 flex items-center justify-center p-3", uiFx.scrimClass)}>
      <div className={cn("relative flex w-full max-w-[360px] flex-col items-center gap-3 overflow-hidden rounded-2xl border border-amber-300/45 p-5 text-center", uiFx.panelSurfaceClass)}>
        <UnoWinHero winnerName={winnerName} isUserWin={isUserWin} uiFx={uiFx} />
        <div className="flex w-full flex-col gap-1 rounded-xl bg-white/5 px-3 py-2 text-xs">
          {match.players.map((p) => (
            <div key={p.id} className="flex items-center justify-between font-mono text-[11px]">
              <span className={cn(p.id === match.winnerId && "font-bold text-amber-300")}>{p.name}</span>
              <span className="tabular-nums text-white/75">{p.hand.length} cards</span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {isHost ? (
            <Button type="button" size="sm" onClick={onPlayAgain} className="gap-1.5 bg-amber-400 font-black text-zinc-950 hover:bg-amber-300">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Play Again
            </Button>
          ) : null}
          <Button type="button" size="sm" variant="outline" onClick={onBackToSetup} className="border-white/25 bg-white/10 text-white hover:bg-white/20">
            Change Mode
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={onClose} className="border-white/25 bg-white/10 text-white hover:bg-white/20">
            Leave
          </Button>
        </div>
      </div>
    </div>
  );
}
