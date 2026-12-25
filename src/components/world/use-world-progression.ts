"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FpsLiveFrame } from "@/lib/world/fps/fps-types";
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
} from "@/lib/world/progression/world-progression";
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
};

interface UseWorldProgressionOptions {
  currentUserId: string;
  hasLocalShiftToday: boolean;
  activeKartFrame: KartRaceLiveFrame | null;
  activeFpsFrame: FpsLiveFrame | null;
}

export function useWorldProgression({
  currentUserId,
  hasLocalShiftToday,
  activeKartFrame,
  activeFpsFrame,
}: UseWorldProgressionOptions) {
  const [profile, setProfile] = useState<WorldGrindProfile>(() => createInitialWorldGrindProfile());
  const [leaderboard, setLeaderboard] = useState<readonly WorldGrindLeaderboardEntry[]>([]);
  const [serverHasShiftLog, setServerHasShiftLog] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<WorldGrindToastState | null>(null);
  const hasTodayShiftLog = hasLocalShiftToday || serverHasShiftLog;

  const profileRef = useRef(profile);
  const toastTimerRef = useRef<number | null>(null);
  const lastKartFinishSeqRef = useRef(false);
  const lastFpsFinishSeqRef = useRef(false);
  const lastNpcRewardMsRef = useRef(0);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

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

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/world/progression", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        profile?: WorldGrindProfile;
        leaderboard?: WorldGrindLeaderboardEntry[];
        hasTodayShiftLog?: boolean;
      };
      if (data.profile) setProfile(data.profile);
      if (Array.isArray(data.leaderboard)) setLeaderboard(data.leaderboard);
      if (typeof data.hasTodayShiftLog === "boolean") setServerHasShiftLog(data.hasTodayShiftLog);
    } catch {
      // Fail soft on transient offline/network blip
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/world/progression", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          profile?: WorldGrindProfile;
          leaderboard?: WorldGrindLeaderboardEntry[];
          hasTodayShiftLog?: boolean;
        };
        if (cancelled) return;
        if (data.profile) setProfile(data.profile);
        if (Array.isArray(data.leaderboard)) setLeaderboard(data.leaderboard);
        if (typeof data.hasTodayShiftLog === "boolean") setServerHasShiftLog(data.hasTodayShiftLog);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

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
        headline: reward.won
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
          if (!res.ok) return;
          const data = (await res.json()) as {
            profile?: WorldGrindProfile;
            leaderboard?: WorldGrindLeaderboardEntry[];
            hasTodayShiftLog?: boolean;
          };
          if (data.profile) setProfile(data.profile);
          if (Array.isArray(data.leaderboard)) setLeaderboard(data.leaderboard);
          if (typeof data.hasTodayShiftLog === "boolean") setServerHasShiftLog(data.hasTodayShiftLog);
        })
        .catch(() => undefined);
    },
    [showToast],
  );

  // Auto-payout when Karting GP race finishes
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
    const timer = window.setTimeout(() => {
      recordActivity({
        activity: "kart",
        won: isTimeTrial ? true : pos === 1,
        placement: isTimeTrial ? 2 : pos,
        performanceBonus: Math.min(40, coins * 3),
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

  const claimBounty = useCallback(
    async (bountyId: string) => {
      const { nextProfile, claimed } = applyClaimWorldBounty(profileRef.current, bountyId);
      if (!claimed) return;
      setBusyAction(bountyId);
      setProfile(nextProfile);
      playWorldChime(claimed.leveledUp ? 920 : 810);
      showToast({
        headline: "Bounty Claimed",
        pesos: claimed.pesos,
        xp: claimed.xp,
        leveledUpTo: claimed.leveledUp ? claimed.newLevel : undefined,
      });
      try {
        const res = await fetch("/api/world/progression", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "claim_bounty", bountyId }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            profile?: WorldGrindProfile;
            leaderboard?: WorldGrindLeaderboardEntry[];
          };
          if (data.profile) setProfile(data.profile);
          if (Array.isArray(data.leaderboard)) setLeaderboard(data.leaderboard);
        }
      } catch {
        // Keep optimistic state; server will reconcile on next refresh
      } finally {
        setBusyAction(null);
      }
    },
    [showToast],
  );

  const claimShiftBonus = useCallback(async () => {
    const { nextProfile, claimed } = applyClaimDailyShiftBonus(profileRef.current, hasTodayShiftLog);
    if (!claimed) return;
    setBusyAction("shift-bonus");
    setProfile(nextProfile);
    playWorldChime(claimed.leveledUp ? 920 : 810);
    showToast({
      headline: "Daily OJT Shift Bonus",
      pesos: claimed.pesos,
      xp: claimed.xp,
      leveledUpTo: claimed.leveledUp ? claimed.newLevel : undefined,
    });
    try {
      const res = await fetch("/api/world/progression", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "claim_shift_bonus" }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          profile?: WorldGrindProfile;
          leaderboard?: WorldGrindLeaderboardEntry[];
        };
        if (data.profile) setProfile(data.profile);
        if (Array.isArray(data.leaderboard)) setLeaderboard(data.leaderboard);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setBusyAction(null);
    }
  }, [hasTodayShiftLog, showToast]);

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
    hasTodayShiftLog,
    readyBountiesCount,
    loading,
    busyAction,
    modalOpen,
    setModalOpen,
    toast,
    dismissToast: () => setToast(null),
    recordActivity,
    claimBounty,
    claimShiftBonus,
    refresh,
  };
}
