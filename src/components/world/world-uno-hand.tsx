"use client";

import { ArrowUpDown, Sparkles } from "lucide-react";
import { useMemo, useState, type CSSProperties, type RefObject } from "react";
import { UNO_CARD_PALETTE, UnoCardFace, UnoDirectionRing } from "@/components/world/world-uno-card";
import { hashUnoCardAngle, resolveUnoFlightMs, type UnoFxState } from "@/components/world/world-uno-fx";
import { canPlayUnoCard, type UnoCard, type UnoColor, type UnoMatchState, type UnoPlayer } from "@/lib/world/games/uno-engine";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const COLOR_ORDER: Record<UnoCard["color"], number> = {
  red: 0,
  yellow: 1,
  green: 2,
  blue: 3,
  wild: 4,
};

const VALUE_ORDER: Record<UnoCard["value"], number> = {
  "0": 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9,
  skip: 10, reverse: 11, draw2: 12, wild: 13, wild4: 14,
};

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
  newlyDrawnIds,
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
  newlyDrawnIds: ReadonlySet<string>;
  isShaking: boolean;
  uiFx: WorldUiFxProfile;
  onPlayCard: (card: UnoCard, sourceEl: HTMLElement | null) => void;
  onCallUno: () => void;
}) {
  const [sortByColor, setSortByColor] = useState(false);

  const displayedHand = useMemo(() => {
    const hand = selfPlayer?.hand ?? [];
    if (!sortByColor) return hand;
    return [...hand].sort((a, b) => {
      const cDiff = COLOR_ORDER[a.color] - COLOR_ORDER[b.color];
      if (cDiff !== 0) return cDiff;
      return VALUE_ORDER[a.value] - VALUE_ORDER[b.value];
    });
  }, [selfPlayer?.hand, sortByColor]);

  const playableCount = useMemo(() => {
    if (!isMyTurn || !selfPlayer) return 0;
    return selfPlayer.hand.filter((c) => canPlayUnoCard(c, topCard, match.activeColor)).length;
  }, [isMyTurn, selfPlayer, topCard, match.activeColor]);

  const selfInitials = currentUserName.split(/\s+/).slice(0, 2).map((s) => s[0]?.toUpperCase() ?? "").join("");
  const handLen = displayedHand.length;
  const overlapClass = handLen >= 11 ? "-ml-7 sm:-ml-6" : handLen >= 8 ? "-ml-5 sm:-ml-4" : "-ml-3 sm:-ml-2.5";
  const isUrgentUno = Boolean(canShoutUno && handLen === 1);
  const unoActiveCta = canShoutUno || hasCatchableOpponent || highlightUnoPractice;

  return (
    <div className={cn("relative z-20 flex items-end justify-between gap-2 pt-1", isShaking && uiFx.microMotion && "uno-seat-shake")}>
      <div className="hidden shrink-0 flex-col items-center gap-1 sm:flex [@media(max-height:520px)]:hidden">
        <div
          className={cn(
            "relative flex h-13 w-13 items-center justify-center rounded-xl border-2 bg-emerald-700 font-mono text-sm font-black text-white",
            uiFx.cardShadows && "shadow-lg",
            uiFx.microMotion && "transition-[transform,border-color,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
            isMyTurn ? "scale-105 border-amber-300 ring-4 ring-amber-400/55" : "border-white/35 opacity-85",
          )}
        >
          {selfInitials || "YOU"}
          {selfPlayer ? (
            <span
              key={handLen}
              className={cn(
                "absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-white/60 bg-zinc-950 px-1 font-mono text-[10px] font-black tabular-nums text-white",
                uiFx.microMotion && "uno-badge-bump",
              )}
            >
              {handLen}
            </span>
          ) : null}
        </div>
        <span className="max-w-[92px] truncate rounded-full bg-black/55 px-2 py-0.5 text-[10.5px] font-bold text-white">
          {currentUserName}
        </span>
      </div>

      {selfPlayer ? (
        <div className="flex min-w-0 flex-1 flex-col items-center">
          <div className="mb-1 flex max-w-full items-center gap-1.5 [@media(max-height:520px)]:mb-0.5">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 truncate rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold [@media(max-height:520px)]:text-[9px]",
                uiFx.microMotion && "transition-colors duration-200",
                isMyTurn
                  ? hasPlayableCard
                    ? "border-amber-300/55 bg-amber-400/20 text-amber-100"
                    : "border-rose-300/50 bg-rose-500/20 text-rose-100"
                  : "border-white/15 bg-black/50 text-emerald-100/90",
              )}
            >
              {isMyTurn ? (
                hasPlayableCard ? `Your turn · ${playableCount} playable` : "No match — tap Draw Pile"
              ) : (
                `${currentActorName}'s turn`
              )}
            </span>

            {handLen >= 3 ? (
              <button
                type="button"
                aria-pressed={sortByColor}
                onClick={() => setSortByColor((v) => !v)}
                title="Sort hand by color and value"
                className={cn(
                  "inline-flex h-6 shrink-0 touch-manipulation items-center gap-1 rounded-full border px-2 font-mono text-[9.5px] font-bold transition-[background-color,border-color,color,transform] duration-150 active:scale-95",
                  sortByColor
                    ? "border-amber-300/70 bg-amber-400/25 text-amber-100"
                    : "border-white/20 bg-black/45 text-white/75 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/40 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white",
                )}
              >
                <ArrowUpDown className="h-2.5 w-2.5" aria-hidden="true" />
                <span>{sortByColor ? "Sorted" : "Sort"}</span>
              </button>
            ) : null}
          </div>

          <div className="w-full overflow-x-auto px-3 pb-1 pt-5 [scrollbar-width:none] [@media(max-height:520px)]:pb-0 [@media(max-height:520px)]:pt-2">
            <div className="mx-auto flex w-max items-end justify-center px-2">
              {displayedHand.map((card, idx) => {
                const playable = isMyTurn && canPlayUnoCard(card, topCard, match.activeColor);
                const isNewDraw = newlyDrawnIds.has(card.id);
                const mid = (handLen - 1) / 2;
                const fanAngle = Math.max(-18, Math.min(18, (idx - mid) * 3.1));
                const arcDrop = Math.min(14, Math.abs(idx - mid) * 2.1);
                return (
                  <button
                    key={`${dealSeq}-${card.id}`}
                    type="button"
                    disabled={!playable}
                    onClick={(e) => onPlayCard(card, e.currentTarget)}
                    aria-label={`Play ${card.color} ${card.value}`}
                    style={{
                      transform: `translate3d(0, ${playable ? arcDrop - 9 : arcDrop + 3}px, 0) rotate(${fanAngle}deg)`,
                      transition: uiFx.microMotion
                        ? "transform 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms cubic-bezier(0.22, 1, 0.36, 1)"
                        : undefined,
                    }}
                    className={cn(
                      "group relative shrink-0 touch-manipulation focus-visible:z-30 focus-visible:outline-none",
                      idx > 0 && overlapClass,
                      playable
                        ? "z-10 cursor-pointer [@media(hover:hover)_and_(pointer:fine)]:hover:z-30"
                        : "cursor-not-allowed opacity-50 saturate-75",
                    )}
                  >
                    <div
                      style={
                        !isNewDraw && uiFx.dealStagger
                          ? { animationDelay: `${Math.min(idx, 10) * 55}ms` }
                          : undefined
                      }
                      className={cn(
                        isNewDraw && uiFx.microMotion
                          ? "uno-card-draw-in"
                          : uiFx.dealStagger
                            ? "uno-card-deal"
                            : undefined,
                      )}
                    >
                      <UnoCardFace
                        card={card}
                        size="lg"
                        uiFx={uiFx}
                        className={cn(
                          uiFx.microMotion && "transition-transform duration-180 ease-[cubic-bezier(0.23,1,0.32,1)]",
                          playable && "ring-2 ring-amber-300",
                          isNewDraw && "ring-2 ring-emerald-300",
                          playable && uiFx.ambientGlow && "shadow-[0_0_20px_rgba(250,204,21,0.52)]",
                          playable && uiFx.microMotion && "group-active:scale-[0.95] [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.06]",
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
              "inline-flex h-12 touch-manipulation items-center gap-1.5 rounded-full border-2 border-amber-200 bg-linear-to-b from-red-500 to-red-700 px-4 font-sans text-xs font-black italic tracking-wide text-amber-200 sm:h-14 sm:px-5 sm:text-sm [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:text-xs",
              uiFx.microMotion && "animate-pulse transition-transform duration-150 active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:scale-105",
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
            className="inline-flex h-10 touch-manipulation flex-col items-center justify-center rounded-full border border-white/25 bg-black/45 px-3.5 font-mono leading-none text-white/75 transition-[border-color,color,transform] duration-150 active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:border-amber-300/60 [@media(hover:hover)_and_(pointer:fine)]:hover:text-amber-200"
          >
            <span className="text-[10.5px] font-black">UNO</span>
            <span className="mt-0.5 text-[8px] font-semibold text-white/50">≤2 cards</span>
          </button>
        )}
      </div>
    </div>
  );
}

export function UnoDiscardStage({
  discardPileRef,
  recentDiscards,
  activeColor,
  direction,
  fx,
  uiFx,
}: {
  discardPileRef: RefObject<HTMLDivElement | null>;
  recentDiscards: readonly UnoCard[];
  activeColor: UnoColor;
  direction: 1 | -1;
  fx: UnoFxState;
  uiFx: WorldUiFxProfile;
}) {
  const activeColorPal = UNO_CARD_PALETTE[activeColor];
  const flightMs = resolveUnoFlightMs(uiFx);
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center">
      <UnoDirectionRing activeColor={activeColor} direction={direction} reverseSeq={fx.reverseSeq} uiFx={uiFx} />
      <div
        ref={discardPileRef}
        className="relative flex h-[116px] w-[104px] items-center justify-center sm:h-[146px] sm:w-[126px] [@media(max-height:520px)]:h-[82px] [@media(max-height:520px)]:w-[74px]"
      >
        {uiFx.cardFlightAnim && fx.playFrom ? (
          <span
            key={`ring-${fx.seq}`}
            aria-hidden="true"
            style={{ borderColor: activeColorPal.bright }}
            className="uno-impact-ring pointer-events-none absolute h-20 w-20 rounded-full border-3 sm:h-24 sm:w-24"
          />
        ) : null}
        {recentDiscards.map((card, i) => {
          const isTop = i === recentDiscards.length - 1;
          const shiftX = isTop ? 0 : (i - 1) * 7;
          const shiftY = isTop ? 0 : i === 0 ? 5 : -4;
          const rot = hashUnoCardAngle(card.id, i);
          const flyThis = isTop && uiFx.cardFlightAnim && fx.playFrom && fx.playCardId === card.id;
          const useCustomOrigin = Boolean(flyThis && fx.playOrigin);
          return (
            <div
              key={card.id}
              style={
                useCustomOrigin && fx.playOrigin
                  ? ({
                      zIndex: i + 2,
                      "--uno-dur": `${flightMs}ms`,
                      "--uno-end-rot": `${rot}deg`,
                      "--uno-from-x": `${fx.playOrigin.dx}px`,
                      "--uno-from-y": `${fx.playOrigin.dy}px`,
                      "--uno-from-rot": `${fx.playOrigin.rot}deg`,
                    } as CSSProperties)
                  : flyThis
                    ? ({
                        zIndex: i + 2,
                        "--uno-dur": `${flightMs}ms`,
                        "--uno-end-rot": `${rot}deg`,
                      } as CSSProperties)
                    : { transform: `translate(${shiftX}px, ${shiftY}px) rotate(${rot}deg)`, zIndex: i + 1 }
              }
              className={cn(
                "absolute",
                useCustomOrigin ? "uno-fly-custom" : flyThis ? `uno-fly-${fx.playFrom}` : isTop && "scale-[1.03]",
              )}
            >
              <UnoCardFace card={card} size="md" uiFx={uiFx} />
            </div>
          );
        })}
      </div>
      <div className={cn("relative z-10 mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-3 py-0.5 font-mono text-[10.5px] font-bold", uiFx.backdropBlur && "backdrop-blur-xs")}>
        <span
          className="h-2.5 w-2.5 rounded-full ring-1 ring-white/70 transition-colors duration-300"
          style={{ backgroundColor: activeColorPal.fill }}
        />
        <span className="uppercase">{activeColorPal.label}</span>
        <span className="text-white/40">·</span>
        <span className="text-emerald-200">{direction === 1 ? "CW" : "CCW"}</span>
      </div>
    </div>
  );
}
