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
import type { useWorldProgression, WorldGrindToastState } from "@/components/world/use-world-progression";
import { WorldDeliveryHud } from "@/components/world/world-delivery-hud";
import { WorldGrindDeliveryTab } from "@/components/world/world-grind-delivery-tab";
import { WorldGrindShopTab } from "@/components/world/world-grind-shop-tab";
import { PesoAmount } from "@/components/world/world-peso-mark";
import type { DeliveryContract } from "@/lib/world/progression/world-delivery";
import {
  computeGrindLevelState,
  getWinStreakMultiplier,
  SHIFT_BONUS_PESOS,
  SHIFT_BONUS_XP,
  WORLD_CROWN_LABELS,
} from "@/lib/world/progression/world-progression";
import { cn } from "@/lib/utils";

const STREAK_STEPS = [
  { streak: 1, mult: "1.0×" },
  { streak: 2, mult: "1.2×" },
  { streak: 3, mult: "1.4×" },
  { streak: 4, mult: "1.7×" },
  { streak: 5, mult: "2.0×" },
] as const;

type GrindTabId = "bounties" | "delivery" | "shop" | "ranks";

const TABS: ReadonlyArray<{ readonly id: GrindTabId; readonly label: string }> = [
  { id: "bounties", label: "Bounties" },
  { id: "delivery", label: "Delivery" },
  { id: "shop", label: "Shop & Crates" },
  { id: "ranks", label: "Ranks" },
];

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
      aria-label={`Island Grind — Level ${level}, ${pesos.toLocaleString()} Pesos`}
      title={`Island Grind · Lv.${level} · PHP ${pesos.toLocaleString()}`}
      className="relative inline-flex h-8 items-center gap-1.5 rounded-lg border border-border/80 bg-surface/94 px-2.5 font-mono text-[11.5px] font-semibold text-foreground shadow-[var(--shadow-popover)] transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="hidden rounded bg-subtle px-1.5 py-0.5 text-[9.5px] font-bold tracking-wider text-muted-foreground tabular-nums sm:inline">
        LV {level}
      </span>
      <PesoAmount value={pesos} markClassName="text-amber-500" />
      {winStreak >= 2 ? (
        <span className="inline-flex items-center gap-0.5 rounded bg-orange-500/12 px-1 py-0.5 text-[10px] font-bold text-orange-500 tabular-nums">
          <Flame className="h-2.5 w-2.5" aria-hidden="true" />
          {winStreak}
        </span>
      ) : null}
      {readyCount > 0 ? (
        <span
          aria-label={`${readyCount} bounty ready`}
          className="h-1.5 w-1.5 rounded-full bg-amber-400"
        />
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
            <PesoAmount value={toast.pesos} prefix="+" className="text-amber-300" />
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

type ProgressionState = ReturnType<typeof useWorldProgression>;

export function WorldGrindModal({
  progression,
  onClose,
}: {
  progression: ProgressionState;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<GrindTabId>("bounties");
  const { profile, leaderboard, hasTodayShiftLog, busyAction, currentUserId, delivery, refresh } = progression;
  const lvl = computeGrindLevelState(profile.xp);
  const mult = getWinStreakMultiplier(profile.winStreak);
  const shiftClaimed = profile.shiftBonusClaimedDate === profile.dailyDate;

  useEffect(() => {
    refresh();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, refresh]);

  const handleStartDeliveryAndClose = (vendorId?: DeliveryContract["vendorId"]) => {
    delivery.startDelivery(vendorId);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Island Grind, Delivery & Shop"
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#070B14]/72 p-2.5 pt-[max(0.6rem,env(safe-area-inset-top))] pb-[max(0.6rem,env(safe-area-inset-bottom))] pl-[max(0.6rem,env(safe-area-inset-left))] pr-[max(0.6rem,env(safe-area-inset-right))] sm:p-5 [@media(max-height:520px)]:p-1.5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#0B0F18]/96 text-zinc-100 shadow-2xl [@media(max-height:520px)]:max-h-[96dvh]"
      >
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0B0F18] px-4 py-2.5 sm:px-5 [@media(max-height:520px)]:py-1.5">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <span className="truncate font-mono text-xs font-extrabold uppercase tracking-[0.14em] text-white">
                Island Grind
              </span>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] p-0.5 font-mono text-[10px]">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "rounded-md px-2 py-1 font-bold uppercase transition-colors",
                    tab === t.id ? "bg-amber-400 text-zinc-950" : "text-zinc-400 hover:text-white",
                  )}
                >
                  {t.label}
                </button>
              ))}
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

        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 [@media(max-height:520px)]:p-3">
          {tab === "bounties" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-[#111622] p-3">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    <span>Wallet</span>
                    <Coins className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  </div>
                  <p className="mt-1 font-mono text-2xl font-black text-amber-300 tabular-nums">
                    <PesoAmount value={profile.pesos} />
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-zinc-400 tabular-nums">
                    Lifetime <PesoAmount value={profile.lifetimePesos} />
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#111622] p-3">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    <span className="truncate">{profile.equippedTitle ?? lvl.title}</span>
                    <Zap className="h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-mono text-2xl font-black text-white tabular-nums">Lv.{lvl.level}</span>
                    <span className="font-mono text-[10px] text-sky-300 tabular-nums">
                      {lvl.currentLevelXp}/{lvl.nextLevelXp} XP
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-sky-400 transition-all" style={{ width: `${lvl.progressPct}%` }} />
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#111622] p-3">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    <span>Win Streak</span>
                    <Flame className={cn("h-3.5 w-3.5", profile.winStreak >= 2 ? "text-orange-400" : "text-zinc-500")} aria-hidden="true" />
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-mono text-2xl font-black text-white tabular-nums">{profile.winStreak}W</span>
                    <span className="font-mono text-xs font-bold text-orange-300 tabular-nums">{mult.toFixed(1)}× Payout</span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-5 gap-1">
                    {STREAK_STEPS.map((s) => (
                      <span
                        key={s.streak}
                        className={cn(
                          "rounded py-0.5 text-center font-mono text-[9px] font-bold tabular-nums",
                          profile.winStreak >= s.streak ? "bg-orange-500/25 text-orange-200" : "bg-white/[0.04] text-zinc-500",
                        )}
                      >
                        {s.mult}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {profile.activeBuff ? (
                <div className="flex items-center justify-between rounded-xl border border-sky-400/35 bg-sky-500/[0.08] px-3.5 py-2 font-mono text-[11px]">
                  <span className="font-bold text-sky-200">Active Buff: {profile.activeBuff.label}</span>
                  <span className="text-sky-300 tabular-nums">{profile.activeBuff.remainingUses} uses left</span>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.07] px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <ClipboardCheck className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">Daily OJT Shift Bonus</p>
                    <p className="font-mono text-[10.5px] text-zinc-300 tabular-nums">
                      <PesoAmount value={SHIFT_BONUS_PESOS} prefix="+" /> · +{SHIFT_BONUS_XP} XP for logging today&apos;s shift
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
                    onClick={progression.claimShiftBonus}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500 px-3 font-mono text-[11px] font-bold text-zinc-950 transition-colors hover:bg-emerald-400 active:scale-95 disabled:opacity-50"
                  >
                    <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Claim <PesoAmount value={SHIFT_BONUS_PESOS} prefix="+" /></span>
                  </button>
                ) : (
                  <span className="font-mono text-[10.5px] text-zinc-400">Log today&apos;s shift to unlock</span>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                    Today&apos;s Contracts ({profile.dailyDate})
                  </h3>
                  <span className="font-mono text-[10.5px] text-zinc-400 tabular-nums">
                    {profile.totalWins} wins · {profile.deliveriesCompleted} deliveries
                  </span>
                </div>

                {profile.bounties.map((b) => {
                  const pct = Math.min(100, Math.round((b.progress / b.target) * 100));
                  const ready = !b.claimed && b.progress >= b.target;
                  return (
                    <div
                      key={b.id}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5",
                        ready ? "border-amber-400/50 bg-amber-400/[0.08]" : "border-white/10 bg-[#111622]",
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
                            className={cn("h-full rounded-full transition-all", b.claimed ? "bg-emerald-400" : ready ? "bg-amber-400" : "bg-sky-400")}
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
                          onClick={() => progression.claimBounty(b.id)}
                          className="inline-flex h-8 shrink-0 items-center rounded-lg bg-amber-400 px-3 font-mono text-[11px] font-bold text-zinc-950 transition-colors hover:bg-amber-300 active:scale-95 disabled:opacity-50"
                        >
                          <span>Claim <PesoAmount value={b.rewardPesos} prefix="+" /></span>
                        </button>
                      ) : (
                        <span className="shrink-0 font-mono text-[10.5px] font-semibold text-amber-300/90 tabular-nums">
                          <PesoAmount value={b.rewardPesos} prefix="+" /> · +{b.rewardXp} XP
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : tab === "delivery" ? (
            <WorldGrindDeliveryTab
              profile={profile}
              activeRun={delivery.activeRun}
              onStartDelivery={handleStartDeliveryAndClose}
              onCancelDelivery={delivery.cancelDelivery}
            />
          ) : tab === "shop" ? (
            <WorldGrindShopTab
              profile={profile}
              busyAction={busyAction}
              lastCrateOutcome={progression.lastCrateOutcome}
              shopNotice={progression.shopNotice}
              onBuyItem={progression.buyItem}
              onEquipItem={progression.equipItem}
              onOpenCrate={progression.openCrate}
              onClearCrateOutcome={progression.clearCrateOutcome}
            />
          ) : (
            <div className="space-y-2.5">
              {leaderboard.length === 0 ? (
                <p className="py-10 text-center font-mono text-xs text-zinc-400">
                  Play any mini-game or finish a delivery to claim #1 on the island!
                </p>
              ) : (
                leaderboard.map((entry, idx) => {
                  const isSelf = entry.userId === currentUserId;
                  return (
                    <div
                      key={entry.userId}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5",
                        isSelf ? "border-amber-400/45 bg-amber-400/[0.08]" : "border-white/10 bg-[#111622]",
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-black tabular-nums",
                            idx === 0 ? "bg-amber-400 text-zinc-950" : idx === 1 ? "bg-zinc-300 text-zinc-950" : idx === 2 ? "bg-amber-700 text-white" : "bg-white/[0.06] text-zinc-400",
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
                            Lv.{entry.level} {entry.title} · {entry.totalWins}W · Best {entry.bestStreak}W streak
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right font-mono tabular-nums">
                        <p className="text-xs font-bold text-amber-300"><PesoAmount value={entry.pesos} /></p>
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

export function WorldGrindLayer({
  progression,
  hideDeliveryHud,
}: {
  progression: ProgressionState;
  hideDeliveryHud: boolean;
}) {
  return (
    <>
      {progression.toast ? (
        <WorldGrindToast
          toast={progression.toast}
          onOpenGrind={() => progression.setModalOpen(true)}
          onDismiss={progression.dismissToast}
        />
      ) : null}
      {!hideDeliveryHud ? (
        <WorldDeliveryHud
          activeRun={progression.delivery.activeRun}
          navMetrics={progression.delivery.navMetrics}
          chainOffer={progression.delivery.chainOffer}
          expiredMessage={progression.delivery.expiredMessage}
          hasToastAbove={progression.toast !== null}
          onCancel={progression.delivery.cancelDelivery}
          onChainNext={progression.delivery.chainNextDelivery}
          onDismissChain={progression.delivery.dismissChainOffer}
        />
      ) : null}
      {progression.modalOpen ? (
        <WorldGrindModal
          progression={progression}
          onClose={() => progression.setModalOpen(false)}
        />
      ) : null}
    </>
  );
}
