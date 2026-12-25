"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useWorldDelivery } from "@/components/world/use-world-delivery";
import { setMotoExhaustUpgrade } from "@/lib/world/audio/moto-audio-engine";
import type { FpsLiveFrame } from "@/lib/world/fps/fps-types";
import {
  setDeliveryWaypointVisual,
  setEquippedMotoUnderglowVisual,
  setSpeedTrapTriggerHandler,
  syncWorldGrindBadgesAndDesks,
} from "@/lib/world/progression/world-grind-visual-bridge";
import type { PeryaColorId, PeryaColorOutcome, PeryaStake } from "@/lib/world/progression/world-perya";
import {
  applyClaimDailyShiftBonus,
  applyClaimWorldBounty,
  applyWorldGrindEvent,
  computeGrindLevelState,
  countReadyBounties,
  createInitialWorldGrindProfile,
  type WorldGrindEventInput,
  type WorldGrindLeaderboardEntry,
  type WorldGrindProfile,
  type WorldIslandRecords,
} from "@/lib/world/progression/world-progression";
import {
  applyBuyShopItem,
  applyEquipShopItem,
  extractOwnedDeskUpgrades,
} from "@/lib/world/progression/world-shop-actions";
import {
  SUPPLY_CRATE_PRICE_PESOS,
  type WorldCrateLootOutcome,
} from "@/lib/world/progression/world-shop-catalog";
import { playWorldChime } from "@/lib/world/sfx";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";

export interface WorldGrindToastState {
  readonly id: number;
  readonly headline: string;
  readonly pesos: number;
  readonly xp: number;
  readonly streakMult?: number;
  readonly streakCount?: number;
  readonly leveledUpTo?: number;
  readonly bountyReady?: string;
}

const EMPTY_RECORDS: WorldIslandRecords = {
  topSpeedKph: null,
  fastestKartLapMs: null,
  topGymScore: null,
  topDeliveryCombo: null,
};

const ACTIVITY_LABELS: Record<WorldGrindEventInput["activity"], string> = {
  kart: "Karting GP",
  badminton: "Badminton",
  pickleball: "Pickleball",
  basketball: "Basketball",
  boxing: "Boxing Ring",
  fps: "Tactical Arena",
  uno: "Playroom UNO",
  ttt: "Tic-Tac-Toe",
  gym: "Moby Gym",
  npc: "Town Bond",
  delivery: "Express Delivery",
  speed_trap: "Speed Trap",
};

interface UseWorldProgressionOptions {
  currentUserId: string;
  hasLocalShiftToday: boolean;
  initialPos: { x: number; y: number };
  activeKartFrame: KartRaceLiveFrame | null;
  activeFpsFrame: FpsLiveFrame | null;
  onAvatarSay?: (text: string) => void;
  onSpeedTrapLog?: (text: string) => void;
}

export function useWorldProgression({
  currentUserId,
  hasLocalShiftToday,
  initialPos,
  activeKartFrame,
  activeFpsFrame,
  onAvatarSay,
  onSpeedTrapLog,
}: UseWorldProgressionOptions) {
  const [profile, setProfile] = useState<WorldGrindProfile>(() => createInitialWorldGrindProfile());
  const [leaderboard, setLeaderboard] = useState<readonly WorldGrindLeaderboardEntry[]>([]);
  const [records, setRecords] = useState<WorldIslandRecords>(EMPTY_RECORDS);
  const [serverHasShiftLog, setServerHasShiftLog] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<WorldGrindToastState | null>(null);
  const [lastCrateOutcome, setLastCrateOutcome] = useState<WorldCrateLootOutcome | null>(null);
  const [shopNotice, setShopNotice] = useState<string | null>(null);
  const hasTodayShiftLog = hasLocalShiftToday || serverHasShiftLog;

  const profileRef = useRef(profile);
  const toastTimerRef = useRef<number | null>(null);
  const lastKartFinishSeqRef = useRef(false);
  const lastFpsFinishSeqRef = useRef(false);
  const lastNpcRewardMsRef = useRef(0);
  const onSayRef = useRef(onAvatarSay);
  const onSpeedTrapLogRef = useRef(onSpeedTrapLog);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    onSayRef.current = onAvatarSay;
    onSpeedTrapLogRef.current = onSpeedTrapLog;
  }, [onAvatarSay, onSpeedTrapLog]);

  // Live audio + 3D motorcycle underglow binding
  useEffect(() => {
    setMotoExhaustUpgrade(profile.equippedExhaust);
    setEquippedMotoUnderglowVisual(profile.equippedUnderglow);
  }, [profile.equippedExhaust, profile.equippedUnderglow]);

  // Sync overhead Prestige Titles / Crowns & 3D OJT Studio Desk Upgrades into the 3D scene
  useEffect(() => {
    const byId = new Map<
      string,
      {
        userId: string;
        level: number;
        title: string | null;
        winStreak: number;
        hasCrown: boolean;
        deskUpgrades: ReturnType<typeof extractOwnedDeskUpgrades>;
      }
    >();
    for (const e of leaderboard) {
      byId.set(e.userId, {
        userId: e.userId,
        level: e.level,
        title: e.title,
        winStreak: e.winStreak,
        hasCrown: e.crowns.length > 0,
        deskUpgrades: [...e.deskUpgrades],
      });
    }
    const selfLvl = computeGrindLevelState(profile.xp);
    const existingSelf = byId.get(currentUserId);
    byId.set(currentUserId, {
      userId: currentUserId,
      level: selfLvl.level,
      title: profile.equippedTitle,
      winStreak: profile.winStreak,
      hasCrown: existingSelf?.hasCrown ?? false,
      deskUpgrades: extractOwnedDeskUpgrades(profile.ownedItemIds),
    });
    syncWorldGrindBadgesAndDesks([...byId.values()]);
  }, [currentUserId, leaderboard, profile]);

  const showToast = useCallback((next: Omit<WorldGrindToastState, "id">) => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    setToast({ ...next, id: Date.now() });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  useEffect(() => () => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
  }, []);

  const syncFromPayload = useCallback(
    (data: {
      profile?: WorldGrindProfile;
      leaderboard?: WorldGrindLeaderboardEntry[];
      records?: WorldIslandRecords;
      hasTodayShiftLog?: boolean;
    }) => {
      if (data.profile) setProfile(data.profile);
      if (Array.isArray(data.leaderboard)) setLeaderboard(data.leaderboard);
      if (data.records) setRecords(data.records);
      if (typeof data.hasTodayShiftLog === "boolean") setServerHasShiftLog(data.hasTodayShiftLog);
    },
    [],
  );

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/world/progression", { cache: "no-store" });
      if (!res.ok) return;
      syncFromPayload(await res.json());
    } catch {
      // Fail soft on transient network blip
    } finally {
      setLoading(false);
    }
  }, [syncFromPayload]);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/world/progression", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled) syncFromPayload(data);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [syncFromPayload]);

  const recordActivity = useCallback(
    (input: WorldGrindEventInput) => {
      if (input.activity === "npc") {
        const now = Date.now();
        if (now - lastNpcRewardMsRef.current < 15_000) return;
        lastNpcRewardMsRef.current = now;
      }

      const { nextProfile, reward } = applyWorldGrindEvent(profileRef.current, input);
      setProfile(nextProfile);
      playWorldChime(reward.leveledUp ? 880 : reward.won ? 740 : 587);
      showToast({
        headline:
          input.activity === "delivery"
            ? `Delivery Complete${(input.deliveryCombo ?? 1) >= 2 ? ` (${input.deliveryCombo}× Combo)` : ""}`
            : input.activity === "speed_trap" && input.speedKph
              ? `Speed Trap · ${Math.round(input.speedKph)} km/h`
              : reward.won
                ? `${ACTIVITY_LABELS[input.activity]} Win`
                : `${ACTIVITY_LABELS[input.activity]} Complete`,
        pesos: reward.pesos,
        xp: reward.xp,
        streakMult: reward.streakMultiplier > 1 ? reward.streakMultiplier : undefined,
        streakCount: reward.newStreak >= 2 ? reward.newStreak : undefined,
        leveledUpTo: reward.leveledUp ? reward.newLevel : undefined,
        bountyReady: reward.newlyReadyBounties[0],
      });

      void fetch("/api/world/progression", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "event", ...input }),
      })
        .then(async (res) => {
          if (res.ok) syncFromPayload(await res.json());
        })
        .catch(() => undefined);
    },
    [showToast, syncFromPayload],
  );

  // Expressway Speed Camera handler
  useEffect(() => {
    setSpeedTrapTriggerHandler((res) => {
      recordActivity({
        activity: "speed_trap",
        won: true,
        performanceBonus: res.performanceBonus,
        speedKph: res.speedKph,
      });
      onSayRef.current?.(`Flashed ${res.speedKph} km/h on ${res.trap.roadLabel}!`);
      onSpeedTrapLogRef.current?.(`clocked ${res.speedKph} km/h on ${res.trap.roadLabel}`);
    });
    return () => setSpeedTrapTriggerHandler(null);
  }, [recordActivity]);

  const delivery = useWorldDelivery({
    initialPos,
    onRecordDelivery: recordActivity,
    onAvatarSay,
  });

  // Sync active delivery waypoint into the 3D beacon & Minimap pin
  useEffect(() => {
    if (!delivery.activeRun || !delivery.navMetrics) {
      setDeliveryWaypointVisual(null);
      return;
    }
    setDeliveryWaypointVisual({
      wx: delivery.navMetrics.target.wx,
      wy: delivery.navMetrics.target.wy,
      phase: delivery.activeRun.phase,
      label: delivery.navMetrics.target.label,
    });
  }, [delivery.activeRun, delivery.navMetrics]);

  useEffect(() => () => setDeliveryWaypointVisual(null), []);

  // Auto-payout + Fastest Lap record when Karting GP race finishes
  const kartStatus = activeKartFrame?.status ?? null;
  useEffect(() => {
    if (kartStatus !== "finished" || !activeKartFrame) {
      lastKartFinishSeqRef.current = false;
      return;
    }
    if (lastKartFinishSeqRef.current) return;
    lastKartFinishSeqRef.current = true;
    const isTimeTrial = activeKartFrame.mode === "time-trial";
    const pos = activeKartFrame.position;
    const coins = activeKartFrame.items.coins;
    const bestLapMs =
      typeof activeKartFrame.bestLapSec === "number" && activeKartFrame.bestLapSec >= 5
        ? Math.round(activeKartFrame.bestLapSec * 1000)
        : undefined;
    const timer = window.setTimeout(() => {
      recordActivity({
        activity: "kart",
        won: isTimeTrial ? true : pos === 1,
        placement: isTimeTrial ? 2 : pos,
        performanceBonus: Math.min(40, coins * 3),
        kartLapMs: bestLapMs,
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [kartStatus, activeKartFrame, recordActivity]);

  // Auto-payout when Tactical FPS match finishes
  const fpsPhase = activeFpsFrame?.phase ?? null;
  useEffect(() => {
    if (fpsPhase !== "finished" || !activeFpsFrame) {
      lastFpsFinishSeqRef.current = false;
      return;
    }
    if (lastFpsFinishSeqRef.current) return;
    lastFpsFinishSeqRef.current = true;
    const { self, config, combatants, alphaScore, bravoScore } = activeFpsFrame;
    const sorted = [...combatants].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
    const won =
      config.mode === "tdm" || config.ruleset === "elimination"
        ? self.team === "alpha"
          ? alphaScore >= bravoScore
          : bravoScore > alphaScore
        : sorted[0]?.id === self.id;
    const bonus = Math.min(60, self.kills * 2 + self.headshots * 3);
    const timer = window.setTimeout(() => {
      recordActivity({ activity: "fps", won, performanceBonus: bonus });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fpsPhase, activeFpsFrame, recordActivity]);

  const postMutation = useCallback(
    async (actionKey: string, body: Record<string, unknown>) => {
      setBusyAction(actionKey);
      setShopNotice(null);
      try {
        const res = await fetch("/api/world/progression", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          profile?: WorldGrindProfile;
          leaderboard?: WorldGrindLeaderboardEntry[];
          records?: WorldIslandRecords;
          hasTodayShiftLog?: boolean;
          reward?: unknown;
        };
        if (!res.ok) {
          setShopNotice(data.error ?? "Action failed. Try again.");
          return null;
        }
        syncFromPayload(data);
        return data;
      } catch {
        setShopNotice("Connection error. Try again.");
        return null;
      } finally {
        setBusyAction(null);
      }
    },
    [syncFromPayload],
  );

  const claimBounty = useCallback(
    async (bountyId: string) => {
      const { nextProfile, claimed } = applyClaimWorldBounty(profileRef.current, bountyId);
      if (!claimed) return;
      setProfile(nextProfile);
      playWorldChime(claimed.leveledUp ? 920 : 810);
      showToast({
        headline: "Bounty Claimed",
        pesos: claimed.pesos,
        xp: claimed.xp,
        leveledUpTo: claimed.leveledUp ? claimed.newLevel : undefined,
      });
      await postMutation(bountyId, { kind: "claim_bounty", bountyId });
    },
    [postMutation, showToast],
  );

  const claimShiftBonus = useCallback(async () => {
    const { nextProfile, claimed } = applyClaimDailyShiftBonus(profileRef.current, hasTodayShiftLog);
    if (!claimed) return;
    setProfile(nextProfile);
    playWorldChime(claimed.leveledUp ? 920 : 810);
    showToast({
      headline: "Daily OJT Shift Bonus",
      pesos: claimed.pesos,
      xp: claimed.xp,
      leveledUpTo: claimed.leveledUp ? claimed.newLevel : undefined,
    });
    await postMutation("shift-bonus", { kind: "claim_shift_bonus" });
  }, [hasTodayShiftLog, postMutation, showToast]);

  const buyItem = useCallback(
    async (itemId: string) => {
      const res = applyBuyShopItem(profileRef.current, itemId);
      if (!res.ok) {
        setShopNotice(res.error);
        return;
      }
      setProfile(res.nextProfile);
      playWorldChime(820);
      await postMutation(itemId, { kind: "buy_item", itemId });
    },
    [postMutation],
  );

  const equipItem = useCallback(
    async (slot: "exhaust" | "underglow" | "title", itemId: string | null) => {
      const res = applyEquipShopItem(profileRef.current, slot, itemId);
      if (!res.ok) {
        setShopNotice(res.error);
        return;
      }
      setProfile(res.nextProfile);
      playWorldChime(680);
      await postMutation(`${slot}:${itemId ?? "none"}`, { kind: "equip_item", slot, itemId });
    },
    [postMutation],
  );

  const openCrate = useCallback(async (): Promise<WorldCrateLootOutcome | null> => {
    if (profileRef.current.pesos < SUPPLY_CRATE_PRICE_PESOS) {
      setShopNotice(`Need ₱${SUPPLY_CRATE_PRICE_PESOS} to open a Barangay Supply Crate.`);
      return null;
    }
    const data = await postMutation("open-crate", { kind: "open_crate" });
    if (!data?.reward || typeof data.reward !== "object") return null;
    const outcome = data.reward as WorldCrateLootOutcome;
    setLastCrateOutcome(outcome);
    return outcome;
  }, [postMutation]);

  const playPeryaBet = useCallback(
    async (betColor: PeryaColorId, betPesos: PeryaStake): Promise<PeryaColorOutcome | null> => {
      const data = await postMutation("perya-bet", { kind: "perya_bet", betColor, betPesos });
      if (!data?.reward || typeof data.reward !== "object") return null;
      return data.reward as PeryaColorOutcome;
    },
    [postMutation],
  );

  const levelState = useMemo(() => computeGrindLevelState(profile.xp), [profile.xp]);
  const readyBountiesCount = useMemo(
    () => countReadyBounties(profile, hasTodayShiftLog),
    [profile, hasTodayShiftLog],
  );

  return {
    currentUserId,
    profile,
    levelState,
    leaderboard,
    records,
    hasTodayShiftLog,
    readyBountiesCount,
    loading,
    busyAction,
    modalOpen,
    setModalOpen,
    toast,
    dismissToast: () => setToast(null),
    lastCrateOutcome,
    clearCrateOutcome: () => setLastCrateOutcome(null),
    shopNotice,
    delivery,
    recordActivity,
    claimBounty,
    claimShiftBonus,
    buyItem,
    equipItem,
    openCrate,
    playPeryaBet,
    refresh,
  };
}
