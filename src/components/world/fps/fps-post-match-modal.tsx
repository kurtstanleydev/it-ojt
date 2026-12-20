"use client";

import { LogOut, RotateCcw, Trophy } from "lucide-react";
import {
  FpsLeaderboardPanel,
  FpsPlayerFaceAvatar,
} from "@/components/world/fps/fps-leaderboard-panel";
import {
  computeHeadshotPct,
  computeKdRatio,
  type FpsLeaderboardEntry,
} from "@/lib/world/fps/fps-leaderboard-types";
import type { FpsCombatantState, FpsLiveFrame } from "@/lib/world/fps/fps-types";

interface FpsPostMatchModalProps {
  frame: FpsLiveFrame;
  sortedBoard: readonly FpsCombatantState[];
  leaderboardEntries: readonly FpsLeaderboardEntry[];
  currentUserId: string;
  statsSaved: boolean;
  onRematch: () => void;
  onExit: () => void;
}

export function FpsPostMatchModal({
  frame,
  sortedBoard,
  leaderboardEntries,
  currentUserId,
  statsSaved,
  onRematch,
  onExit,
}: FpsPostMatchModalProps) {
  const { self } = frame;
  const kd = computeKdRatio(self.kills, self.deaths);
  const hsPct = computeHeadshotPct(self.headshots, self.kills);

  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
      <div className="flex max-h-[90%] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-amber-400/40 bg-zinc-950 p-4 text-center shadow-2xl sm:p-5">
        <div className="flex items-center justify-center gap-2">
          <p className="font-mono text-xs uppercase tracking-widest text-amber-400">Match Complete</p>
          {statsSaved && (
            <span className="rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
              SAVED
            </span>
          )}
        </div>
        <h3 className="mt-1 text-xl font-black">{frame.winnerLabel ?? "Match Finished"}</h3>

        {/* Personal Match Stats Strip */}
        <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-lg border border-white/10 bg-white/5 p-2 font-mono text-xs">
          <div>
            <p className="text-[10px] text-zinc-400">K / D</p>
            <p className="font-bold tabular-nums text-white">{self.kills}/{self.deaths}</p>
          </div>
          <div>
            <p className="text-[10px] text-zinc-400">RATIO</p>
            <p className="font-bold tabular-nums text-amber-300">{kd.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-[10px] text-zinc-400">HEADSHOTS</p>
            <p className="font-bold tabular-nums text-emerald-300">{hsPct}%</p>
          </div>
          <div>
            <p className="text-[10px] text-zinc-400">STREAK</p>
            <p className="font-bold tabular-nums text-sky-300">{self.bestStreak}</p>
          </div>
        </div>

        <div className="mt-3 space-y-3 overflow-y-auto text-left">
          {/* Match Scoreboard */}
          <div className="space-y-1 font-mono text-xs">
            <p className="text-[10px] uppercase tracking-wider text-zinc-400">Match Standings</p>
            {sortedBoard.slice(0, 4).map((c, idx) => {
              const avatarStyle = leaderboardEntries.find((e) => e.userId === c.id)?.avatarStyle ?? null;
              return (
                <div
                  key={c.id}
                  className={`flex items-center justify-between rounded px-2.5 py-1.5 ${
                    c.isSelf ? "bg-amber-400/15 text-amber-200" : "bg-white/5 text-zinc-200"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="w-4 text-zinc-400">#{idx + 1}</span>
                    <FpsPlayerFaceAvatar name={c.name} avatarStyle={avatarStyle} size="sm" />
                    <span className="truncate font-sans font-semibold">{c.name}</span>
                  </div>
                  <span className="tabular-nums">{c.kills}K / {c.deaths}D ({c.headshots} HS)</span>
                </div>
              );
            })}
          </div>

          {/* Live Workspace Player Leaderboard */}
          {leaderboardEntries.length > 0 && (
            <div className="space-y-1.5 border-t border-white/10 pt-2.5">
              <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-amber-400">
                <Trophy className="h-3 w-3" />
                Workspace Player Leaderboard
              </p>
              <FpsLeaderboardPanel
                entries={leaderboardEntries}
                currentUserId={currentUserId}
                compact
              />
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onRematch}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-amber-500 px-5 text-xs font-bold text-zinc-950 hover:bg-amber-400"
          >
            <RotateCcw className="h-4 w-4" />
            Rematch
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/15 px-4 text-xs font-semibold text-zinc-200 hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" />
            Back to Island
          </button>
        </div>
      </div>
    </div>
  );
}
