"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { WORLD_EMOTES } from "@/components/world/world-hud";
import { computeDeskTier, getMemberAccentColor } from "@/lib/world/layout";
import {
  playShopDoorChime,
  playWorldChime,
  releaseWorldAudio,
  setWorldSoundscape,
} from "@/lib/world/sfx";
import { getManilaClockParts } from "@/lib/world/sky";
import type {
  WorldActivePanel,
  WorldAvatarStyle,
  WorldEmoteId,
  WorldMemberSnapshot,
  WorldRenderSettings,
  WorldShiftStatus,
  WorldShopInteriorInfo,
  WorldShopZoneId,
  WorldSoundscape,
  WorldWorkspaceStats,
} from "@/lib/world/types";

const SHOP_ENTER_LABELS: Record<WorldShopZoneId, string> = {
  jabili: "Entering Jabili...",
  starsbak: "Entering Starsbak...",
  "seven-evelyn": "Entering Seven Evelyn...",
  gym: "Entering Moby Gym...",
};

export function createFallbackWorldMember(userId: string): WorldMemberSnapshot {
  return {
    id: userId,
    fullName: "Intern",
    firstName: "Intern",
    avatarUrl: null,
    headline: "",
    role: "member",
    totalRenderedHours: 0,
    requiredHours: 486,
    percentComplete: 0,
    deskTier: 0,
    shiftStatus: "offline",
    todayTimeIn: null,
    todayTimeOut: null,
    todayBreakMinutes: 60,
    todayDayStatus: "regular",
    todayRenderedHours: 0,
    todaySummary: "",
    loggedDaysCount: 0,
  };
}

export function applyShiftUpdateToMembers(
  members: readonly WorldMemberSnapshot[],
  userId: string,
  update: {
    timeIn: string | null;
    timeOut: string | null;
    breakMinutes: number;
    renderedHours: number;
    summary: string;
  },
): WorldMemberSnapshot[] {
  return members.map((member) => {
    if (member.id !== userId) return member;
    const deltaHours = update.renderedHours - member.todayRenderedHours;
    const totalRenderedHours = Math.max(
      0,
      Number((member.totalRenderedHours + deltaHours).toFixed(2)),
    );
    const percentComplete =
      member.requiredHours > 0
        ? Math.min(100, (totalRenderedHours / member.requiredHours) * 100)
        : 0;
    const shiftStatus: WorldShiftStatus = update.timeIn
      ? update.timeOut
        ? "completed"
        : "clocked_in"
      : "offline";
    const hadLogToday =
      member.todayTimeIn !== null ||
      member.todayTimeOut !== null ||
      member.todayRenderedHours > 0 ||
      member.todaySummary.length > 0;
    const hasLogToday =
      update.timeIn !== null ||
      update.timeOut !== null ||
      update.renderedHours > 0 ||
      update.summary.length > 0;
    const loggedDaysCount = Math.max(
      0,
      member.loggedDaysCount + (hasLogToday ? 1 : 0) - (hadLogToday ? 1 : 0),
    );
    return {
      ...member,
      totalRenderedHours,
      percentComplete,
      deskTier: computeDeskTier(totalRenderedHours, member.requiredHours),
      shiftStatus,
      todayTimeIn: update.timeIn,
      todayTimeOut: update.timeOut,
      todayBreakMinutes: update.breakMinutes,
      todayRenderedHours: update.renderedHours,
      todaySummary: update.summary,
      loggedDaysCount,
    };
  });
}

export function deriveWorldStats(
  baseStats: WorldWorkspaceStats,
  members: readonly WorldMemberSnapshot[],
): WorldWorkspaceStats {
  let totalTeamHours = 0;
  let clockedInTodayCount = 0;
  let completedTodayCount = 0;
  let graduatedCount = 0;
  for (const m of members) {
    totalTeamHours += m.totalRenderedHours;
    if (m.shiftStatus === "clocked_in") clockedInTodayCount += 1;
    else if (m.shiftStatus === "completed") completedTodayCount += 1;
    if (m.percentComplete >= 100) graduatedCount += 1;
  }
  return {
    ...baseStats,
    totalTeamHours: Number(totalTeamHours.toFixed(1)),
    clockedInTodayCount,
    completedTodayCount,
    graduatedCount,
  };
}

const STYLE_STORAGE_KEY = "it-ojt:world-style-v2";
const RENDER_STORAGE_KEY = "it-ojt:world-render-v1";
const DEFAULT_RENDER_SETTINGS: WorldRenderSettings = {
  fpsCap: 60,
  quality: "balanced",
  showFps: false,
};

export function useWorldSessionEffects(options: {
  userId: string;
  graduated: boolean;
  initialWorldStyle: WorldAvatarStyle | null;
  soundscape: WorldSoundscape;
  activePanel: WorldActivePanel;
  activeShop: WorldShopInteriorInfo | null;
  activeMinigame: boolean;
  drawerOpenRef: React.RefObject<boolean>;
  storeOverlayRef: React.RefObject<boolean>;
  chatInputRef: React.RefObject<HTMLInputElement | null>;
  onClosePanel: () => void;
  onCloseDrawer: () => void;
  onToggleDrawer: () => void;
  onRequestExitShop: () => void;
  onEmote: (emote: WorldEmoteId) => void;
  onToggleFirstPerson: () => void;
  onToggleFullView?: () => void;
  onFocusComplete: () => void;
}) {
  const {
    userId,
    graduated,
    initialWorldStyle,
    soundscape,
    activePanel,
    activeShop,
    activeMinigame,
    drawerOpenRef,
    storeOverlayRef,
    chatInputRef,
    onClosePanel,
    onCloseDrawer,
    onToggleDrawer,
    onRequestExitShop,
    onEmote,
    onToggleFirstPerson,
    onToggleFullView,
    onFocusComplete,
  } = options;

  const [shopTransition, setShopTransition] = useState<{
    phase: "idle" | "closing" | "opening";
    targetId: WorldShopZoneId | "island";
    label: string;
  }>({ phase: "idle", targetId: "island", label: "" });
  const transitionBusyRef = useRef(false);
  const transitionTimersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = transitionTimersRef.current;
    return () => {
      for (const id of timers) window.clearTimeout(id);
      timers.length = 0;
      releaseWorldAudio();
    };
  }, []);

  const runShopDoorTransition = useCallback(
    (
      targetId: WorldShopZoneId | "island",
      label: string,
      entering: boolean,
      swapScene: () => Promise<void> | void,
      preload?: () => void,
    ) => {
      if (transitionBusyRef.current) return;
      transitionBusyRef.current = true;
      playShopDoorChime(entering, targetId === "island" ? undefined : targetId);
      preload?.();
      setShopTransition({ phase: "closing", targetId, label });
      const t1 = window.setTimeout(() => {
        const minBeat = new Promise<void>((resolve) => {
          const beatId = window.setTimeout(resolve, 260);
          transitionTimersRef.current.push(beatId);
        });
        void Promise.all([Promise.resolve(swapScene()), minBeat]).finally(() => {
          setShopTransition({ phase: "opening", targetId, label });
          const t2 = window.setTimeout(() => {
            setShopTransition({ phase: "idle", targetId: "island", label: "" });
            transitionBusyRef.current = false;
          }, 340);
          transitionTimersRef.current.push(t2);
        });
      }, 300);
      transitionTimersRef.current.push(t1);
    },
    [],
  );

  const [focusSecondsLeft, setFocusSecondsLeft] = useState<number | null>(null);
  const [clockText, setClockText] = useState(
    () => getManilaClockParts().formatted,
  );
  const [selfStyle, setSelfStyle] = useState<WorldAvatarStyle>(
    () =>
      initialWorldStyle ?? {
        shirtColor: getMemberAccentColor(userId),
        skinColor: "#F5D0B5",
        accessory: graduated ? "crown" : "sprout",
      },
  );
  const [renderSettings, setRenderSettings] = useState<WorldRenderSettings>(
    DEFAULT_RENDER_SETTINGS,
  );

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      try {
        if (!initialWorldStyle) {
          const raw = window.localStorage.getItem(STYLE_STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as Partial<WorldAvatarStyle>;
            if (parsed.shirtColor && parsed.accessory) {
              setSelfStyle({
                ...parsed,
                shirtColor: parsed.shirtColor,
                skinColor: parsed.skinColor ?? "#F5D0B5",
                accessory: parsed.accessory,
              });
            }
          }
        }
        const rawRender = window.localStorage.getItem(RENDER_STORAGE_KEY);
        if (rawRender) {
          const r = JSON.parse(rawRender) as Partial<WorldRenderSettings>;
          setRenderSettings({
            fpsCap:
              r.fpsCap === 30 || r.fpsCap === 120 ? r.fpsCap : 60,
            quality:
              r.quality === "eco" || r.quality === "high"
                ? r.quality
                : "balanced",
            showFps: Boolean(r.showFps),
          });
        }
      } catch {
        // Ignore storage errors.
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [initialWorldStyle]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(getManilaClockParts().formatted);
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setWorldSoundscape(soundscape);
    return () => setWorldSoundscape("off");
  }, [soundscape]);

  const isFocusing = focusSecondsLeft !== null;
  useEffect(() => {
    if (!isFocusing) return;
    const id = window.setInterval(() => {
      setFocusSecondsLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          playWorldChime(880);
          onFocusComplete();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isFocusing, onFocusComplete]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (activeMinigame || storeOverlayRef.current) return;
      if (event.key === "Escape") {
        if (activePanel) {
          event.preventDefault();
          onClosePanel();
          return;
        }
        if (drawerOpenRef.current) {
          event.preventDefault();
          onCloseDrawer();
          return;
        }
        if (activeShop) {
          event.preventDefault();
          onRequestExitShop();
          return;
        }
      }
      const target = event.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (inInput || activePanel || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (event.key === "/") {
        event.preventDefault();
        chatInputRef.current?.focus();
        return;
      }
      if (event.key.toLowerCase() === "v") {
        event.preventDefault();
        onToggleFirstPerson();
        return;
      }
      if (event.key.toLowerCase() === "m") {
        event.preventDefault();
        onToggleDrawer();
        return;
      }
      if (event.key.toLowerCase() === "f" && onToggleFullView) {
        event.preventDefault();
        onToggleFullView();
        return;
      }
      const emote = WORLD_EMOTES.find((e) => e.keyNum === event.key);
      if (emote) {
        event.preventDefault();
        onEmote(emote.id);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    activeMinigame,
    activePanel,
    activeShop,
    chatInputRef,
    drawerOpenRef,
    storeOverlayRef,
    onCloseDrawer,
    onClosePanel,
    onEmote,
    onRequestExitShop,
    onToggleDrawer,
    onToggleFirstPerson,
    onToggleFullView,
  ]);

  const saveStyle = useCallback((next: WorldAvatarStyle) => {
    setSelfStyle(next);
    try {
      window.localStorage.setItem(STYLE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
    void fetch("/api/profile/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ worldStyle: next }),
    }).catch(() => {});
  }, []);

  const saveRenderSettings = useCallback((next: WorldRenderSettings) => {
    setRenderSettings(next);
    try {
      window.localStorage.setItem(RENDER_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const enterShopWithTransition = useCallback(
    (
      shopId: WorldShopZoneId,
      swapScene: () => Promise<void> | void,
      preload?: () => void,
    ) => {
      runShopDoorTransition(shopId, SHOP_ENTER_LABELS[shopId], true, swapScene, preload);
    },
    [runShopDoorTransition],
  );

  const exitShopWithTransition = useCallback(
    (swapScene: () => void) => {
      runShopDoorTransition("island", "Back to OJT Island...", false, swapScene);
    },
    [runShopDoorTransition],
  );

  return {
    clockText,
    focusSecondsLeft,
    setFocusSecondsLeft,
    selfStyle,
    saveStyle,
    renderSettings,
    saveRenderSettings,
    shopTransition,
    enterShopWithTransition,
    exitShopWithTransition,
  };
}
