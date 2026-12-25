"use client";

import {
  CheckCircle2,
  ClipboardCheck,
  Coins,
  Crown,
  Flame,
  Gift,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import type { WorldGrindToastState } from "@/components/world/use-world-progression";
import {
  computeGrindLevelState,
  getWinStreakMultiplier,
  SHIFT_BONUS_PESOS,
  SHIFT_BONUS_XP,
  WORLD_CROWN_LABELS,
  type WorldGrindLeaderboardEntry,
  type WorldGrindProfile,
} from "@/lib/world/progression/world-progression";
import { cn } from "@/lib/utils";

const STREAK_STEPS = [
  { streak: 1, mult: "1.0×" },
  { streak: 2, mult: "1.2×" },
  { streak: 3, mult: "1.4×" },
  { streak: 4, mult: "1.7×" },
  { streak: 5, mult: "2.0×" },
] as const;

export function WorldGrindWalletButton({
  pesos,
  level,
  winStreak,
  readyCount,
  onClick,
}: {
  pesos: number;
  level: number;
  winStreak: number;
  readyCount: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={`Island Grind · Lv.${level} · ₱${pesos.toLocaleString()}`}
      className="relative inline-flex h-7 items-center gap-1.5 rounded-md px-2 font-mono text-[11px] font-semibold text-foreground transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Coins className="h-3.5 w-3.5 text-amber-500" strokeWidth={1.9} aria-hidden="true" />
      <span className="tabular-nums">₱{pesos.toLocaleString()}</span>
      <span className="hidden text-[10px] text-muted-foreground tabular-nums sm:inline">Lv.{level}</span>
      {winStreak >= 2 ? (
        <span className="inline-flex items-center gap-0.5 text-[10px] text-orange-500 tabular-nums">
          <Flame className="h-3 w-3" aria-hidden="true" />
          {winStreak}
        </span>
      ) : null}
      {readyCount > 0 ? (
        <span aria-label={`${readyCount} bounty ready`} className="h-1.5 w-1.5 rounded-full bg-amber-400" />
      ) : null}
    </button>
  );
}

export function WorldGrindToast({
  toast,
  onOpenGrind,
  onDismiss,
}: {
  toast: WorldGrindToastState;
  onOpenGrind: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="pointer-events-none absolute top-13 right-3 left-3 z-40 flex justify-center [@media(max-height:520px)]:top-10">
      <button
        type="button"
        onClick={() => {
          onDismiss();
          onOpenGrind();
        }}
        className="pointer-events-auto flex max-w-[min(28rem,calc(100vw-1.5rem))] items-center gap-2.5 rounded-xl border border-amber-400/45 bg-[#0B0F18]/96 px-3.5 py-2 text-left text-zinc-100 shadow-2xl transition-transform active:scale-[0.98]"
      >
        <Coins className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] font-bold">
            <span className="text-white">{toast.headline}</span>
            <span className="text-amber-300 tabular-nums">+₱{toast.pesos}</span>
            <span className="text-sky-300 tabular-nums">+{toast.xp} XP</span>
            {toast.streakMult && toast.streakCount ? (
              <span className="inline-flex items-center gap-0.5 rounded bg-orange-500/20 px-1.5 py-0.5 text-[9.5px] text-orange-300 tabular-nums">
                <Flame className="h-2.5 w-2.5" aria-hidden="true" />
                {toast.streakCount}W · {toast.streakMult.toFixed(1)}×
              </span>
            ) : null}
            {toast.leveledUpTo ? (
              <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 text-[9.5px] text-emerald-300">
                LV.{toast.leveledUpTo}!
              </span>
            ) : null}
          </div>
          {toast.bountyReady ? (
            <p className="mt-0.5 truncate font-mono text-[10px] text-emerald-300">
              Bounty ready to claim: {toast.bountyReady}
            </p>
          ) : null}
        </div>
      </button>
    </div>
  );
}

interface WorldGrindModalProps {
  currentUserId: string;
  profile: WorldGrindProfile;
  leaderboard: readonly WorldGrindLeaderboardEntry[];
  hasTodayShiftLog: boolean;
  busyAction: string | null;
  onClaimBounty: (bountyId: string) => void;
  onClaimShiftBonus: () => void;
  onRefresh: () => void;
  onClose: () => void;
}

export function WorldGrindModal({
  currentUserId,
  profile,
  leaderboard,
  hasTodayShiftLog,
  busyAction,
  onClaimBounty,
  onClaimShiftBonus,
  onRefresh,
  onClose,
}: WorldGrindModalProps) {
  const [tab, setTab] = useState<"grind" | "ranks">("grind");
  const lvl = computeGrindLevelState(profile.xp);
  const mult = getWinStreakMultiplier(profile.winStreak);
  const shiftClaimed = profile.shiftBonusClaimedDate === profile.dailyDate;

  useEffect(() => {
    onRefresh();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onRefresh]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Island Grind & Ranks"
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#070B14]/72 p-2.5 pt-[max(0.6rem,env(safe-area-inset-top))] pb-[max(0.6rem,env(safe-area-inset-bottom))] pl-[max(0.6rem,env(safe-area-inset-left))] pr-[max(0.6rem,env(safe-area-inset-right))] sm:p-5 [@media(max-height:520px)]:p-1.5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#0B0F18]/96 text-zinc-100 shadow-2xl [@media(max-height:520px)]:max-h-[96dvh]"
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0B0F18] px-4 py-2.5 sm:px-5 [@media(max-height:520px)]:py-1.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <span className="truncate font-mono text-xs font-extrabold uppercase tracking-[0.14em] text-white sm:text-[13px]">
                Island Grind
              </span>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] p-0.5 font-mono text-[10.5px]">
              <button
                type="button"
                onClick={() => setTab("grind")}
                className={cn(
                  "rounded-md px-2.5 py-1 font-bold uppercase transition-colors",
                  tab === "grind" ? "bg-amber-400 text-zinc-950" : "text-zinc-400 hover:text-white",
                )}
              >
                Daily Bounties
              </button>
              <button
                type="button"
                onClick={() => setTab("ranks")}
                className={cn(
                  "rounded-md px-2.5 py-1 font-bold uppercase transition-colors",
                  tab === "ranks" ? "bg-amber-400 text-zinc-950" : "text-zinc-400 hover:text-white",
                )}
              >
                Leaderboard
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Island Grind"
            className="inline-flex h-8 w-8 shrink-0 touch-manipulation items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-zinc-300 transition-colors hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {/* Body */}
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 [@media(max-height:520px)]:p-3">
          {tab === "grind" ? (
            <div className="space-y-4">
              {/* Top Stats Row: Pesos, Level/Rep, Win Streak */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-[#111622] p-3">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    <span>Wallet</span>
                    <Coins className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  </div>
                  <p className="mt-1 font-mono text-2xl font-black text-amber-300 tabular-nums">
                    ₱{profile.pesos.toLocaleString()}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-zinc-400 tabular-nums">
                    Lifetime ₱{profile.lifetimePesos.toLocaleString()}
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#111622] p-3">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    <span>{lvl.title}</span>
                    <Zap className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-mono text-2xl font-black text-white tabular-nums">
                      Lv.{lvl.level}
                    </span>
                    <span className="font-mono text-[10px] text-sky-300 tabular-nums">
                      {lvl.currentLevelXp}/{lvl.nextLevelXp} XP
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-sky-400 transition-all"
                      style={{ width: `${lvl.progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#111622] p-3">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    <span>Win Streak</span>
                    <Flame
                      className={cn(
                        "h-3.5 w-3.5",
                        profile.winStreak >= 2 ? "text-orange-400" : "text-zinc-500",
                      )}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-mono text-2xl font-black text-white tabular-nums">
                      {profile.winStreak}W
                    </span>
                    <span className="font-mono text-xs font-bold text-orange-300 tabular-nums">
                      {mult.toFixed(1)}× Payout
                    </span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-5 gap-1">
                    {STREAK_STEPS.map((s) => {
                      const active = profile.winStreak >= s.streak;
                      return (
                        <span
                          key={s.streak}
                          className={cn(
                            "rounded py-0.5 text-center font-mono text-[9px] font-bold tabular-nums",
                            active
                              ? "bg-orange-500/25 text-orange-200"
                              : "bg-white/[0.04] text-zinc-500",
                          )}
                        >
                          {s.mult}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Daily OJT Shift Check-In Bonus */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.07] px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <ClipboardCheck className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">Daily OJT Shift Bonus</p>
                    <p className="font-mono text-[10.5px] text-zinc-300 tabular-nums">
                      +₱{SHIFT_BONUS_PESOS} · +{SHIFT_BONUS_XP} XP for logging today&apos;s shift
                    </p>
                  </div>
                </div>
                {shiftClaimed ? (
                  <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-bold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Claimed
                  </span>
                ) : hasTodayShiftLog ? (
                  <button
                    type="button"
                    disabled={busyAction === "shift-bonus"}
                    onClick={onClaimShiftBonus}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500 px-3 font-mono text-[11px] font-bold text-zinc-950 transition-colors hover:bg-emerald-400 active:scale-95 disabled:opacity-50"
                  >
                    <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                    Claim +₱{SHIFT_BONUS_PESOS}
                  </button>
                ) : (
                  <span className="font-mono text-[10.5px] text-zinc-400">
                    Log today&apos;s shift to unlock
                  </span>
                )}
              </div>

              {/* Daily Bounties */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                    Today&apos;s Contracts ({profile.dailyDate})
                  </h3>
                  <span className="font-mono text-[10.5px] text-zinc-400 tabular-nums">
                    {profile.totalWins} wins / {profile.totalGames} matches
                  </span>
                </div>

                <div className="space-y-2">
                  {profile.bounties.map((b) => {
                    const pct = Math.min(100, Math.round((b.progress / b.target) * 100));
                    const ready = !b.claimed && b.progress >= b.target;
                    return (
                      <div
                        key={b.id}
                        className={cn(
                          "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5",
                          ready
                            ? "border-amber-400/50 bg-amber-400/[0.08]"
                            : "border-white/10 bg-[#111622]",
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-semibold text-white">{b.title}</p>
                            <span className="shrink-0 font-mono text-[10.5px] text-zinc-300 tabular-nums">
                              {b.progress}/{b.target}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                b.claimed ? "bg-emerald-400" : ready ? "bg-amber-400" : "bg-sky-400",
                              )}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        {b.claimed ? (
                          <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10.5px] font-bold text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Done
                          </span>
                        ) : ready ? (
                          <button
                            type="button"
                            disabled={busyAction === b.id}
                            onClick={() => onClaimBounty(b.id)}
                            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-amber-400 px-3 font-mono text-[11px] font-bold text-zinc-950 transition-colors hover:bg-amber-300 active:scale-95 disabled:opacity-50"
                          >
                            Claim +₱{b.rewardPesos}
                          </button>
                        ) : (
                          <span className="shrink-0 font-mono text-[10.5px] font-semibold text-amber-300/90 tabular-nums">
                            +₱{b.rewardPesos} · +{b.rewardXp} XP
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {leaderboard.length === 0 ? (
                <p className="py-10 text-center font-mono text-xs text-zinc-400">
                  Play any mini-game to claim the #1 spot on the island!
                </p>
              ) : (
                leaderboard.map((entry, idx) => {
                  const isSelf = entry.userId === currentUserId;
                  return (
                    <div
                      key={entry.userId}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5",
                        isSelf
                          ? "border-amber-400/45 bg-amber-400/[0.08]"
                          : "border-white/10 bg-[#111622]",
                      )}
                    >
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
                        <SettingsAvatar
                          name={entry.name}
                          seed={entry.userId}
                          avatarUrl={entry.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-semibold text-white">
                              {entry.name}
                            </span>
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
                            Lv.{entry.level} {entry.title} · {entry.totalWins}W · Best {entry.bestStreak}W streak
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right font-mono tabular-nums">
                        <p className="text-xs font-bold text-amber-300">
                          ₱{entry.pesos.toLocaleString()}
                        </p>
                        <p className="text-[10px] text-sky-300">{entry.xp.toLocaleString()} XP</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
