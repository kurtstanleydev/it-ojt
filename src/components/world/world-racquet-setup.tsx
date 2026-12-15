"use client";

import { Bot, Dumbbell, Play, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  BADMINTON_SPIRITS,
  type BadmintonSpiritId,
  type RacquetDifficulty,
  type RacquetMatchMode,
  type RacquetSport,
} from "@/lib/world/games/racquet-sim";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const MODE_TABS = [
  { id: "practice" as const, label: "Practice", Icon: Dumbbell },
  { id: "bot" as const, label: "vs Bot", Icon: Bot },
  { id: "pvp" as const, label: "1v1 PvP", Icon: Users },
];

export interface WorldRacquetSetupProps {
  sport: RacquetSport;
  title: string;
  uiFx: WorldUiFxProfile;
  setupMode: RacquetMatchMode;
  setupDiff: RacquetDifficulty;
  setupSpirit: BadmintonSpiritId;
  pendingHostName: string | null;
  onChangeMode: (mode: RacquetMatchMode) => void;
  onChangeDiff: (diff: RacquetDifficulty) => void;
  onChangeSpirit: (spirit: BadmintonSpiritId) => void;
  onJoinPvp: () => void;
  onStart: () => void;
  onExit: () => void;
}

export function WorldRacquetSetup({
  sport, title, uiFx, setupMode, setupDiff, setupSpirit, pendingHostName,
  onChangeMode, onChangeDiff, onChangeSpirit, onJoinPvp, onStart, onExit,
}: WorldRacquetSetupProps) {
  const isBadminton = sport === "badminton";

  return (
    <div className={cn("pointer-events-auto absolute inset-0 z-40 flex items-center justify-center p-3 [@media(max-height:520px)]:p-1.5", uiFx.scrimClass)}>
      <div className={cn("w-full max-w-[440px] max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/18 p-4 text-white [@media(max-height:520px)]:max-w-[560px] [@media(max-height:520px)]:p-3", uiFx.panelSurfaceClass)}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-black tracking-tight uppercase">{title}</h2>
            <p className="font-mono text-[10px] text-white/65">
              {isBadminton
                ? "Racket Rivals · Glass Wall Bounce · Tension · Spirits"
                : "Pickleball Rivals · Topspin & Slice Dink · Kitchen NVZ"}
            </p>
          </div>
          <button type="button" onClick={onExit} aria-label="Close match setup" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white/80 hover:bg-white/18 hover:text-white">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {pendingHostName ? (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2">
            <p className="truncate text-xs font-semibold text-white">{pendingHostName} opened a 1v1 court</p>
            <Button type="button" size="sm" onClick={onJoinPvp} className="h-8 shrink-0 bg-emerald-400 font-black text-zinc-950 hover:bg-emerald-300">Join 1v1</Button>
          </div>
        ) : null}

        <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-white/8 p-1">
          {MODE_TABS.map(({ id, label, Icon }) => (
            <button key={id} type="button" onClick={() => onChangeMode(id)} className={cn("inline-flex h-9 items-center justify-center gap-1 rounded-lg font-mono text-[11px] font-bold transition-colors", setupMode === id ? (isBadminton ? "bg-emerald-400 text-slate-950" : "bg-sky-400 text-slate-950") : "text-white/80 hover:bg-white/10")}>
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />{label}
            </button>
          ))}
        </div>

        {setupMode === "bot" ? (
          <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-xl border border-white/12 bg-white/5 p-1.5">
            {(["casual", "pro"] as const).map((d) => (
              <button key={d} type="button" onClick={() => onChangeDiff(d)} className={cn("h-8 rounded-lg font-mono text-[11px] font-bold uppercase transition-colors", setupDiff === d ? "bg-white text-slate-950" : "bg-white/10 text-white/80 hover:bg-white/18")}>
                {d === "casual" ? "Casual Bot" : "Pro Bot"}
              </button>
            ))}
          </div>
        ) : null}

        {isBadminton ? (
          <div className="mt-2.5 space-y-1.5">
            <p className="font-mono text-[10px] font-semibold tracking-wide text-white/65 uppercase">Spirit Power (Key 1)</p>
            <div className="grid grid-cols-3 gap-1.5">
              {BADMINTON_SPIRITS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => onChangeSpirit(sp.id)}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-2 text-left transition-colors",
                    setupSpirit === sp.id
                      ? "border-emerald-300 bg-emerald-500/18 text-white"
                      : "border-white/12 bg-white/5 text-white/75 hover:bg-white/10",
                  )}
                >
                  <span className="font-mono text-[10.5px] font-black tracking-tight" style={{ color: sp.colorHex }}>{sp.shortTag}</span>
                  <span className="mt-0.5 text-[10px] leading-tight text-white/70">{sp.desc}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <p className="mt-2.5 font-mono text-[10px] text-white/60">
          {isBadminton
            ? "WASD Move · Hold Space Power Swing · E/J Set-Drop · K Smash · Q Dash · 1 Spirit · 2 Awaken"
            : "WASD Move · Space Topspin · J Slice Dink · K Put-Away Smash · L Lob · Q Quick Lunge"}
        </p>

        <Button type="button" onClick={onStart} className="mt-3 h-10 w-full gap-1.5 font-mono text-xs font-black uppercase">
          <Play className="h-3.5 w-3.5" aria-hidden="true" />Step Onto Court
        </Button>
      </div>
    </div>
  );
}
