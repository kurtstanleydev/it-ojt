"use client";

import { useMemo, useState } from "react";
import { Award, RefreshCw, Trophy } from "lucide-react";
import { FpsWeaponIcon } from "@/components/world/fps/fps-icons";
import { resolveAvatarStyle } from "@/lib/world/avatar/avatar-style-catalog";
import {
  computeHeadshotPct,
  computeKdRatio,
  type FpsLeaderboardEntry,
  type FpsRankTier,
} from "@/lib/world/fps/fps-leaderboard-types";
import type { FpsGameMode } from "@/lib/world/fps/fps-types";
import { getFpsWeaponSpec } from "@/lib/world/fps/fps-weapons";
import type { WorldAvatarStyle } from "@/lib/world/types";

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
 * Renders a teammate's actual `/world` customized avatar portrait (skin tone, hair style/color,
 * shirt color, glasses/shades, headwear, facial hair) for the FPS leaderboard & scoreboard.
 */
export function FpsPlayerFaceAvatar({
  name,
  avatarStyle,
  size = "md",
  ringClass = "ring-white/25",
}: {
  name: string;
  avatarUrl?: string | null;
  avatarStyle?: WorldAvatarStyle | null;
  size?: "sm" | "md" | "lg";
  ringClass?: string;
}) {
  const dim = size === "lg" ? "h-12 w-12" : size === "md" ? "h-8 w-8" : "h-6 w-6";
  const h = nameHash(name);
  const resolved = avatarStyle ? resolveAvatarStyle(avatarStyle) : null;
  const skin = resolved?.skinColor ?? SKIN_PALETTE[h % SKIN_PALETTE.length]!;
  const hair = resolved?.hairColor ?? HAIR_PALETTE[(h >> 3) % HAIR_PALETTE.length]!;
  const shirt = resolved?.shirtColor ?? VISOR_PALETTE[(h >> 6) % VISOR_PALETTE.length]!;
  const hairStyle = resolved?.hairStyle ?? "classic";
  const eyewear = resolved?.eyewear ?? "none";
  const accessory = resolved?.accessory ?? "none";
  const facialHair = resolved?.facialHair ?? "none";
  const isLongHair = hairStyle === "long" || hairStyle === "bob" || hairStyle === "ponytail" || hairStyle === "twin-buns" || hairStyle === "braids";

  return (
    <span
      className={`inline-flex ${dim} shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-900 ring-2 ${ringClass}`}
      aria-label={name}
    >
      <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
        <rect width="40" height="40" fill="#18181B" />
        {/* Back hair for long/bob/ponytail styles */}
        {isLongHair && <path d="M9 17c0-7 5-11 11-11s11 4 11 11v13H9z" fill={hair} />}
        {/* Customized /world shirt / tactical torso */}
        <path d="M5 40c2-7.5 8-11 15-11s13 3.5 15 11z" fill={shirt} />
        <path d="M16 29h8l-1.5 6h-5z" fill="#0F172A" opacity="0.25" />
        {/* Neck, ears & head */}
        <rect x="17.2" y="25.5" width="5.6" height="4.5" rx="2" fill={skin} />
        <circle cx="11.5" cy="19.8" r="2.2" fill={skin} />
        <circle cx="28.5" cy="19.8" r="2.2" fill={skin} />
        <circle cx="20" cy="19.5" r="8.6" fill={skin} />
        {/* Hair front cap */}
        {hairStyle !== "bald" && (
          <path
            d={
              hairStyle === "spiky"
                ? "M11 17l2-7 4 3 3-5 3 5 4-3 2 7c-3-2-6-2.5-9-2.5s-6 .5-9 2.5z"
                : hairStyle === "afro"
                  ? "M10.5 18c0-6.5 4.2-11 9.5-11s9.5 4.5 9.5 11c-2-1.8-4.5-2.6-9.5-2.6S12.5 16.2 10.5 18z"
                  : "M11 18c0-6 4-10.5 9-10.5s9 4.5 9 10.5c-2.5-2.2-5.5-3-9-3s-6.5.8-9 3z"
            }
            fill={hair}
          />
        )}
        {/* Headwear accessory (cap / beanie / headphones / crown) */}
        {(accessory === "cap" || accessory === "beanie") && (
          <path d="M10.5 14.5c1-5 4.5-7.5 9.5-7.5s8.5 2.5 9.5 7.5z" fill={shirt} />
        )}
        {accessory === "cap" && <rect x="10" y="13.5" width="22" height="2.4" rx="1.2" fill="#0F172A" opacity="0.65" />}
        {accessory === "headphones" && (
          <>
            <path d="M10.5 19a9.5 9.5 0 0 1 19 0" fill="none" stroke="#334155" strokeWidth="2.2" />
            <rect x="8.8" y="17.5" width="2.8" height="5.5" rx="1.2" fill="#38BDF8" />
            <rect x="28.4" y="17.5" width="2.8" height="5.5" rx="1.2" fill="#38BDF8" />
          </>
        )}
        {accessory === "crown" && (
          <path d="M13 11l2-4 5 3 5-3 2 4z" fill="#FACC15" />
        )}
        {/* Eyes & smile */}
        <circle cx="16.8" cy="19.8" r="1.3" fill="#0F172A" />
        <circle cx="23.2" cy="19.8" r="1.3" fill="#0F172A" />
        {/* Eyewear (glasses / sunglasses) */}
        {eyewear !== "none" && (
          <g stroke="#0F172A" strokeWidth="1.15" fill={eyewear === "shades" || eyewear === "visor" ? "#0F172A" : "rgba(255,255,255,0.22)"}>
            <rect x="13.4" y="17.8" width="5.6" height="4" rx="1.2" />
            <rect x="21" y="17.8" width="5.6" height="4" rx="1.2" />
            <line x1="19" y1="19.6" x2="21" y2="19.6" />
          </g>
        )}
        {/* Facial hair */}
        {(facialHair === "full-beard" || facialHair === "goatee" || facialHair === "stubble") && (
          <path d="M15.5 24.2c1.5 2.4 7.5 2.4 9 0v1.8c-1.5 2.2-7.5 2.2-9 0z" fill={hair} opacity="0.85" />
        )}
        {facialHair === "mustache" && (
          <path d="M16.5 23.2c1.5-.9 5.5-.9 7 0" stroke={hair} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        )}
        <path d="M17.4 23.8c1.4 1 3.8 1 5.2 0" fill="none" stroke="#7C4A2B" strokeWidth="1.2" strokeLinecap="round" />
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
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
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
                className={`flex min-w-0 flex-col items-center rounded-xl border p-1.5 text-center font-mono sm:p-2.5 ${border}`}
              >
                <span className="mb-1 text-[10px] font-black text-amber-300">#{idx + 1}</span>
                <FpsPlayerFaceAvatar name={row.name} avatarStyle={row.avatarStyle} size="lg" ringClass={ring} />
                <p className="mt-1.5 w-full truncate font-sans text-[11px] font-bold text-white sm:text-xs">{row.name}</p>
                <span className={`mt-0.5 max-w-full truncate rounded border px-1 py-0.5 text-[8.5px] font-semibold sm:px-1.5 sm:text-[9px] ${RANK_STYLE[row.rankTier]}`}>
                  {row.rankTier}
                </span>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-[9.5px] tabular-nums text-zinc-300 sm:mt-1.5 sm:text-[10px]">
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
                    avatarStyle={row.avatarStyle}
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
