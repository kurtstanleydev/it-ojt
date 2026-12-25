"use client";

import { Crown, Dumbbell, Flame, Gauge, Swords, Timer, Truck } from "lucide-react";
import { useState } from "react";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import {
  CHALLENGE_GAME_LABELS,
  type ChallengeGameId,
} from "@/components/world/use-world-challenges";
import { PesoAmount } from "@/components/world/world-peso-mark";
import {
  WORLD_CROWN_LABELS,
  type WorldGrindLeaderboardEntry,
  type WorldIslandRecords,
} from "@/lib/world/progression/world-progression";
import { cn } from "@/lib/utils";

const CHALLENGE_GAMES: readonly ChallengeGameId[] = ["badminton", "kart", "boxing", "basketball"];

function formatLapMs(ms: number): string {
  const sec = ms / 1000;
  const mins = Math.floor(sec / 60);
  const rem = (sec % 60).toFixed(2).padStart(5, "0");
  return mins > 0 ? `${mins}:${rem}` : `${rem}s`;
}

interface WorldGrindRanksTabProps {
  currentUserId: string;
  leaderboard: readonly WorldGrindLeaderboardEntry[];
  records: WorldIslandRecords;
  onlineUserIds: readonly string[];
  onChallenge?: (userId: string, name: string, game: ChallengeGameId) => void;
}

export function WorldGrindRanksTab({
  currentUserId,
  leaderboard,
  records,
  onlineUserIds,
  onChallenge,
}: WorldGrindRanksTabProps) {
  const [openChallengeFor, setOpenChallengeFor] = useState<string | null>(null);
  const onlineSet = new Set(onlineUserIds);

  return (
    <div className="space-y-4">
      {/* Live Island Records Board */}
      <div className="space-y-2">
        <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
          Island Records
        </h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#111622] p-2.5">
            <div className="flex items-center justify-between font-mono text-[9.5px] uppercase text-zinc-400">
              <span>Top Speed</span>
              <Gauge className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            </div>
            <p className="mt-1 font-mono text-sm font-black text-white tabular-nums">
              {records.topSpeedKph ? `${records.topSpeedKph.value} km/h` : "—"}
            </p>
            <p className="truncate font-mono text-[9.5px] text-zinc-400">
              {records.topSpeedKph?.name ?? "Hit Expressway Radar"}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111622] p-2.5">
            <div className="flex items-center justify-between font-mono text-[9.5px] uppercase text-zinc-400">
              <span>Fastest Lap</span>
              <Timer className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            </div>
            <p className="mt-1 font-mono text-sm font-black text-white tabular-nums">
              {records.fastestKartLapMs ? formatLapMs(records.fastestKartLapMs.value) : "—"}
            </p>
            <p className="truncate font-mono text-[9.5px] text-zinc-400">
              {records.fastestKartLapMs?.name ?? "Karting GP Record"}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111622] p-2.5">
            <div className="flex items-center justify-between font-mono text-[9.5px] uppercase text-zinc-400">
              <span>Delivery Combo</span>
              <Truck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            </div>
            <p className="mt-1 font-mono text-sm font-black text-white tabular-nums">
              {records.topDeliveryCombo ? `${records.topDeliveryCombo.value}×` : "—"}
            </p>
            <p className="truncate font-mono text-[9.5px] text-zinc-400">
              {records.topDeliveryCombo?.name ?? "Chain Express Runs"}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111622] p-2.5">
            <div className="flex items-center justify-between font-mono text-[9.5px] uppercase text-zinc-400">
              <span>Gym / Ring</span>
              <Dumbbell className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
            </div>
            <p className="mt-1 font-mono text-sm font-black text-white tabular-nums">
              {records.topGymScore ? `${records.topGymScore.value} pts` : "—"}
            </p>
            <p className="truncate font-mono text-[9.5px] text-zinc-400">
              {records.topGymScore?.name ?? "Moby Gym Record"}
            </p>
          </div>
        </div>
      </div>

      {/* Team Leaderboard */}
      <div className="space-y-2">
        <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
          Team Leaderboard
        </h3>

        {leaderboard.length === 0 ? (
          <p className="py-10 text-center font-mono text-xs text-zinc-400">
            Play any mini-game or finish a delivery to claim #1 on the island!
          </p>
        ) : (
          leaderboard.map((entry, idx) => {
            const isSelf = entry.userId === currentUserId;
            const isOnline = onlineSet.has(entry.userId);
            const pickerOpen = openChallengeFor === entry.userId;
            return (
              <div
                key={entry.userId}
                className={cn(
                  "rounded-xl border px-3.5 py-2.5",
                  isSelf ? "border-amber-400/45 bg-amber-400/[0.08]" : "border-white/10 bg-[#111622]",
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-black tabular-nums",
                        idx === 0
                          ? "bg-amber-400 text-zinc-950"
                          : idx === 1
                            ? "bg-zinc-300 text-zinc-950"
                            : idx === 2
                              ? "bg-amber-700 text-white"
                              : "bg-white/[0.06] text-zinc-400",
                      )}
                    >
                      {idx + 1}
                    </span>
                    <SettingsAvatar name={entry.name} seed={entry.userId} avatarUrl={entry.avatarUrl} size="sm" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-white">{entry.name}</span>
                        {isSelf ? (
                          <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-zinc-200">
                            You
                          </span>
                        ) : null}
                        {entry.crowns.map((c) => (
                          <span
                            key={c}
                            className="inline-flex items-center gap-0.5 rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-300"
                          >
                            <Crown className="h-2.5 w-2.5" aria-hidden="true" />
                            {WORLD_CROWN_LABELS[c]}
                          </span>
                        ))}
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] text-zinc-400 tabular-nums">
                        Lv.{entry.level} {entry.title} · {entry.totalWins}W
                        {entry.bestStreak >= 2 ? (
                          <span className="ml-1 inline-flex items-center gap-0.5 text-orange-300">
                            <Flame className="h-2.5 w-2.5" aria-hidden="true" />
                            {entry.bestStreak}W
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    {!isSelf && isOnline && onChallenge ? (
                      <button
                        type="button"
                        onClick={() => setOpenChallengeFor(pickerOpen ? null : entry.userId)}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2 font-mono text-[10px] font-bold text-sky-200 transition-colors hover:bg-sky-500/25 active:scale-95"
                      >
                        <Swords className="h-3 w-3" aria-hidden="true" />
                        <span>Duel</span>
                      </button>
                    ) : null}
                    <div className="text-right font-mono tabular-nums">
                      <p className="text-xs font-bold text-amber-300">
                        <PesoAmount value={entry.pesos} />
                      </p>
                      <p className="text-[10px] text-sky-300">{entry.xp.toLocaleString()} XP</p>
                    </div>
                  </div>
                </div>

                {pickerOpen && onChallenge ? (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2">
                    <span className="font-mono text-[10px] text-zinc-400">Challenge to:</span>
                    {CHALLENGE_GAMES.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          onChallenge(entry.userId, entry.name, g);
                          setOpenChallengeFor(null);
                        }}
                        className="rounded-md border border-white/15 bg-white/[0.06] px-2 py-1 font-mono text-[10px] font-bold text-white transition-colors hover:border-amber-400/50 hover:bg-amber-400/15 hover:text-amber-200"
                      >
                        {CHALLENGE_GAME_LABELS[g]}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
