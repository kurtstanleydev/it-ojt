"use client";

import { Award, Eye, Flame, RotateCcw, Target, Wind, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  BASKETBALL_COURT_SPOTS,
  KUROKO_STYLE_ORDER,
  KUROKO_STYLES,
} from "@/lib/world/basketball/kuroko-styles";
import type {
  BasketballHudDisplay,
  BasketballMatchResult,
  KurokoStyleId,
} from "@/lib/world/basketball/kuroko-types";
import { cn } from "@/lib/utils";

function styleIcon(id: KurokoStyleId) {
  if (id === "kuroko") return Wind;
  if (id === "kagami") return Flame;
  if (id === "midorima") return Target;
  if (id === "aomine") return Zap;
  return Eye;
}

export function BasketballStyleStrip({
  activeStyle,
  onSelectStyle,
}: {
  activeStyle: KurokoStyleId;
  onSelectStyle: (styleId: KurokoStyleId) => void;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto pb-0.5">
      {KUROKO_STYLE_ORDER.map((id, idx) => {
        const spec = KUROKO_STYLES[id];
        const Icon = styleIcon(id);
        const active = activeStyle === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectStyle(id)}
            style={active ? { borderColor: spec.accentHex } : undefined}
            className={cn(
              "flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition-colors",
              active
                ? "bg-subtle text-foreground"
                : "border-border bg-canvas text-muted-foreground hover:bg-subtle hover:text-foreground",
            )}
          >
            <Icon
              className="h-3 w-3 shrink-0"
              style={{ color: spec.accentHex }}
              aria-hidden="true"
            />
            <span>{spec.title}</span>
            <span className="hidden font-mono text-[9px] opacity-60 sm:inline">
              {idx + 1}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function BasketballCourtSpotsBar({
  display,
  accentHex,
  onSelectSpot,
}: {
  display: BasketballHudDisplay;
  accentHex: string;
  onSelectSpot: (spotIndex: number) => void;
}) {
  const contestLabel = display.defenderStunned
    ? "ANKLE BROKEN"
    : display.contestLevel > 0.45
      ? "CONTESTED"
      : "WIDE OPEN";

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-1">
        {BASKETBALL_COURT_SPOTS.map((spot) => {
          const active = display.spotIndex === spot.index;
          return (
            <button
              key={spot.index}
              type="button"
              onClick={() => onSelectSpot(spot.index)}
              style={
                active
                  ? { borderColor: accentHex, color: accentHex }
                  : undefined
              }
              className={cn(
                "h-6 rounded-md border px-1.5 font-mono text-[10px] font-bold transition-colors tabular-nums",
                active
                  ? "bg-subtle"
                  : "border-border bg-canvas text-muted-foreground hover:bg-subtle hover:text-foreground",
              )}
            >
              {spot.shortLabel}
            </button>
          );
        })}
      </div>

      <span
        className={cn(
          "rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-wide",
          display.defenderStunned
            ? "border-amber-500/40 bg-amber-500/12 text-amber-600 dark:text-amber-400"
            : display.contestLevel > 0.45
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        )}
      >
        {contestLabel}
      </span>
    </div>
  );
}

export function BasketballResultCard({
  result,
  accentHex,
  onPlayAgain,
  onExit,
}: {
  result: BasketballMatchResult;
  accentHex: string;
  onPlayAgain: () => void;
  onExit: () => void;
}) {
  return (
    <div className="mt-2.5 space-y-2.5">
      <div
        className="flex items-center justify-between rounded-lg border px-3 py-2"
        style={{ borderColor: `${accentHex}66`, backgroundColor: `${accentHex}14` }}
      >
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-full font-mono text-base font-black text-white"
            style={{ backgroundColor: accentHex }}
          >
            {result.rank}
          </span>
          <div>
            <p className="text-xs font-bold text-foreground">
              {result.score} PTS · {result.rankTitle}
            </p>
            <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
              {result.makes}/{result.attempts} FG ({result.accuracyPercent}%) ·{" "}
              {result.bestStreak}x streak · {result.ankleBreaks} ankle breaks
            </p>
          </div>
        </div>
        <Award className="h-5 w-5 shrink-0 text-amber-500" aria-hidden="true" />
      </div>

      <div className="grid grid-cols-3 gap-1.5 font-mono text-[10.5px] tabular-nums">
        <div className="rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-center">
          <p className="text-[9.5px] text-muted-foreground">PERFECTS</p>
          <p className="font-bold text-foreground">{result.perfects}</p>
        </div>
        <div className="rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-center">
          <p className="text-[9.5px] text-muted-foreground">ZONES</p>
          <p className="font-bold text-foreground">{result.zonesEntered}</p>
        </div>
        <div className="rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-center">
          <p className="text-[9.5px] text-muted-foreground">STYLE</p>
          <p className="truncate font-bold text-foreground">{result.styleTitle}</p>
        </div>
      </div>

      <div className="flex gap-2">
        <Button type="button" size="sm" variant="outline" onClick={onPlayAgain} className="h-8 flex-1">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Run It Back
        </Button>
        <Button type="button" size="sm" onClick={onExit} className="h-8 flex-1">
          Done
        </Button>
      </div>
    </div>
  );
}
