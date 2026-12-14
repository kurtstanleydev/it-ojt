"use client";

import type { WorldShopZoneId } from "@/lib/world/types";
import { cn } from "@/lib/utils";

export type ShopTransitionTarget = WorldShopZoneId | "island";

interface WorldShopTransitionProps {
  phase: "idle" | "closing" | "opening";
  targetId: ShopTransitionTarget;
  label: string;
}

const BRAND_THEME: Record<
  ShopTransitionTarget,
  {
    title: string;
    subtitle: string;
    panelBg: string;
    barBg: string;
    splitMode: "horizontal" | "vertical";
  }
> = {
  jabili: {
    title: "JABILI",
    subtitle: "BIDA ANG SAYA · DINING FLOOR",
    panelBg: "bg-[#C8102E]",
    barBg: "bg-[#FFC72C]",
    splitMode: "horizontal",
  },
  "seven-evelyn": {
    title: "SEVEN EVELYN",
    subtitle: "OPEN 24 HOURS · CONVENIENCE STORE",
    panelBg: "bg-[#0F1F1B]",
    barBg: "bg-[#F48120]",
    splitMode: "horizontal",
  },
  starsbak: {
    title: "STARSBAK",
    subtitle: "HANDCRAFTED COFFEE · RESERVE",
    panelBg: "bg-[#004D33]",
    barBg: "bg-[#D4A373]",
    splitMode: "horizontal",
  },
  gym: {
    title: "MOBY GYM",
    subtitle: "24/7 STRENGTH · TURF · CARDIO",
    panelBg: "bg-[#0F172A]",
    barBg: "bg-[#F97316]",
    splitMode: "vertical",
  },
  island: {
    title: "OJT ISLAND",
    subtitle: "RETURNING TO TOWN SQUARE",
    panelBg: "bg-[#0E3A5D]",
    barBg: "bg-[#38BDF8]",
    splitMode: "horizontal",
  },
};

function BrandLoaderEmblem({ targetId }: { targetId: ShopTransitionTarget }) {
  if (targetId === "jabili") {
    return (
      <svg viewBox="0 0 80 80" className="h-16 w-16" aria-hidden="true">
        <circle cx="40" cy="40" r="36" fill="#E31837" stroke="#FFC72C" strokeWidth="4" />
        <circle cx="40" cy="24" r="10" fill="#FFFFFF" />
        <circle cx="31" cy="27" r="7" fill="#FFFFFF" />
        <circle cx="49" cy="27" r="7" fill="#FFFFFF" />
        <circle cx="40" cy="46" r="17" fill="#FFD43B" />
        <circle cx="34" cy="43" r="2.6" fill="#1E1B18" />
        <circle cx="46" cy="43" r="2.6" fill="#1E1B18" />
        <path
          d="M 32 49 Q 40 57 48 49"
          fill="none"
          stroke="#1E1B18"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (targetId === "seven-evelyn") {
    return (
      <svg viewBox="0 0 80 80" className="h-16 w-16" aria-hidden="true">
        <rect x="6" y="6" width="68" height="68" rx="14" fill="#FFFFFF" />
        <rect x="13" y="13" width="54" height="54" rx="10" fill="#008163" />
        <path d="M 24 23 L 55 23 L 55 31 Q 44 35 42 42 L 32 42 Q 35 33 41 30 L 24 30 Z" fill="#F48120" />
        <path d="M 32 47 L 42 47 L 40 60 L 30 60 Z" fill="#EE2526" />
        <rect x="16" y="39" width="48" height="10" fill="#FFFFFF" />
        <text
          x="40"
          y="46.5"
          textAnchor="middle"
          fontSize="8.5"
          fontWeight="900"
          fill="#008163"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          EVELYN
        </text>
      </svg>
    );
  }

  if (targetId === "starsbak") {
    return (
      <svg viewBox="0 0 80 80" className="h-16 w-16" aria-hidden="true">
        <circle cx="40" cy="40" r="36" fill="#00704A" stroke="#FFFFFF" strokeWidth="3.5" />
        <g className="shop-steam-rise">
          <path d="M 33 27 Q 31 22 34 17" stroke="#FEF3C7" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M 40 25 Q 38 19 41 14" stroke="#FEF3C7" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M 47 27 Q 45 22 48 17" stroke="#FEF3C7" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
        <path d="M 27 34 L 53 34 L 49 60 L 31 60 Z" fill="#FFFFFF" />
        <rect x="25" y="30" width="30" height="5" rx="2" fill="#D4A373" />
        <circle cx="40" cy="47" r="6" fill="#00704A" />
      </svg>
    );
  }

  if (targetId === "gym") {
    return (
      <svg viewBox="0 0 80 80" className="h-16 w-16" aria-hidden="true">
        <circle cx="40" cy="40" r="36" fill="#111827" stroke="#F97316" strokeWidth="4" />
        <rect x="18" y="37" width="44" height="6" rx="2" fill="#E2E8F0" />
        <rect x="16" y="25" width="7" height="30" rx="2" fill="#F97316" />
        <rect x="24" y="29" width="5" height="22" rx="1.5" fill="#94A3B8" />
        <rect x="57" y="25" width="7" height="30" rx="2" fill="#F97316" />
        <rect x="51" y="29" width="5" height="22" rx="1.5" fill="#94A3B8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 80 80" className="h-16 w-16" aria-hidden="true">
      <circle cx="40" cy="40" r="35" fill="#0EA5E9" stroke="#FEF08A" strokeWidth="3.5" />
      <polygon points="40,14 47,36 40,42 33,36" fill="#FEF08A" />
      <polygon points="40,66 47,44 40,38 33,44" fill="#FFFFFF" />
      <circle cx="40" cy="40" r="4.5" fill="#0E3A5D" />
    </svg>
  );
}

/**
 * Custom brand-tailored shop loading transition (compositor-only `transform` + `opacity`).
 * Unmounts cleanly (`return null`) when idle so zero GPU/DOM overhead persists.
 */
export function WorldShopTransition({
  phase,
  targetId,
  label,
}: WorldShopTransitionProps) {
  if (phase === "idle") return null;

  const theme = BRAND_THEME[targetId];
  const isClosing = phase === "closing";
  const isVertical = theme.splitMode === "vertical";

  return (
    <div
      aria-live="polite"
      aria-label={label || theme.title}
      className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
    >
      {/* Split Branded Doors / Industrial Shutters */}
      {isVertical ? (
        <>
          <div
            className={cn(
              "shop-door-panel absolute inset-x-0 top-0 h-1/2 border-b-4 border-[#F97316]",
              theme.panelBg,
              isClosing
                ? "shop-door-top-in translate-y-0 opacity-100"
                : "-translate-y-full opacity-0",
            )}
          />
          <div
            className={cn(
              "shop-door-panel absolute inset-x-0 bottom-0 h-1/2 border-t-4 border-[#F97316]",
              theme.panelBg,
              isClosing
                ? "shop-door-bottom-in translate-y-0 opacity-100"
                : "translate-y-full opacity-0",
            )}
          />
        </>
      ) : (
        <>
          <div
            className={cn(
              "shop-door-panel absolute inset-y-0 left-0 w-1/2 overflow-hidden border-r border-white/15",
              theme.panelBg,
              isClosing
                ? "shop-door-left-in translate-x-0 opacity-100"
                : "-translate-x-full opacity-0",
            )}
          >
            {targetId === "seven-evelyn" ? (
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 space-y-1.5 opacity-90">
                <div className="h-3 bg-[#F48120]" />
                <div className="h-3 bg-[#008163]" />
                <div className="h-3 bg-[#EE2526]" />
              </div>
            ) : null}
          </div>
          <div
            className={cn(
              "shop-door-panel absolute inset-y-0 right-0 w-1/2 overflow-hidden border-l border-white/15",
              theme.panelBg,
              isClosing
                ? "shop-door-right-in translate-x-0 opacity-100"
                : "translate-x-full opacity-0",
            )}
          >
            {targetId === "seven-evelyn" ? (
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 space-y-1.5 opacity-90">
                <div className="h-3 bg-[#F48120]" />
                <div className="h-3 bg-[#008163]" />
                <div className="h-3 bg-[#EE2526]" />
              </div>
            ) : null}
          </div>
        </>
      )}

      {/* Center Branded Emblem & Progress Loader */}
      <div
        className={cn(
          "shop-door-panel absolute inset-0 flex items-center justify-center p-4",
          isClosing ? "scale-100 opacity-100" : "scale-90 opacity-0",
        )}
      >
        <div className="shop-emblem-pop flex w-full max-w-[270px] flex-col items-center rounded-2xl border border-white/15 bg-black/45 px-6 py-5 text-center text-white shadow-2xl">
          <BrandLoaderEmblem targetId={targetId} />
          <p className="mt-3 font-mono text-base font-black tracking-widest text-white">
            {theme.title}
          </p>
          <p className="mt-0.5 font-mono text-[9.5px] font-bold tracking-wider text-white/75">
            {label || theme.subtitle}
          </p>
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div className={cn("shop-loader-bar h-full w-1/2 rounded-full", theme.barBg)} />
          </div>
        </div>
      </div>
    </div>
  );
}
