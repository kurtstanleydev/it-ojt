"use client";

import { useMemo, useState } from "react";
import { Award, RefreshCw, Trophy } from "lucide-react";
import { FpsWeaponIcon } from "@/components/world/fps/fps-icons";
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

const SKIN_PALETTE = ["#F7D5B0", "#E8B98E", "#C99264", "#A46F48", "#F2C7A2"] as const;
const HAIR_PALETTE = ["#1E293B", "#3B2417", "#0F172A", "#573A26", "#27272A"] as const;
const VISOR_PALETTE = ["#38BDF8", "#F59E0B", "#10B981", "#F43F5E", "#A855F7"] as const;

function nameHash(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i += 1) {
    h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  }
  return Math.abs(h);
}

/**
 * Renders a teammate's real uploaded face photo (`avatarUrl`) when available,
 * or a crisp illustrated tactical face portrait deterministically styled from their name.
 */
export function FpsPlayerFaceAvatar({
  name,
  avatarUrl,
  size = "md",
  ringClass = "ring-white/25",
}: {
  name: string;
  avatarUrl: string | null;
  size?: "sm" | "md" | "lg";
  ringClass?: string;
}) {
  const dim = size === "lg" ? "h-12 w-12" : size === "md" ? "h-8 w-8" : "h-6 w-6";
  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name}
        className={`${dim} shrink-0 rounded-full object-cover ring-2 ${ringClass}`}
      />
    );
  }
  const h = nameHash(name);
  const skin = SKIN_PALETTE[h % SKIN_PALETTE.length]!;
  const hair = HAIR_PALETTE[(h >> 3) % HAIR_PALETTE.length]!;
  const accent = VISOR_PALETTE[(h >> 6) % VISOR_PALETTE.length]!;

  return (
    <span
      className={`inline-flex ${dim} shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-900 ring-2 ${ringClass}`}
      aria-label={name}
    >
      <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
        <rect width="40" height="40" fill="#18181B" />
        {/* Tactical collar / shoulders */}
        <path d="M5 40c2-7.5 8-11 15-11s13 3.5 15 11z" fill={accent} opacity="0.85" />
        <path d="M13 29h14l-2 11H15z" fill="#0F172A" opacity="0.55" />
        {/* Head & ears */}
        <circle cx="11.5" cy="20" r="2.2" fill={skin} />
        <circle cx="28.5" cy="20" r="2.2" fill={skin} />
        <circle cx="20" cy="19.5" r="8.5" fill={skin} />
        {/* Hair / tactical helmet dome */}
        <path d="M11 18c0-6 4-10.5 9-10.5s9 4.5 9 10.5c-2.5-2.2-5.5-3-9-3s-6.5.8-9 3z" fill={hair} />
        {/* Tactical headset band + mic */}
        <path d="M10.5 18.5v4M29.5 18.5v4" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
        <path d="M11 22.5l5 2" stroke="#475569" strokeWidth="1.2" strokeLinecap="round" />
        {/* Expressive eyes & confident grin */}
        <circle cx="16.8" cy="19.8" r="1.25" fill="#0F172A" />
        <circle cx="23.2" cy="19.8" r="1.25" fill="#0F172A" />
        <path d="M17.2 23.8c1.5 1.1 4.1 1.1 5.6 0" fill="none" stroke="#7C4A2B" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    </span>
  );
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
  const podium = !compact && ranked.length > 0 ? ranked.slice(0, 3) : [];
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

      {/* Top-3 Teammate Face Podium Cards */}
      {podium.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {podium.map((row, idx) => {
            const ring =
              idx === 0
                ? "ring-amber-400"
                : idx === 1
                  ? "ring-zinc-300"
                  : "ring-orange-400";
            const border =
              idx === 0
                ? "border-amber-400/50 bg-amber-400/10"
                : idx === 1
                  ? "border-zinc-300/30 bg-white/[0.04]"
                  : "border-orange-400/35 bg-orange-400/10";
            return (
              <div
                key={row.userId}
                className={`flex flex-col items-center rounded-xl border p-2.5 text-center font-mono ${border}`}
              >
                <span className="mb-1 text-[10px] font-black text-amber-300">#{idx + 1}</span>
                <FpsPlayerFaceAvatar name={row.name} avatarUrl={row.avatarUrl} size="lg" ringClass={ring} />
                <p className="mt-1.5 w-full truncate font-sans text-xs font-bold text-white">{row.name}</p>
                <span className={`mt-0.5 rounded border px-1.5 py-0.5 text-[9px] font-semibold ${RANK_STYLE[row.rankTier]}`}>
                  {row.rankTier}
                </span>
                <div className="mt-1.5 flex items-center gap-1.5 text-[10px] tabular-nums text-zinc-300">
                  <span className="font-bold text-emerald-400">{row.viewWins}W</span>
                  <span>{row.viewKills}K</span>
                  <span>{row.viewKd.toFixed(2)}</span>
                </div>
              </div>
            );
          })}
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
          <div className="flex items-center gap-3 text-[11px] tabular-nums text-zinc-200">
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
                <div className="flex min-w-0 items-center gap-2.5">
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
                  <FpsPlayerFaceAvatar
                    name={row.name}
                    avatarUrl={row.avatarUrl}
                    size={compact ? "sm" : "md"}
                    ringClass={isMe ? "ring-amber-400" : "ring-white/25"}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-sans text-xs font-semibold">{row.name}</span>
                      {!compact && (
                        <span className={`hidden rounded border px-1 py-0.2 text-[9px] font-semibold sm:inline ${RANK_STYLE[row.rankTier]}`}>
                          {row.rankTier}
                        </span>
                      )}
                    </div>
                    {!compact && (
                      <p className="flex items-center gap-1.5 text-[10px] text-zinc-400">
                        <FpsWeaponIcon weapon={row.favoriteWeapon} className="h-3 w-7 text-zinc-300" />
                        <span>{getFpsWeaponSpec(row.favoriteWeapon).shortName}</span>
                        <span>· {row.viewMatches}m</span>
                        <span>· {row.bestStreak} streak</span>
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2.5 text-[11px] tabular-nums">
                  <span className="font-bold text-emerald-400">{row.viewWins}W</span>
                  <span>{row.viewKills}K</span>
                  <span className="text-amber-300">{row.viewKd.toFixed(2)}</span>
                  {!compact && <span className="hidden text-sky-300 sm:inline">{row.viewHsPct}% HS</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
