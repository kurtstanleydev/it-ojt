"use client";

import { useMemo, useState } from "react";
import { Award, Crosshair, RefreshCw, Trophy } from "lucide-react";
import {
  computeHeadshotPct,
  computeKdRatio,
  type FpsLeaderboardEntry,
  type FpsRankTier,
} from "@/lib/world/fps/fps-leaderboard-types";
import type { FpsGameMode } from "@/lib/world/fps/fps-types";
import { getFpsWeaponSpec } from "@/lib/world/fps/fps-weapons";

interface FpsLeaderboardPanelProps {
  entries: readonly FpsLeaderboardEntry[];
  currentUserId: string;
  loading?: boolean;
  compact?: boolean;
  onRefresh?: () => void;
}

type ModeFilter = "all" | FpsGameMode;

const RANK_STYLE: Record<FpsRankTier, string> = {
  "Global Elite": "border-amber-400/60 bg-amber-400/20 text-amber-300",
  Supreme: "border-rose-400/60 bg-rose-400/20 text-rose-300",
  "Legendary Eagle": "border-violet-400/60 bg-violet-400/20 text-violet-300",
  "Master Guardian": "border-sky-400/60 bg-sky-400/20 text-sky-300",
  "Gold Nova": "border-emerald-400/60 bg-emerald-400/20 text-emerald-300",
  Silver: "border-white/15 bg-white/5 text-zinc-300",
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "")).toUpperCase() || "OP";
}

export function FpsLeaderboardPanel({
  entries,
  currentUserId,
  loading = false,
  compact = false,
  onRefresh,
}: FpsLeaderboardPanelProps) {
  const [filter, setFilter] = useState<ModeFilter>("all");

  const ranked = useMemo(() => {
    const mapped = entries.map((e) => {
      if (filter === "all") {
        return {
          ...e,
          viewMatches: e.matches,
          viewWins: e.wins,
          viewKills: e.kills,
          viewDeaths: e.deaths,
          viewKd: e.kd,
          viewHsPct: e.hsPct,
        };
      }
      const b = e.byMode[filter];
      return {
        ...e,
        viewMatches: b.matches,
        viewWins: b.wins,
        viewKills: b.kills,
        viewDeaths: b.deaths,
        viewKd: computeKdRatio(b.kills, b.deaths),
        viewHsPct: computeHeadshotPct(b.headshots, b.kills),
      };
    });
    return mapped
      .filter((r) => filter === "all" || r.viewMatches > 0)
      .sort((a, b) => b.viewWins - a.viewWins || b.viewKills - a.viewKills || b.viewKd - a.viewKd);
  }, [entries, filter]);

  const visible = compact ? ranked.slice(0, 5) : ranked;
  const selfRow = ranked.find((r) => r.userId === currentUserId);
  const selfRank = selfRow ? ranked.indexOf(selfRow) + 1 : null;

  return (
    <div className="space-y-3 text-xs">
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-0.5 font-mono text-[11px]">
            {(
              [
                { id: "all", label: "All" },
                { id: "1v1", label: "1v1" },
                { id: "ffa", label: "FFA" },
                { id: "tdm", label: "TDM" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  filter === tab.id
                    ? "bg-amber-500 text-zinc-950"
                    : "text-zinc-300 hover:bg-white/10"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 px-2.5 font-mono text-[11px] text-zinc-300 hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          )}
        </div>
      )}

      {!compact && selfRow && selfRank !== null && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-2 font-mono">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-400" />
            <span className="font-bold text-amber-200">Your Rank #{selfRank}</span>
            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${RANK_STYLE[selfRow.rankTier]}`}>
              {selfRow.rankTier}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-zinc-200 tabular-nums">
            <span>{selfRow.viewWins}W</span>
            <span>{selfRow.viewKills}K</span>
            <span>{selfRow.viewKd.toFixed(2)} K/D</span>
            <span>{selfRow.viewHsPct}% HS</span>
          </div>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-white/10 bg-white/5 py-7 text-center text-zinc-400">
          <Award className="mb-1.5 h-6 w-6 text-zinc-500" />
          <p className="font-medium text-zinc-300">
            {loading ? "Loading player rankings..." : "No matches recorded yet"}
          </p>
          <p className="mt-0.5 text-[11px]">
            Finish any 1v1, FFA, or TDM match to claim the #1 spot.
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          {visible.map((row, idx) => {
            const isMe = row.userId === currentUserId;
            return (
              <div
                key={row.userId}
                className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 font-mono ${
                  isMe
                    ? "border-amber-400/45 bg-amber-400/15 text-amber-100"
                    : "border-white/10 bg-white/[0.04] text-zinc-200"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`w-5 text-center text-[11px] font-black tabular-nums ${
                      idx === 0
                        ? "text-amber-400"
                        : idx === 1
                          ? "text-zinc-300"
                          : idx === 2
                            ? "text-orange-400"
                            : "text-zinc-500"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  {row.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={row.avatarUrl}
                      alt=""
                      className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-white/20"
                    />
                  ) : (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold">
                      {getInitials(row.name)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-sans text-xs font-semibold">{row.name}</span>
                      {!compact && (
                        <span className={`hidden sm:inline rounded border px-1 py-0.2 text-[9px] font-semibold ${RANK_STYLE[row.rankTier]}`}>
                          {row.rankTier}
                        </span>
                      )}
                    </div>
                    {!compact && (
                      <p className="flex items-center gap-1.5 text-[10px] text-zinc-400">
                        <Crosshair className="h-2.5 w-2.5" />
                        <span>{getFpsWeaponSpec(row.favoriteWeapon).shortName}</span>
                        <span>·</span>
                        <span>Best {row.bestStreak} streak</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5 text-[11px] tabular-nums">
                  <span className="font-bold text-amber-300">{row.viewWins}W</span>
                  <span>{row.viewKills}K</span>
                  <span className="text-zinc-400">{row.viewKd.toFixed(2)}</span>
                  {!compact && (
                    <span className="hidden w-11 text-right text-emerald-300 sm:inline">
                      {row.viewHsPct}% HS
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
