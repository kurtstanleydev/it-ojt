"use client";

import { Bot, X } from "lucide-react";
import { memo, useEffect, type CSSProperties } from "react";
import { UNO_COLORS, type UnoCard, type UnoCardColor, type UnoColor, type UnoPlayer } from "@/lib/world/games/uno-engine";
import { getWorldUiFxProfile, type WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const DEFAULT_UI_FX = getWorldUiFxProfile("balanced");

export const UNO_CARD_PALETTE: Record<
  UnoCardColor,
  { fill: string; bright: string; glow: string; label: string; keyHint: string }
> = {
  red: { fill: "#E52521", bright: "#F43F3B", glow: "rgba(229, 37, 33, 0.58)", label: "Red", keyHint: "R" },
  yellow: { fill: "#EAB308", bright: "#FACC15", glow: "rgba(245, 183, 0, 0.62)", label: "Yellow", keyHint: "Y" },
  green: { fill: "#2EA043", bright: "#3BB652", glow: "rgba(46, 160, 67, 0.58)", label: "Green", keyHint: "G" },
  blue: { fill: "#0072CE", bright: "#158AE8", glow: "rgba(0, 114, 206, 0.60)", label: "Blue", keyHint: "B" },
  wild: { fill: "#18181B", bright: "#3F3F46", glow: "rgba(250, 204, 21, 0.45)", label: "Wild", keyHint: "W" },
};

const CARD_SIZES = {
  xs: "h-12 w-8 rounded-[6px] p-[2px] [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-[22px] [@media(max-height:520px)]:rounded-[4px]",
  sm: "h-16 w-11 rounded-[8px] p-[2.5px] [@media(max-height:520px)]:h-12 [@media(max-height:520px)]:w-[34px] [@media(max-height:520px)]:rounded-[6px]",
  md: "h-24 w-[66px] rounded-[10px] p-[3px] sm:h-28 sm:w-[78px] [@media(max-height:520px)]:h-[74px] [@media(max-height:520px)]:w-[52px] [@media(max-height:520px)]:rounded-[8px] [@media(max-height:520px)]:p-[2px]",
  lg: "h-[112px] w-[78px] rounded-[11px] p-[3px] sm:h-[132px] sm:w-[92px] [@media(max-height:520px)]:h-[76px] [@media(max-height:520px)]:w-[54px] [@media(max-height:520px)]:rounded-[8px] [@media(max-height:520px)]:p-[2px]",
} as const;

const WILD4_FAN = [
  { x: -16, y: 9, rot: -16, fill: "#E52521" },
  { x: -5, y: -3, rot: -6, fill: "#0072CE" },
  { x: 6, y: 7, rot: 6, fill: "#EAB308" },
  { x: 16, y: -5, rot: 16, fill: "#2EA043" },
] as const;

function CornerMark({ value }: { value: UnoCard["value"] }) {
  if (value === "skip") {
    return (
      <g strokeLinecap="round">
        <circle cx="0" cy="0" r="7" fill="none" stroke="#111113" strokeWidth="4.2" />
        <circle cx="0" cy="0" r="7" fill="none" stroke="#FFFFFF" strokeWidth="2.4" />
        <line x1="-5" y1="5" x2="5" y2="-5" stroke="#111113" strokeWidth="4" />
        <line x1="-5" y1="5" x2="5" y2="-5" stroke="#FFFFFF" strokeWidth="2.2" />
      </g>
    );
  }
  if (value === "reverse") {
    return (
      <g fill="#FFFFFF" stroke="#111113" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M-7,-2 L1,-9 L1,-5 L7,-5 L7,0 L1,0 L1,3 Z" />
        <path d="M7,2 L-1,9 L-1,5 L-7,5 L-7,0 L-1,0 L-1,-3 Z" />
      </g>
    );
  }
  if (value === "wild") {
    return (
      <g stroke="#111113" strokeWidth="1.2">
        <rect x="-7" y="-7" width="7" height="7" rx="1.5" fill="#E52521" />
        <rect x="0" y="-7" width="7" height="7" rx="1.5" fill="#0072CE" />
        <rect x="-7" y="0" width="7" height="7" rx="1.5" fill="#EAB308" />
        <rect x="0" y="0" width="7" height="7" rx="1.5" fill="#2EA043" />
      </g>
    );
  }
  const txt = value === "draw2" ? "+2" : value === "wild4" ? "+4" : value;
  return (
    <text x="0" y="5" textAnchor="middle" fontSize={txt.length > 1 ? "16" : "18"} fontWeight="900" fontFamily="system-ui, sans-serif" fill="#FFFFFF" stroke="#111113" strokeWidth="3.8" paintOrder="stroke fill">
      {txt}
    </text>
  );
}

function CenterSymbol({ card }: { card: UnoCard }) {
  const pal = UNO_CARD_PALETTE[card.color];
  if (card.value === "skip") {
    return (
      <g transform="translate(50 72)" strokeLinecap="round">
        <circle cx="2" cy="3" r="22" fill="none" stroke="rgba(0,0,0,0.42)" strokeWidth="9" />
        <circle cx="0" cy="0" r="22" fill="none" stroke="#111113" strokeWidth="10" />
        <circle cx="0" cy="0" r="22" fill="none" stroke="#FFFFFF" strokeWidth="6" />
        <line x1="-15" y1="15" x2="15" y2="-15" stroke="#111113" strokeWidth="10" />
        <line x1="-15" y1="15" x2="15" y2="-15" stroke="#FFFFFF" strokeWidth="6" />
      </g>
    );
  }
  if (card.value === "reverse") {
    return (
      <g transform="translate(50 72)">
        <g transform="translate(2 3)" opacity="0.4" fill="#000000">
          <path d="M-22,-4 L-2,-24 L-2,-13 L16,-13 C21,-13 24,-9 24,-4 L24,2 L12,2 L12,-2 L-2,-2 L-2,8 Z" />
          <path d="M22,4 L2,24 L2,13 L-16,13 C-21,13 -24,9 -24,4 L-24,-2 L-12,-2 L-12,2 L2,2 L2,-8 Z" />
        </g>
        <g fill="#FFFFFF" stroke="#111113" strokeWidth="3.5" strokeLinejoin="round">
          <path d="M-22,-4 L-2,-24 L-2,-13 L16,-13 C21,-13 24,-9 24,-4 L24,2 L12,2 L12,-2 L-2,-2 L-2,8 Z" />
          <path d="M22,4 L2,24 L2,13 L-16,13 C-21,13 -24,9 -24,4 L-24,-2 L-12,-2 L-12,2 L2,2 L2,-8 Z" />
        </g>
      </g>
    );
  }
  if (card.value === "draw2") {
    return (
      <g transform="translate(50 72)">
        <g transform="translate(-8 6) rotate(-14)">
          <rect x="-13" y="-19" width="26" height="38" rx="4" fill="#FFFFFF" stroke="#111113" strokeWidth="2.8" />
          <rect x="-9" y="-15" width="18" height="30" rx="2" fill={pal.fill} />
        </g>
        <g transform="translate(9 -6) rotate(8)">
          <rect x="-13" y="-19" width="26" height="38" rx="4" fill="#FFFFFF" stroke="#111113" strokeWidth="2.8" />
          <rect x="-9" y="-15" width="18" height="30" rx="2" fill={pal.fill} />
        </g>
      </g>
    );
  }
  if (card.value === "wild") {
    return (
      <g transform="translate(50 72) rotate(26)">
        <path d="M0,0 L0,-34 A24,34 0 0,0 -24,0 Z" fill="#E52521" />
        <path d="M0,0 L24,0 A24,34 0 0,0 0,-34 Z" fill="#0072CE" />
        <path d="M0,0 L-24,0 A24,34 0 0,0 0,34 Z" fill="#EAB308" />
        <path d="M0,0 L0,34 A24,34 0 0,0 24,0 Z" fill="#2EA043" />
        <ellipse cx="0" cy="0" rx="24" ry="34" fill="none" stroke="#FFFFFF" strokeWidth="4" />
      </g>
    );
  }
  if (card.value === "wild4") {
    return (
      <g transform="translate(50 72)">
        {WILD4_FAN.map((c) => (
          <g key={c.fill} transform={`translate(${c.x} ${c.y}) rotate(${c.rot})`}>
            <rect x="-11" y="-16" width="22" height="32" rx="3.5" fill="#FFFFFF" stroke="#111113" strokeWidth="2.4" />
            <rect x="-7.5" y="-12.5" width="15" height="25" rx="2" fill={c.fill} />
          </g>
        ))}
      </g>
    );
  }
  return (
    <g transform="translate(50 74)" fontFamily="system-ui, sans-serif" fontWeight="900" fontSize="58" textAnchor="middle">
      <text x="-3" y="19" fill="rgba(0,0,0,0.45)">{card.value}</text>
      <text x="0" y="16" fill="#FFFFFF" stroke="#111113" strokeWidth="7.5" paintOrder="stroke fill">{card.value}</text>
      {card.value === "6" || card.value === "9" ? (
        <rect x="-15" y="22" width="30" height="5" rx="2.5" fill="#FFFFFF" stroke="#111113" strokeWidth="2" />
      ) : null}
    </g>
  );
}

export const UnoCardFace = memo(function UnoCardFace({
  card,
  size = "md",
  uiFx = DEFAULT_UI_FX,
  className,
  style,
}: {
  card: UnoCard;
  size?: "sm" | "md" | "lg";
  uiFx?: WorldUiFxProfile;
  className?: string;
  style?: CSSProperties;
}) {
  const pal = UNO_CARD_PALETTE[card.color];
  return (
    <div
      style={style}
      className={cn(
        "relative select-none bg-white ring-1 ring-black/15",
        uiFx.cardShadowClass,
        CARD_SIZES[size],
        className,
      )}
    >
      <svg viewBox="0 0 100 144" className="h-full w-full overflow-hidden rounded-[7px]" aria-hidden="true">
        <rect x="0" y="0" width="100" height="144" rx="7" fill={pal.fill} />
        <rect x="0" y="0" width="100" height="58" rx="7" fill="rgba(255,255,255,0.14)" />
        <rect x="2.5" y="2.5" width="95" height="139" rx="5.5" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
        <ellipse
          cx="50"
          cy="72"
          rx="36"
          ry="55"
          transform="rotate(26 50 72)"
          fill={card.color === "wild" ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.09)"}
          stroke="#FFFFFF"
          strokeWidth="4.5"
        />
        <g transform="translate(16 20)"><CornerMark value={card.value} /></g>
        <g transform="translate(84 124) rotate(180)"><CornerMark value={card.value} /></g>
        <CenterSymbol card={card} />
      </svg>
    </div>
  );
});

export const UnoCardBack = memo(function UnoCardBack({
  size = "md",
  uiFx = DEFAULT_UI_FX,
  className,
  style,
}: {
  size?: "xs" | "sm" | "md" | "lg";
  uiFx?: WorldUiFxProfile;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div style={style} className={cn("relative select-none bg-white ring-1 ring-black/20", uiFx.cardShadowClass, CARD_SIZES[size], className)}>
      <svg viewBox="0 0 100 144" className="h-full w-full overflow-hidden rounded-[6px]" aria-hidden="true">
        <rect x="0" y="0" width="100" height="144" rx="6" fill="#18181B" />
        <rect x="3" y="3" width="94" height="138" rx="4.5" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
        <ellipse cx="50" cy="72" rx="36" ry="54" transform="rotate(26 50 72)" fill="#DC2626" stroke="#FCA5A5" strokeWidth="1.6" />
        <g transform="translate(50 74) rotate(-20)" fontFamily="system-ui, sans-serif" fontWeight="900" fontStyle="italic" fontSize="30" textAnchor="middle">
          <text x="-2.5" y="10" fill="#7F1D1D">UNO</text>
          <text x="0" y="8" fill="#FACC15" stroke="#111113" strokeWidth="5.5" paintOrder="stroke fill">UNO</text>
        </g>
      </svg>
    </div>
  );
});

export function UnoDirectionRing({
  activeColor,
  direction,
  reverseSeq = 0,
  uiFx = DEFAULT_UI_FX,
}: {
  activeColor: UnoColor;
  direction: 1 | -1;
  reverseSeq?: number;
  uiFx?: WorldUiFxProfile;
}) {
  const pal = UNO_CARD_PALETTE[activeColor];
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 flex items-center justify-center",
        uiFx.microMotion && "transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
        direction === -1 && "-scale-x-100",
      )}
      aria-hidden="true"
    >
      <div key={reverseSeq} className={cn(reverseSeq > 0 && uiFx.microMotion && "uno-ring-burst")}>
        <svg
          viewBox="0 0 260 260"
          className={cn(
            "h-[208px] w-[208px] sm:h-[264px] sm:w-[264px] [@media(max-height:520px)]:h-[134px] [@media(max-height:520px)]:w-[134px]",
            uiFx.ringSpinAnim && "animate-[spin_18s_linear_infinite]",
          )}
          style={uiFx.ambientGlow ? { filter: `drop-shadow(0 0 14px ${pal.glow})` } : undefined}
        >
          <circle cx="130" cy="130" r="84" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2" strokeDasharray="5 9" />
          <path
            d="M 50 112 A 84 84 0 0 1 196 74"
            fill="none"
            stroke={pal.fill}
            strokeWidth="11"
            strokeLinecap="round"
            opacity="0.92"
            style={{ transition: "stroke 300ms var(--ease-out)" }}
          />
          <polygon points="184,56 214,82 178,89" fill={pal.bright} style={{ transition: "fill 300ms var(--ease-out)" }} />
          <path
            d="M 210 148 A 84 84 0 0 1 64 186"
            fill="none"
            stroke={pal.fill}
            strokeWidth="11"
            strokeLinecap="round"
            opacity="0.92"
            style={{ transition: "stroke 300ms var(--ease-out)" }}
          />
          <polygon points="76,204 46,178 82,171" fill={pal.bright} style={{ transition: "fill 300ms var(--ease-out)" }} />
        </svg>
      </div>
    </div>
  );
}

export function UnoOpponentSeat({
  player,
  position,
  isActive,
  canCatch,
  isShaking = false,
  seatTag = null,
  tagSeq = 0,
  uiFx = DEFAULT_UI_FX,
  onCatch,
}: {
  player: UnoPlayer;
  position: "top" | "left" | "right";
  isActive: boolean;
  canCatch: boolean;
  isShaking?: boolean;
  seatTag?: string | null;
  tagSeq?: number;
  uiFx?: WorldUiFxProfile;
  onCatch?: () => void;
}) {
  const fanCount = Math.min(7, Math.max(0, player.hand.length));
  const initials = player.name.split(/\s+/).slice(0, 2).map((s) => s[0]?.toUpperCase() ?? "").join("");

  return (
    <div
      className={cn(
        "relative flex items-center gap-2",
        position === "top" && "flex-row justify-center",
        position === "left" && "flex-col items-start",
        position === "right" && "flex-col items-end",
        isShaking && uiFx.microMotion && "uno-seat-shake",
      )}
    >
      {seatTag ? (
        <span
          key={`tag-${tagSeq}`}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute z-30 rounded-full border border-amber-200/80 bg-red-600 px-2 py-0.5 font-mono text-[10px] font-black text-amber-100",
            position === "top" ? "-bottom-5 left-1/2 -translate-x-1/2" : "-top-4 left-1/2 -translate-x-1/2",
            uiFx.cardShadows && "shadow-lg",
            uiFx.microMotion && "uno-seat-tag-pop",
          )}
        >
          {seatTag}
        </span>
      ) : null}

      <div className="flex flex-col items-center gap-1">
        <div
          className={cn(
            "relative flex h-10 w-10 items-center justify-center rounded-xl border-2 font-mono text-xs font-black text-white sm:h-12 sm:w-12 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8 [@media(max-height:520px)]:rounded-lg",
            uiFx.cardShadows && "shadow-md",
            uiFx.microMotion && "transition-[transform,border-color,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
            player.isBot ? "bg-indigo-900/90" : "bg-emerald-800/90",
            isActive ? "scale-105 border-amber-300 ring-4 ring-amber-400/50" : "border-white/30 opacity-85",
          )}
        >
          {player.isBot ? <Bot className="h-5 w-5 text-amber-300" aria-hidden="true" /> : initials || "P"}
          <span
            key={player.hand.length}
            className={cn(
              "absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-white/60 bg-zinc-950 px-1 font-mono text-[10px] font-black tabular-nums text-white",
              uiFx.microMotion && "uno-badge-bump",
            )}
          >
            {player.hand.length}
          </span>
        </div>

        <div className={cn("flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10.5px] font-bold text-white", uiFx.backdropBlur && "backdrop-blur-xs")}>
          <span className="max-w-[78px] truncate">{player.name}</span>
          {isActive && player.isBot && uiFx.microMotion ? (
            <span className="inline-flex items-center gap-0.5 pl-0.5" aria-label="Thinking">
              <span className="uno-think-dot h-1 w-1 rounded-full bg-amber-300" style={{ animationDelay: "0ms" }} />
              <span className="uno-think-dot h-1 w-1 rounded-full bg-amber-300" style={{ animationDelay: "160ms" }} />
              <span className="uno-think-dot h-1 w-1 rounded-full bg-amber-300" style={{ animationDelay: "320ms" }} />
            </span>
          ) : null}
          {player.hand.length === 1 && player.saidUno ? (
            <span className="rounded bg-red-600 px-1 font-mono text-[9px] font-black text-amber-300">UNO</span>
          ) : null}
        </div>

        {canCatch && onCatch ? (
          <button
            type="button"
            onClick={onCatch}
            className={cn(
              "touch-manipulation rounded-full border border-amber-200 bg-red-600 px-2.5 py-0.5 font-mono text-[9.5px] font-black text-amber-100 transition-transform active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-red-500",
              uiFx.microMotion && "animate-pulse",
              uiFx.cardShadows && "shadow-md",
            )}
          >
            CATCH +2
          </button>
        ) : null}
      </div>

      {fanCount > 0 ? (
        <div className={cn("flex items-center justify-center", position === "top" ? "pl-1" : "pt-0.5")} aria-hidden="true">
          {Array.from({ length: fanCount }, (_, idx) => {
            const offset = idx - (fanCount - 1) / 2;
            const rot = position === "left" ? offset * 7 + 16 : position === "right" ? offset * 7 - 16 : offset * 6;
            return (
              <UnoCardBack
                key={idx}
                size="xs"
                uiFx={uiFx}
                className={cn(
                  idx > 0 && "-ml-4 sm:-ml-3.5",
                  uiFx.microMotion && "transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                )}
                style={{ transform: `translateY(${Math.abs(offset) * 1.5}px) rotate(${rot}deg)`, zIndex: idx }}
              />
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function UnoWildColorWheel({
  card,
  uiFx = DEFAULT_UI_FX,
  onSelect,
  onCancel,
}: {
  card?: UnoCard | null;
  uiFx?: WorldUiFxProfile;
  onSelect: (color: UnoColor) => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onCancel(); return; }
      const k = e.key.toLowerCase();
      if (k === "r" || k === "1") onSelect("red");
      else if (k === "y" || k === "2") onSelect("yellow");
      else if (k === "g" || k === "3") onSelect("green");
      else if (k === "b" || k === "4") onSelect("blue");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel, onSelect]);

  const corners = ["rounded-tl-full", "rounded-tr-full", "rounded-bl-full", "rounded-br-full"] as const;
  return (
    <div
      className={cn("absolute inset-0 z-30 flex items-center justify-center p-3", uiFx.scrimClass)}
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "flex flex-col items-center gap-3 rounded-2xl border border-amber-300/45 px-5 py-4",
          uiFx.panelSurfaceClass,
          uiFx.microMotion && "uno-wheel-enter",
        )}
      >
        <div className="flex items-center gap-2.5">
          {card ? <UnoCardFace card={card} size="sm" uiFx={uiFx} className="-rotate-6" /> : null}
          <div className="text-left">
            <span className="block font-mono text-xs font-black tracking-wider text-amber-300 uppercase">
              Choose Active Color
            </span>
            <span className="hidden font-mono text-[10px] text-zinc-400 sm:block">
              Keys R · Y · G · B or Esc
            </span>
          </div>
        </div>

        <div className="relative grid h-40 w-40 grid-cols-2 grid-rows-2 gap-2 rounded-full bg-white/12 p-2">
          {UNO_COLORS.map((col, idx) => {
            const pal = UNO_CARD_PALETTE[col];
            return (
              <button
                key={col}
                type="button"
                onClick={() => onSelect(col)}
                aria-label={`Choose ${pal.label}`}
                style={{ backgroundColor: pal.fill }}
                className={cn(
                  "flex touch-manipulation flex-col items-center justify-center border border-white/25 font-mono text-[11px] font-black text-white shadow-inner",
                  uiFx.microMotion && "transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:scale-[1.06] active:scale-[0.94]",
                  corners[idx],
                )}
              >
                <span>{pal.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel wild card"
            className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 touch-manipulation items-center justify-center rounded-full border-2 border-white/85 bg-zinc-950 text-white transition-transform active:scale-90 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
