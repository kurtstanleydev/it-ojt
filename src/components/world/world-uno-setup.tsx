"use client";

import { Bot, Play, RotateCcw, Sparkles, UserMinus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  GameOpenInviteBanner,
  GameSegmentedControl,
  GameSettingRow,
} from "@/components/world/world-game-launcher";
import { GAME_THEME_SPECS, GameThemeHeaderArt } from "@/components/world/world-game-themes";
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

  const unoTheme = GAME_THEME_SPECS.uno;

  return (
    <div
      className={cn(
        "m-auto flex max-h-full w-full max-w-[432px] flex-col overflow-hidden rounded-2xl border bg-surface text-foreground [@media(max-height:520px)]:max-w-[540px]",
        unoTheme.cardRingClass,
        uiFx.cardShadows && "shadow-[var(--shadow-popover)]",
      )}
    >
      <div
        className={cn(
          "relative flex shrink-0 items-center justify-between overflow-hidden border-b px-5 py-4 text-white [@media(max-height:520px)]:px-4 [@media(max-height:520px)]:py-2.5",
          unoTheme.headerBg,
          unoTheme.headerBorder,
        )}
      >
        <GameThemeHeaderArt theme="uno" className="right-3" />
        <div className="relative z-10 min-w-0">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-white/75">
            {unoTheme.venueLabel}
          </p>
          <h2 className="mt-0.5 text-[17px] font-bold tracking-[-0.02em] text-white [@media(max-height:520px)]:text-[15px]">
            UNO Table
          </h2>
        </div>
      </div>

      {setupMode === "solo" && openOnlineMatch && onJoinOpenOnline ? (
        <GameOpenInviteBanner
          theme="uno"
          text={`${openOnlineMatch.players[0]?.name ?? "Teammate"} · ${openOnlineMatch.players.length}/4 seated`}
          actionLabel="Join Seat"
          onJoin={onJoinOpenOnline}
        />
      ) : null}

      <div className="divide-y divide-border/70 overflow-y-auto px-5 py-1 [@media(max-height:520px)]:px-4">
        <GameSettingRow label="Mode">
          <GameSegmentedControl
            theme="uno"
            ariaLabel="UNO mode"
            value={setupMode}
            onChange={onSelectMode}
            className="sm:w-[196px]"
            options={[
              { id: "solo", label: "Solo vs Bots" },
              { id: "online", label: "Online" },
            ]}
          />
        </GameSettingRow>

        {setupMode === "solo" ? (
          <GameSettingRow label="Table size">
            <GameSegmentedControl
              theme="uno"
              ariaLabel="UNO player count"
              value={String(soloSeats) as "2" | "3" | "4"}
              onChange={(v) => onSelectSoloSeats(Number(v) as 2 | 3 | 4)}
              className="sm:w-[180px]"
              options={[
                { id: "2", label: "2P" },
                { id: "3", label: "3P" },
                { id: "4", label: "4P" },
              ]}
            />
          </GameSettingRow>
        ) : null}

        <GameSettingRow label="Starting hand">
          <GameSegmentedControl
            theme="uno"
            ariaLabel="UNO starting hand size"
            value={String(handSize) as "7" | "5"}
            disabled={setupMode === "online" && !isHost}
            onChange={(v) => onSelectHandSize(v === "5" ? 5 : 7)}
            className="sm:w-[196px]"
            options={[
              { id: "7", label: "7 Classic" },
              { id: "5", label: "5 Turbo" },
            ]}
          />
        </GameSettingRow>

        {setupMode === "online" ? (
          <div className="grid grid-cols-2 gap-1.5 py-3">
            {Array.from({ length: 4 }, (_, idx) => {
              const p = match.players[idx];
              if (!p) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="flex h-9 items-center justify-between rounded-lg border border-dashed border-border bg-canvas px-2.5 text-xs text-muted-foreground"
                  >
                    <span>Open seat</span>
                    <span className="font-mono text-[10px]">#{idx + 1}</span>
                  </div>
                );
              }
              return (
                <div
                  key={p.id}
                  className="flex h-9 items-center justify-between gap-1.5 rounded-lg border border-border bg-canvas px-2.5"
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    {p.isBot ? (
                      <Bot className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    ) : (
                      <Users className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                    )}
                    <span className="truncate text-xs font-medium text-foreground">{p.name}</span>
                  </div>
                  {isHost && p.isBot ? (
                    <button
                      type="button"
                      onClick={() => onRemoveBot(p.id)}
                      aria-label={`Remove ${p.name}`}
                      className="rounded p-1 text-muted-foreground hover:bg-subtle hover:text-destructive"
                    >
                      <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    <span className="font-mono text-[10px] text-muted-foreground">#{idx + 1}</span>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-canvas/65 px-5 py-3 [@media(max-height:520px)]:px-4 [@media(max-height:520px)]:py-2.5">
        <div className="flex items-center gap-1.5">
          {setupMode === "online" && !selfJoined ? (
            <button
              type="button"
              onClick={onJoinTable}
              className="inline-flex h-8 items-center rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-subtle"
            >
              Join Table
            </button>
          ) : null}
          {setupMode === "online" && isHost && match.players.length < 4 ? (
            <button
              type="button"
              onClick={onAddBot}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-subtle"
            >
              <Bot className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              Add Bot
            </button>
          ) : null}
          {setupMode === "solo" ? (
            <span className="text-xs text-muted-foreground tabular-nums">
              {soloSeats} players · {handSize} cards
            </span>
          ) : (
            <span className="text-xs text-muted-foreground tabular-nums">
              {match.players.length}/4 seated
            </span>
          )}
        </div>
        {setupMode === "solo" || isHost ? (
          <button
            type="button"
            onClick={onDealMatch}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors active:scale-[0.98]",
              unoTheme.ctaClass,
            )}
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Deal Cards ({effectiveSeats}P)
          </button>
        ) : (
          <span className="text-xs text-muted-foreground">Waiting for host…</span>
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
