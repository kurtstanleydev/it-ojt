"use client";

import { Bot, Layers, Play, RotateCcw, Sparkles, UserMinus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UnoCardFace } from "@/components/world/world-uno-card";
import type { UnoSetupMode } from "@/components/world/world-uno-fx";
import { UnoWinHero } from "@/components/world/world-win-celebration";
import { canPlayUnoCard, type UnoCard, type UnoMatchState, type UnoPlayer } from "@/lib/world/games/uno-engine";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const PREVIEW_CARDS: readonly UnoCard[] = [
  { id: "p1", color: "red", value: "7" },
  { id: "p2", color: "blue", value: "reverse" },
  { id: "p3", color: "yellow", value: "draw2" },
  { id: "p4", color: "wild", value: "wild4" },
];

export function UnoPreMatchSetup({
  match,
  setupMode,
  soloSeats,
  handSize,
  isHost,
  selfJoined,
  openOnlineMatch,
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
  const previewSeats = setupMode === "solo"
    ? Array.from({ length: soloSeats }, (_, i) => ({
        id: `solo-${i}`,
        name: i === 0 ? "You" : `Bot ${i}`,
        isBot: i > 0,
      }))
    : Array.from({ length: 4 }, (_, i) => match.players[i] ?? null);

  return (
    <div className="m-auto flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0B0D10]/96 text-zinc-100 shadow-2xl">
      {/* Top Felt Table Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5 sm:px-5 sm:py-3 [@media(max-height:520px)]:py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Layers className="h-4 w-4 shrink-0 text-rose-500" aria-hidden="true" />
          <span className="truncate font-mono text-xs font-bold tracking-[0.14em] uppercase text-white">
            Playroom · UNO Table
          </span>
        </div>
        <span className="shrink-0 font-mono text-[11px] text-zinc-400 tabular-nums">
          {effectiveSeats}P · {handSize} Cards
        </span>
      </div>

      {/* 2-Column Card Table Split */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto overscroll-contain p-3.5 sm:gap-5 sm:p-5 lg:grid-cols-12 [@media(max-height:520px)]:grid-cols-12 [@media(max-height:520px)]:gap-3 [@media(max-height:520px)]:p-3">
        {/* Left: Overhead Felt Card Table + Fanned Preview Deck */}
        <div className="min-w-0 space-y-3 lg:col-span-7 [@media(max-height:520px)]:col-span-6">
          {setupMode === "solo" && openOnlineMatch && onJoinOpenOnline ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-3 py-2 sm:px-3.5">
              <span className="min-w-0 truncate text-xs font-semibold text-white">
                {openOnlineMatch.players[0]?.name ?? "Teammate"} · {openOnlineMatch.players.length}/4 seated
              </span>
              <button
                type="button"
                onClick={onJoinOpenOnline}
                className="h-8 shrink-0 touch-manipulation rounded-lg bg-emerald-500 px-2.5 font-mono text-[10.5px] font-bold text-zinc-950 hover:bg-emerald-400 active:scale-95"
              >
                Join Seat
              </button>
            </div>
          ) : null}

          <div className="relative flex min-h-[168px] flex-col items-center justify-between overflow-hidden rounded-2xl border border-emerald-500/25 bg-[radial-gradient(ellipse_at_center,#144636_0%,#0B261E_75%,#081914_100%)] p-3 sm:min-h-[210px] sm:p-4 [@media(max-height:520px)]:min-h-[136px] [@media(max-height:520px)]:p-2.5">
            {/* Top Seat */}
            <div className="flex items-center gap-2">
              {previewSeats[1] ? (
                <span className="inline-flex max-w-[160px] items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-2.5 py-1 font-mono text-[10.5px] text-zinc-100 sm:px-3 sm:text-[11px]">
                  {previewSeats[1].isBot ? <Bot className="h-3 w-3 shrink-0 text-amber-400" /> : <Users className="h-3 w-3 shrink-0 text-emerald-400" />}
                  <span className="truncate">{previewSeats[1].name}</span>
                </span>
              ) : (
                <span className="rounded-full border border-dashed border-white/20 px-3 py-1 font-mono text-[10.5px] text-zinc-400">Open Seat #2</span>
              )}
            </div>

            {/* Middle Row: Side Seats + Fanned UNO Cards */}
            <div className="flex w-full items-center justify-between gap-1.5 py-2 sm:gap-2 sm:py-3">
              <div className="min-w-0 flex-1 text-left">
                {previewSeats[2] ? (
                  <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-white/15 bg-black/50 px-2 py-1 font-mono text-[10px] text-zinc-100 sm:px-2.5 sm:text-[10.5px]">
                    {previewSeats[2].isBot ? <Bot className="h-3 w-3 shrink-0 text-amber-400" /> : <Users className="h-3 w-3 shrink-0 text-emerald-400" />}
                    <span className="truncate">{previewSeats[2].name}</span>
                  </span>
                ) : setupMode === "online" ? (
                  <span className="inline-block truncate rounded-full border border-dashed border-white/20 px-2 py-1 font-mono text-[9.5px] text-zinc-400 sm:px-2.5 sm:text-[10px]">Seat #3</span>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center justify-center -space-x-5 sm:-space-x-4">
                {PREVIEW_CARDS.map((card, i) => (
                  <div
                    key={card.id}
                    style={{ transform: `rotate(${(i - 1.5) * 9}deg)` }}
                    className="pointer-events-none scale-[0.64] sm:scale-75 [@media(max-height:520px)]:scale-[0.58]"
                  >
                    <UnoCardFace card={card} size="sm" />
                  </div>
                ))}
              </div>

              <div className="min-w-0 flex-1 text-right">
                {previewSeats[3] ? (
                  <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-white/15 bg-black/50 px-2 py-1 font-mono text-[10px] text-zinc-100 sm:px-2.5 sm:text-[10.5px]">
                    {previewSeats[3].isBot ? <Bot className="h-3 w-3 shrink-0 text-amber-400" /> : <Users className="h-3 w-3 shrink-0 text-emerald-400" />}
                    <span className="truncate">{previewSeats[3].name}</span>
                  </span>
                ) : setupMode === "online" ? (
                  <span className="inline-block truncate rounded-full border border-dashed border-white/20 px-2 py-1 font-mono text-[9.5px] text-zinc-400 sm:px-2.5 sm:text-[10px]">Seat #4</span>
                ) : null}
              </div>
            </div>

            {/* Bottom Self Seat */}
            <div className="flex items-center gap-2">
              {previewSeats[0] ? (
                <span className="inline-flex max-w-[160px] items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-amber-200 sm:px-3 sm:text-[11px]">
                  <Users className="h-3 w-3 shrink-0" />
                  <span className="truncate">{previewSeats[0].name}</span>
                </span>
              ) : (
                <span className="rounded-full border border-dashed border-white/20 px-3 py-1 font-mono text-[10.5px] text-zinc-400">Seat #1</span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Table Rules & Online Seat Controls */}
        <div className="min-w-0 space-y-3.5 sm:space-y-4 lg:col-span-5 lg:border-l lg:border-white/10 lg:pl-5 [@media(max-height:520px)]:col-span-6 [@media(max-height:520px)]:space-y-2.5 [@media(max-height:520px)]:border-l [@media(max-height:520px)]:border-white/10 [@media(max-height:520px)]:pl-3">
          <section className="space-y-1.5">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">Mode</p>
            <div className="grid grid-cols-2 gap-2">
              {([{ id: "solo", label: "Solo vs Bots" }, { id: "online", label: "Online Table" }] as const).map((m) => (
                <button key={m.id} type="button" aria-pressed={setupMode === m.id} onClick={() => onSelectMode(m.id)}
                  className={cn("h-9 rounded-lg border text-xs font-semibold transition-colors active:scale-[0.98]", setupMode === m.id ? "border-rose-500/80 bg-rose-500/15 text-white" : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25")}>
                  {m.label}
                </button>
              ))}
            </div>
          </section>

          {setupMode === "solo" ? (
            <section className="space-y-1.5">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">Table Size</p>
              <div className="grid grid-cols-3 gap-2">
                {([2, 3, 4] as const).map((seats) => (
                  <button key={seats} type="button" aria-pressed={soloSeats === seats} onClick={() => onSelectSoloSeats(seats)}
                    className={cn("h-9 rounded-lg border font-mono text-xs font-semibold transition-colors active:scale-[0.98]", soloSeats === seats ? "border-rose-500/80 bg-rose-500/15 text-white" : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25")}>
                    {seats}P
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <section className="space-y-1.5">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">Starting Hand</p>
            <div className="grid grid-cols-2 gap-2">
              {([{ id: 7, label: "7 Classic" }, { id: 5, label: "5 Turbo" }] as const).map((h) => (
                <button key={h.id} type="button" disabled={setupMode === "online" && !isHost} aria-pressed={handSize === h.id} onClick={() => onSelectHandSize(h.id)}
                  className={cn("h-9 rounded-lg border text-xs font-semibold transition-colors active:scale-[0.98] disabled:opacity-50", handSize === h.id ? "border-rose-500/80 bg-rose-500/15 text-white" : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25")}>
                  {h.label}
                </button>
              ))}
            </div>
          </section>

          {setupMode === "online" ? (
            <section className="space-y-1.5">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">Seated Players</p>
              <div className="grid grid-cols-2 gap-1.5">
                {Array.from({ length: 4 }, (_, idx) => {
                  const p = match.players[idx];
                  if (!p) {
                    return (
                      <div key={`empty-${idx}`} className="flex h-8 items-center justify-between rounded-lg border border-dashed border-white/15 px-2.5 text-[11px] text-zinc-500">
                        <span>Open</span>
                        <span className="font-mono text-[10px]">#{idx + 1}</span>
                      </div>
                    );
                  }
                  return (
                    <div key={p.id} className="flex h-8 items-center justify-between gap-1 rounded-lg border border-white/12 bg-[#111419] px-2.5">
                      <span className="truncate text-[11px] font-medium text-zinc-100">{p.name}</span>
                      {isHost && p.isBot ? (
                        <button
                          type="button"
                          onClick={() => onRemoveBot(p.id)}
                          aria-label={`Remove ${p.name}`}
                          className="rounded p-0.5 text-zinc-400 hover:bg-white/10 hover:text-rose-400"
                        >
                          <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="font-mono text-[10px] text-zinc-500">#{idx + 1}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      </div>

      {/* Pinned Bottom Deal Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0B0D10] px-3.5 py-2.5 sm:px-5 sm:py-3 [@media(max-height:520px)]:px-3.5 [@media(max-height:520px)]:py-2">
        <div className="flex items-center gap-2">
          {setupMode === "online" && !selfJoined ? (
            <button
              type="button"
              onClick={onJoinTable}
              className="inline-flex h-8 items-center rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-white hover:bg-white/10"
            >
              Join Table
            </button>
          ) : null}
          {setupMode === "online" && isHost && match.players.length < 4 ? (
            <button
              type="button"
              onClick={onAddBot}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-white hover:bg-white/10"
            >
              <Bot className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              Add Bot
            </button>
          ) : null}
          <span className="font-mono text-xs text-zinc-400 tabular-nums">
            {setupMode === "solo" ? `${soloSeats} Players · ${handSize} Cards` : `${match.players.length}/4 Seated`}
          </span>
        </div>

        {setupMode === "solo" || isHost ? (
          <button
            type="button"
            onClick={onDealMatch}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-600 px-4 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-rose-500 active:scale-[0.98]"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Deal Cards ({effectiveSeats}P)
          </button>
        ) : (
          <span className="font-mono text-xs text-zinc-400">Waiting for host…</span>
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
      <div className={cn("relative flex max-h-[94dvh] w-full max-w-[360px] flex-col items-center gap-3 overflow-y-auto overscroll-contain rounded-2xl border border-amber-300/45 p-4 text-center sm:p-5 [@media(max-height:520px)]:gap-2 [@media(max-height:520px)]:p-3.5", uiFx.panelSurfaceClass)}>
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
