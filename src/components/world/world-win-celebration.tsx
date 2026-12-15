"use client";

import { Crown, Dumbbell, Star, Trophy } from "lucide-react";
import type { CSSProperties } from "react";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const BURST_SPECS = [
  { left: "8%", delay: "0ms", cx: "-22px", cy: "190px" },
  { left: "17%", delay: "90ms", cx: "26px", cy: "220px" },
  { left: "26%", delay: "40ms", cx: "-16px", cy: "205px" },
  { left: "36%", delay: "130ms", cx: "24px", cy: "230px" },
  { left: "46%", delay: "25ms", cx: "-20px", cy: "195px" },
  { left: "56%", delay: "110ms", cx: "18px", cy: "225px" },
  { left: "66%", delay: "60ms", cx: "-28px", cy: "215px" },
  { left: "76%", delay: "150ms", cx: "22px", cy: "200px" },
  { left: "86%", delay: "75ms", cx: "-18px", cy: "235px" },
  { left: "93%", delay: "170ms", cx: "16px", cy: "185px" },
] as const;

function WinConfettiLayer({
  uiFx,
  colors,
}: {
  uiFx: WorldUiFxProfile;
  colors: readonly string[];
}) {
  if (!uiFx.celebrationParticles) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {BURST_SPECS.map((p, i) => (
        <span
          key={i}
          style={
            {
              left: p.left,
              top: "4%",
              backgroundColor: colors[i % colors.length],
              animationDelay: p.delay,
              "--win-cx": p.cx,
              "--win-cy": p.cy,
            } as CSSProperties
          }
          className="win-confetti-burst absolute h-2.5 w-2 rounded-[2px]"
        />
      ))}
    </div>
  );
}

const UNO_WIN_CARDS = [
  { fill: "#E52521", sym: "+4", fx: "-48px", fy: "-6px", fr: "-26deg", delay: "40ms" },
  { fill: "#F5B700", sym: "7", fx: "-24px", fy: "-14px", fr: "-12deg", delay: "100ms" },
  { fill: "#2EA043", sym: "↺", fx: "24px", fy: "-14px", fr: "12deg", delay: "160ms" },
  { fill: "#0072CE", sym: "UNO", fx: "48px", fy: "-6px", fr: "26deg", delay: "220ms" },
] as const;

/** Custom UNO victory animation: cascading 4-color mini card fan + rotating sunburst + golden crown. */
export function UnoWinHero({
  winnerName,
  isUserWin,
  uiFx,
}: {
  winnerName: string;
  isUserWin: boolean;
  uiFx: WorldUiFxProfile;
}) {
  return (
    <div className="relative flex w-full flex-col items-center pt-2">
      {isUserWin ? (
        <WinConfettiLayer uiFx={uiFx} colors={["#E52521", "#F5B700", "#2EA043", "#0072CE", "#FACC15"]} />
      ) : null}

      <div className="relative flex h-20 w-44 items-center justify-center">
        {isUserWin && uiFx.ambientGlow ? (
          <svg
            viewBox="0 0 120 120"
            aria-hidden="true"
            className={cn("pointer-events-none absolute h-28 w-28 opacity-45", uiFx.ringSpinAnim && "win-ray-spin")}
          >
            {Array.from({ length: 10 }, (_, i) => (
              <polygon
                key={i}
                points="60,60 55,4 65,4"
                fill={i % 2 === 0 ? "#FACC15" : "#F59E0B"}
                transform={`rotate(${i * 36} 60 60)`}
                opacity="0.55"
              />
            ))}
          </svg>
        ) : null}

        {isUserWin
          ? UNO_WIN_CARDS.map((c) => (
              <div
                key={c.sym}
                aria-hidden="true"
                style={
                  uiFx.microMotion
                    ? ({
                        backgroundColor: c.fill,
                        animationDelay: c.delay,
                        "--win-fx": c.fx,
                        "--win-fy": c.fy,
                        "--win-fr": c.fr,
                      } as CSSProperties)
                    : {
                        backgroundColor: c.fill,
                        transform: `translate(${c.fx}, ${c.fy}) rotate(${c.fr})`,
                      }
                }
                className={cn(
                  "absolute flex h-12 w-8.5 items-center justify-center rounded-md border-2 border-white font-sans text-[10px] font-black italic text-white",
                  uiFx.cardShadows && "shadow-lg",
                  uiFx.microMotion && "win-uno-fan",
                )}
              >
                {c.sym}
              </div>
            ))
          : null}

        <div
          className={cn(
            "relative z-10 flex h-14 w-14 items-center justify-center rounded-full border-2",
            isUserWin
              ? "border-amber-200 bg-gradient-to-b from-amber-400 to-amber-600 text-zinc-950"
              : "border-white/25 bg-white/10 text-amber-300",
            uiFx.ambientGlow && isUserWin && "shadow-[0_0_26px_rgba(250,204,21,0.75)]",
            uiFx.microMotion && isUserWin && "win-crest-pop",
          )}
        >
          {isUserWin ? <Crown className="h-7 w-7 fill-zinc-950/15" aria-hidden="true" /> : <Trophy className="h-6 w-6" aria-hidden="true" />}
        </div>
      </div>

      <p className="mt-1 font-mono text-[10.5px] font-black tracking-[0.22em] text-amber-300 uppercase">
        {isUserWin ? "UNO CHAMPION!" : "Match Complete"}
      </p>
      <h3 className="mt-0.5 text-lg font-black text-white">
        {isUserWin ? "You Cleared Your Hand!" : `${winnerName} Won!`}
      </h3>
    </div>
  );
}

const TTT_CELL_CENTERS: ReadonlyArray<readonly [number, number]> = [
  [50, 50], [150, 50], [250, 50],
  [50, 150], [150, 150], [250, 150],
  [50, 250], [150, 250], [250, 250],
];

/** Exact animated laser strike-through SVG drawn directly across the winning 3-in-a-row line. */
export function TttWinLineOverlay({
  winLine,
  winnerMark,
  uiFx,
}: {
  winLine: readonly number[] | null;
  winnerMark: "X" | "O" | "draw" | null;
  uiFx: WorldUiFxProfile;
}) {
  if (!winLine || winLine.length < 3 || (winnerMark !== "X" && winnerMark !== "O")) return null;
  const start = TTT_CELL_CENTERS[winLine[0]!];
  const end = TTT_CELL_CENTERS[winLine[2]!];
  if (!start || !end) return null;
  const strokeColor = winnerMark === "X" ? "#EF4444" : "#3B82F6";

  return (
    <svg
      viewBox="0 0 300 300"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
    >
      {uiFx.ambientGlow ? (
        <line
          x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]}
          stroke={strokeColor} strokeWidth="18" strokeLinecap="round" opacity="0.28"
          className={cn(uiFx.microMotion && "win-ttt-strike")}
        />
      ) : null}
      <line
        x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]}
        stroke="#FACC15" strokeWidth="10" strokeLinecap="round"
        className={cn(uiFx.microMotion && "win-ttt-strike")}
      />
      <line
        x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]}
        stroke={strokeColor} strokeWidth="5" strokeLinecap="round"
        className={cn(uiFx.microMotion && "win-ttt-strike")}
      />
    </svg>
  );
}

/** Custom Tic-Tac-Toe 3-in-a-row triple-star victory banner shown when the user wins! */
export function TttWinBanner({
  winnerMark,
  winnerName,
  isUserWin,
  uiFx,
}: {
  winnerMark: "X" | "O";
  winnerName: string;
  isUserWin: boolean;
  uiFx: WorldUiFxProfile;
}) {
  return (
    <div
      className={cn(
        "relative flex items-center justify-between gap-2 overflow-hidden rounded-xl border px-3 py-2",
        isUserWin
          ? "border-amber-400/65 bg-amber-400/15 text-foreground"
          : "border-border bg-canvas text-foreground",
        uiFx.microMotion && isUserWin && "win-crest-pop",
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-base font-black text-white",
            winnerMark === "X" ? "bg-red-500" : "bg-blue-500",
            uiFx.ambientGlow && isUserWin && "shadow-[0_0_16px_rgba(250,204,21,0.55)]",
          )}
        >
          {winnerMark}
        </span>
        <div className="min-w-0">
          <p className="font-mono text-[9.5px] font-black tracking-widest text-amber-600 uppercase dark:text-amber-300">
            {isUserWin ? "3 IN A ROW · YOU WIN!" : "ROUND COMPLETE"}
          </p>
          <p className="truncate text-xs font-bold">{winnerName} took the board</p>
        </div>
      </div>
      {isUserWin ? (
        <div className="flex shrink-0 items-center gap-0.5 text-amber-400" aria-hidden="true">
          {[0, 1, 2].map((idx) => (
            <Star
              key={idx}
              style={uiFx.microMotion ? { animationDelay: `${idx * 95}ms` } : undefined}
              className={cn("h-4 w-4 fill-amber-400", uiFx.microMotion && "win-star-pop")}
            />
          ))}
        </div>
      ) : (
        <Trophy className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
      )}
    </div>
  );
}

/** Custom Moby Gym Boxing Championship Title Belt + Arena Spotlight celebration overlay. */
export function BoxingWinShowcase({
  winnerName,
  roundsScore,
  isUserWin,
  isMatchOver,
  uiFx,
}: {
  winnerName: string;
  roundsScore: string;
  isUserWin: boolean;
  isMatchOver: boolean;
  uiFx: WorldUiFxProfile;
}) {
  if (!isUserWin) return null;
  return (
    <div className="pointer-events-none absolute inset-x-3 top-18 z-30 flex justify-center select-none sm:top-22 [@media(max-height:520px)]:top-13">
      <div className="relative flex flex-col items-center">
        {isMatchOver ? (
          <WinConfettiLayer uiFx={uiFx} colors={["#FACC15", "#F97316", "#38BDF8", "#F8FAFC"]} />
        ) : null}

        {uiFx.microMotion ? (
          <span
            aria-hidden="true"
            className="win-shockwave pointer-events-none absolute top-4 h-20 w-20 rounded-full border-4 border-amber-300/80"
          />
        ) : null}

        <div
          className={cn(
            "relative flex flex-col items-center rounded-2xl border-2 border-amber-300/80 px-5 py-2.5 text-center text-white [@media(max-height:520px)]:px-3.5 [@media(max-height:520px)]:py-1.5",
            uiFx.panelSurfaceClass,
            uiFx.ambientGlow && "shadow-[0_0_32px_rgba(250,204,21,0.45)]",
            uiFx.microMotion && (isMatchOver ? "win-belt-drop" : "win-crest-pop"),
          )}
        >
          {/* Bespoke SVG Golden Championship Boxing Belt */}
          <svg
            viewBox="0 0 180 54"
            aria-hidden="true"
            className="h-10 w-36 [@media(max-height:520px)]:h-7 [@media(max-height:520px)]:w-26"
          >
            <rect x="6" y="16" width="168" height="22" rx="9" fill="#1E293B" stroke="#FACC15" strokeWidth="2.5" />
            <circle cx="38" cy="27" r="9" fill="#EAB308" stroke="#FEF08A" strokeWidth="2" />
            <circle cx="142" cy="27" r="9" fill="#EAB308" stroke="#FEF08A" strokeWidth="2" />
            <path d="M62 12 L90 5 L118 12 L114 42 L90 49 L66 42 Z" fill="#FACC15" stroke="#FEF9C3" strokeWidth="2.5" />
            <circle cx="90" cy="27" r="10" fill="#B45309" stroke="#FEF08A" strokeWidth="2" />
            <polygon points="90,19 92.6,24.4 98.5,25.2 94.2,29.3 95.3,35.2 90,32.3 84.7,35.2 85.8,29.3 81.5,25.2 87.4,24.4" fill="#FEF08A" />
          </svg>
          <p className="mt-1 font-mono text-[10px] font-black tracking-[0.22em] text-amber-300 uppercase">
            {isMatchOver ? "MOBY GYM CHAMPION!" : "ROUND VICTORY!"}
          </p>
          <p className="font-sans text-sm font-black tracking-tight text-white [@media(max-height:520px)]:text-xs">
            {winnerName} · {roundsScore}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Custom Basketball Swish-Hoop & Trophy Victory Header (Full-Court Solo, Online & Kuroko 1v1). */
export function BasketballWinHero({
  title,
  subtitle,
  accentHex = "#F59E0B",
  isUserWin,
  uiFx,
}: {
  title: string;
  subtitle: string;
  accentHex?: string;
  isUserWin: boolean;
  uiFx: WorldUiFxProfile;
}) {
  return (
    <div className="relative flex flex-col items-center overflow-hidden rounded-xl border border-amber-400/35 bg-gradient-to-b from-amber-500/18 to-transparent px-3 py-3 text-center">
      {isUserWin ? (
        <WinConfettiLayer uiFx={uiFx} colors={[accentHex, "#FACC15", "#38BDF8", "#F97316", "#F8FAFC"]} />
      ) : null}

      <div className="relative flex h-16 w-28 items-center justify-center">
        {isUserWin && uiFx.ambientGlow ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute h-18 w-18 rounded-full opacity-35"
            style={{ background: `radial-gradient(circle, ${accentHex} 0%, transparent 72%)` }}
          />
        ) : null}
        {/* Bespoke SVG Basketball Rim + Swishing Ball */}
        <svg viewBox="0 0 112 72" aria-hidden="true" className="relative z-10 h-16 w-26">
          <rect x="22" y="4" width="68" height="36" rx="4" fill="rgba(255,255,255,0.12)" stroke="#F8FAFC" strokeWidth="2.5" />
          <rect x="43" y="16" width="26" height="18" rx="1.5" fill="none" stroke="#F97316" strokeWidth="2" />
          <ellipse cx="56" cy="36" rx="16" ry="4" fill="none" stroke="#EA580C" strokeWidth="3.5" />
          <path d="M41 37 L46 60 M48 39 L51 62 M56 40 L56 62 M64 39 L61 62 M71 37 L66 60 M44 48 L68 48 M46 56 L66 56" stroke="#E2E8F0" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
          <g className={cn(uiFx.microMotion && isUserWin && "win-ball-swish")}>
            <circle cx="56" cy="28" r="11" fill="#F97316" stroke="#7C2D12" strokeWidth="2" />
            <path d="M46 28 H66 M56 17 V39 M49 20 Q56 28 49 36 M63 20 Q56 28 63 36" fill="none" stroke="#7C2D12" strokeWidth="1.4" />
          </g>
        </svg>
      </div>

      <p className="font-mono text-sm font-black tracking-wider text-amber-300 uppercase">
        {title}
      </p>
      <p className="mt-0.5 font-mono text-[11px] text-white/80 tabular-nums">{subtitle}</p>
    </div>
  );
}

/** Custom Moby Gym Workout Medal & Rank Burst badge on completion. */
export function GymWinBadge({
  rank,
  uiFx,
}: {
  rank: string;
  uiFx: WorldUiFxProfile;
}) {
  return (
    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
      {uiFx.microMotion ? (
        <span
          aria-hidden="true"
          className="win-shockwave pointer-events-none absolute inset-0 rounded-full border-2 border-amber-400"
        />
      ) : null}
      <div
        className={cn(
          "relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 border-amber-300 bg-gradient-to-b from-amber-400 to-amber-600 font-mono text-lg font-black text-zinc-950",
          uiFx.ambientGlow && "shadow-[0_0_16px_rgba(250,204,21,0.65)]",
          uiFx.microMotion && "win-crest-pop",
        )}
      >
        {rank}
      </div>
      <Dumbbell
        aria-hidden="true"
        className="absolute -right-1 -bottom-1 z-20 h-4 w-4 rounded-full bg-surface p-0.5 text-amber-500"
      />
    </div>
  );
}
