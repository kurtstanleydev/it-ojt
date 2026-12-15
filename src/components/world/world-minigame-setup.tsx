"use client";

import { Bot, GraduationCap, Play, Shield, Swords, Trophy, Users, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BasketballStyleIcon } from "@/components/world/world-basketball-style-bar";
import type { FullCourtFormat } from "@/lib/world/basketball/fullcourt-types";
import { KUROKO_STYLE_ORDER, KUROKO_STYLES } from "@/lib/world/basketball/kuroko-styles";
import type { KurokoStyleId } from "@/lib/world/basketball/kuroko-types";
import type { BoxingBotDifficulty } from "@/lib/world/games/boxing-sim";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const BOXING_DIFFS: readonly { id: BoxingBotDifficulty; label: string; hint: string }[] = [
  { id: "sparring", label: "Sparring", hint: "Chill" },
  { id: "pro", label: "Pro", hint: "Balanced" },
  { id: "champ", label: "Champ", hint: "Fierce" },
];

export function BoxingPreMatchSetup({
  mode,
  difficulty,
  roundsToWin,
  pendingPvpHost,
  uiFx,
  onSelectMode,
  onSelectDifficulty,
  onSelectRounds,
  onJoinPendingPvp,
  onOpenTutorial,
  onStart,
  onExit,
}: {
  mode: "bot" | "pvp";
  difficulty: BoxingBotDifficulty;
  roundsToWin: 1 | 2;
  pendingPvpHost: string | null;
  uiFx: WorldUiFxProfile;
  onSelectMode: (next: "bot" | "pvp") => void;
  onSelectDifficulty: (next: BoxingBotDifficulty) => void;
  onSelectRounds: (next: 1 | 2) => void;
  onJoinPendingPvp: () => void;
  onOpenTutorial?: () => void;
  onStart: () => void;
  onExit: () => void;
}) {
  return (
    <div className={cn("pointer-events-auto absolute inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 [@media(max-height:520px)]:p-1.5", uiFx.scrimClass)}>
      <div className={cn("w-full max-w-[440px] max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/18 p-4 text-white sm:p-5 [@media(max-height:520px)]:max-w-[580px] [@media(max-height:520px)]:max-h-[96dvh] [@media(max-height:520px)]:p-3", uiFx.panelSurfaceClass)}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/40 bg-amber-400/15 text-amber-300">
              <Swords className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-black tracking-tight uppercase">Moby Boxing Ring</h2>
              <p className="font-mono text-[10px] text-white/65">Pick your opponent &amp; bout format</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {onOpenTutorial ? (
              <button
                type="button"
                onClick={onOpenTutorial}
                className="inline-flex h-7 items-center gap-1 rounded-full border border-emerald-300/35 bg-emerald-500/18 px-2.5 font-mono text-[10px] font-bold text-emerald-200 hover:bg-emerald-500/30 hover:text-white"
              >
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                Practice
              </button>
            ) : null}
            <span className="rounded-full border border-white/15 bg-white/8 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-white/75">
              {uiFx.quality}
            </span>
            <button
              type="button"
              onClick={onExit}
              aria-label="Leave boxing ring"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white/80 hover:bg-white/18 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {pendingPvpHost ? (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-black text-emerald-300 uppercase">Open Challenge</p>
              <p className="truncate text-xs font-semibold text-white">{pendingPvpHost} is waiting in the ring</p>
            </div>
            <Button type="button" size="sm" onClick={onJoinPendingPvp} className="h-8 shrink-0 bg-emerald-400 font-black text-zinc-950 hover:bg-emerald-300">
              Join 1v1
            </Button>
          </div>
        ) : null}

        <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-white/8 p-1">
          <button
            type="button"
            onClick={() => onSelectMode("bot")}
            className={cn(
              "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg font-mono text-[11px] font-bold transition-colors",
              mode === "bot" ? "bg-amber-400 text-slate-950" : "text-white/80 hover:bg-white/10",
            )}
          >
            <Bot className="h-3.5 w-3.5" aria-hidden="true" />
            Solo vs Bot
          </button>
          <button
            type="button"
            onClick={() => onSelectMode("pvp")}
            className={cn(
              "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg font-mono text-[11px] font-bold transition-colors",
              mode === "pvp" ? "bg-sky-400 text-slate-950" : "text-white/80 hover:bg-white/10",
            )}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Online 1v1 PvP
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {mode === "bot" ? (
            <div className="rounded-xl border border-white/12 bg-white/5 p-2.5">
              <p className="mb-1.5 font-mono text-[9.5px] font-bold tracking-wider text-white/60 uppercase">
                Bot Intensity
              </p>
              <div className="grid grid-cols-3 gap-1">
                {BOXING_DIFFS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onSelectDifficulty(d.id)}
                    className={cn(
                      "flex h-9 flex-col items-center justify-center rounded-lg font-mono transition-colors",
                      difficulty === d.id ? "bg-white text-slate-950" : "bg-white/10 text-white/80 hover:bg-white/18",
                    )}
                  >
                    <span className="text-[10px] font-black leading-none">{d.label}</span>
                    <span className="mt-0.5 text-[8px] opacity-70">{d.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-sky-400/25 bg-sky-500/10 p-2.5 text-[11px] text-sky-100">
              <Shield className="h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
              <span>Opens Blue Corner lobby for any teammate in Moby Gym to join.</span>
            </div>
          )}

          <div className="rounded-xl border border-white/12 bg-white/5 p-2.5">
            <p className="mb-1.5 font-mono text-[9.5px] font-bold tracking-wider text-white/60 uppercase">
              Bout Length
            </p>
            <div className="grid grid-cols-2 gap-1">
              {([
                { rounds: 1 as const, label: "Quick 1R" },
                { rounds: 2 as const, label: "Best of 3" },
              ] as const).map((opt) => (
                <button
                  key={opt.rounds}
                  type="button"
                  onClick={() => onSelectRounds(opt.rounds)}
                  className={cn(
                    "inline-flex h-9 items-center justify-center gap-1 rounded-lg font-mono text-[10.5px] font-black transition-colors",
                    roundsToWin === opt.rounds ? "bg-white text-slate-950" : "bg-white/10 text-white/80 hover:bg-white/18",
                  )}
                >
                  <Trophy className="h-3 w-3" aria-hidden="true" />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-2.5 font-mono text-[10px] text-white/55 [@media(max-height:520px)]:hidden">
          Controls: A/D or L/R footwork · J/K/L punch · S guard · W slip · Space special
        </p>

        <div className="mt-3.5 flex items-center justify-end gap-2 [@media(max-height:520px)]:mt-2.5">
          <Button type="button" size="sm" variant="outline" onClick={onExit} className="h-9 border-white/20 bg-white/8 text-white hover:bg-white/16">
            Cancel
          </Button>
          <Button type="button" size="sm" onClick={onStart} className="h-9 gap-1.5 bg-amber-400 px-4 font-black text-slate-950 hover:bg-amber-300">
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            {mode === "bot" ? "Enter Ring" : "Open 1v1 Lobby"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export type BasketballLaunchChoice = "fullcourt" | "online" | "kuroko";

const HOOPS_MODES: readonly {
  id: BasketballLaunchChoice;
  title: string;
  tag: string;
  icon: "bot" | "online" | "kuroko";
}[] = [
  { id: "fullcourt", title: "Solo Full-Court", tag: "1v1–3v3 vs AI", icon: "bot" },
  { id: "online", title: "Online Multiplayer", tag: "Team PvP Lobby", icon: "online" },
  { id: "kuroko", title: "Kuroko 1v1", tag: "Zone Arcade Duel", icon: "kuroko" },
];

const HOOPS_FORMATS: readonly FullCourtFormat[] = ["1v1", "2v2", "3v3"];

export function BasketballPreMatchSetup({
  choice,
  format,
  kurokoStyle,
  uiFx,
  onSelectChoice,
  onSelectFormat,
  onSelectKurokoStyle,
  onOpenTutorial,
  onStart,
  onExit,
}: {
  choice: BasketballLaunchChoice;
  format: FullCourtFormat;
  kurokoStyle: KurokoStyleId;
  uiFx: WorldUiFxProfile;
  onSelectChoice: (next: BasketballLaunchChoice) => void;
  onSelectFormat: (next: FullCourtFormat) => void;
  onSelectKurokoStyle: (next: KurokoStyleId) => void;
  onOpenTutorial?: () => void;
  onStart: () => void;
  onExit: () => void;
}) {
  return (
    <div className={cn("pointer-events-auto absolute inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 [@media(max-height:520px)]:p-1.5", uiFx.scrimClass)}>
      <div className={cn("w-full max-w-[480px] max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/18 p-4 text-white sm:p-5 [@media(max-height:520px)]:max-w-[580px] [@media(max-height:520px)]:max-h-[96dvh] [@media(max-height:520px)]:p-3", uiFx.panelSurfaceClass)}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex rounded bg-gradient-to-r from-red-600 to-amber-500 px-2 py-0.5 font-mono text-[10px] font-black italic text-white">
              OJT HOOPS
            </span>
            <h2 className="mt-1 text-sm font-black tracking-tight uppercase">Choose Court Mode</h2>
          </div>
          <div className="flex items-center gap-1.5">
            {onOpenTutorial ? (
              <button
                type="button"
                onClick={onOpenTutorial}
                className="inline-flex h-7 items-center gap-1 rounded-full border border-emerald-300/35 bg-emerald-500/18 px-2.5 font-mono text-[10px] font-bold text-emerald-200 hover:bg-emerald-500/30 hover:text-white"
              >
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                Practice
              </button>
            ) : null}
            <span className="rounded-full border border-white/15 bg-white/8 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-white/75">
              {uiFx.quality}
            </span>
            <button
              type="button"
              onClick={onExit}
              aria-label="Leave basketball court"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white/80 hover:bg-white/18 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 3 Mode Cards */}
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {HOOPS_MODES.map((m) => {
            const active = choice === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectChoice(m.id)}
                className={cn(
                  "flex flex-col items-start rounded-xl border p-2.5 text-left transition-colors",
                  active
                    ? m.id === "kuroko"
                      ? "border-amber-300 bg-amber-400/20 text-white"
                      : "border-sky-400 bg-sky-500/22 text-white"
                    : "border-white/12 bg-white/5 text-white/75 hover:bg-white/10",
                )}
              >
                {m.icon === "bot" ? (
                  <Bot className="h-4 w-4 text-sky-300" aria-hidden="true" />
                ) : m.icon === "online" ? (
                  <Users className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                ) : (
                  <Zap className="h-4 w-4 text-amber-300" aria-hidden="true" />
                )}
                <span className="mt-1.5 text-[11.5px] font-black leading-tight">{m.title}</span>
                <span className="mt-0.5 font-mono text-[9px] text-white/65">{m.tag}</span>
              </button>
            );
          })}
        </div>

        {/* Format Picker (Full-Court / Online) OR Kuroko Style Picker */}
        {choice !== "kuroko" ? (
          <div className="mt-3 rounded-xl border border-white/12 bg-white/5 p-2.5">
            <div className="mb-1.5 flex items-center justify-between">
              <p className="font-mono text-[9.5px] font-bold tracking-wider text-white/60 uppercase">
                Team Size
              </p>
              <span className="font-mono text-[9.5px] text-sky-300">
                {choice === "online" ? "Open slots auto-fill with bots" : `First to ${format === "3v3" ? 15 : 11}`}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {HOOPS_FORMATS.map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => onSelectFormat(fmt)}
                  className={cn(
                    "h-9 rounded-lg font-mono text-xs font-black uppercase transition-colors",
                    format === fmt ? "bg-sky-500 text-white" : "bg-white/10 text-white/80 hover:bg-white/18",
                  )}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-3 rounded-xl border border-white/12 bg-white/5 p-2.5">
            <p className="mb-1.5 font-mono text-[9.5px] font-bold tracking-wider text-white/60 uppercase">
              Starting Archetype
            </p>
            <div className="grid grid-cols-5 gap-1">
              {KUROKO_STYLE_ORDER.map((id) => {
                const spec = KUROKO_STYLES[id];
                const active = kurokoStyle === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectKurokoStyle(id)}
                    style={active ? { borderColor: spec.accentHex, backgroundColor: `${spec.accentHex}2a` } : undefined}
                    className={cn(
                      "flex h-12 flex-col items-center justify-center rounded-lg border px-1 font-mono transition-colors",
                      active ? "text-white" : "border-white/10 bg-white/5 text-white/70 hover:bg-white/12",
                    )}
                  >
                    <BasketballStyleIcon id={id} className="h-3.5 w-3.5" style={{ color: spec.accentHex }} />
                    <span className="mt-1 truncate text-[9px] font-bold">{spec.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-3.5 flex items-center justify-end gap-2 [@media(max-height:520px)]:mt-2.5">
          <Button type="button" size="sm" variant="outline" onClick={onExit} className="h-9 border-white/20 bg-white/8 text-white hover:bg-white/16">
            Leave Court
          </Button>
          <Button type="button" size="sm" onClick={onStart} className="h-9 gap-1.5 bg-sky-500 px-4 font-black text-white hover:bg-sky-400">
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            {choice === "fullcourt"
              ? `Tip-Off (${format})`
              : choice === "online"
                ? `Open ${format} Lobby`
                : "Start Kuroko 1v1"}
          </Button>
        </div>
      </div>
    </div>
  );
}
