"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { WORLD_EMOTES } from "@/components/world/world-hud";
import { getMemberAccentColor } from "@/lib/world/layout";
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
  WorldShopInteriorInfo,
  WorldShopZoneId,
  WorldSoundscape,
} from "@/lib/world/types";

const SHOP_ENTER_LABELS: Record<WorldShopZoneId, string> = {
  jabili: "Entering Jabili...",
  starsbak: "Entering Starsbak...",
  "seven-evelyn": "Entering Seven Evelyn...",
  gym: "Entering OJT Gym...",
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
    todayRenderedHours: 0,
    todaySummary: "",
    loggedDaysCount: 0,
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
  soundscape: WorldSoundscape;
  activePanel: WorldActivePanel;
  activeShop: WorldShopInteriorInfo | null;
  drawerOpenRef: React.RefObject<boolean>;
  chatInputRef: React.RefObject<HTMLInputElement | null>;
  onClosePanel: () => void;
  onCloseDrawer: () => void;
  onRequestExitShop: () => void;
  onEmote: (emote: WorldEmoteId) => void;
  onToggleFirstPerson: () => void;
  onFocusComplete: () => void;
}) {
  const {
    userId,
    graduated,
    soundscape,
    activePanel,
    activeShop,
    drawerOpenRef,
    chatInputRef,
    onClosePanel,
    onCloseDrawer,
    onRequestExitShop,
    onEmote,
    onToggleFirstPerson,
    onFocusComplete,
  } = options;

  const [shopTransition, setShopTransition] = useState<{
    phase: "idle" | "closing" | "opening";
    label: string;
  }>({ phase: "idle", label: "" });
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
    (label: string, entering: boolean, swapScene: () => void) => {
      if (transitionBusyRef.current) return;
      transitionBusyRef.current = true;
      playShopDoorChime(entering);
      setShopTransition({ phase: "closing", label });
      const t1 = window.setTimeout(() => {
        swapScene();
        setShopTransition({ phase: "opening", label });
        const t2 = window.setTimeout(() => {
          setShopTransition({ phase: "idle", label: "" });
          transitionBusyRef.current = false;
        }, 280);
        transitionTimersRef.current.push(t2);
      }, 260);
      transitionTimersRef.current.push(t1);
    },
    [],
  );

  const [focusSecondsLeft, setFocusSecondsLeft] = useState<number | null>(null);
  const [clockText, setClockText] = useState(
    () => getManilaClockParts().formatted,
  );
  const [selfStyle, setSelfStyle] = useState<WorldAvatarStyle>(() => ({
    shirtColor: getMemberAccentColor(userId),
    skinColor: "#F5D0B5",
    accessory: graduated ? "crown" : "sprout",
  }));
  const [renderSettings, setRenderSettings] = useState<WorldRenderSettings>(
    DEFAULT_RENDER_SETTINGS,
  );

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(STYLE_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<WorldAvatarStyle>;
          if (parsed.shirtColor && parsed.accessory) {
            setSelfStyle({
              shirtColor: parsed.shirtColor,
              skinColor: parsed.skinColor ?? "#F5D0B5",
              accessory: parsed.accessory,
            });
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
  }, []);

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
      const emote = WORLD_EMOTES.find((e) => e.keyNum === event.key);
      if (emote) {
        event.preventDefault();
        onEmote(emote.id);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    activePanel,
    activeShop,
    chatInputRef,
    drawerOpenRef,
    onCloseDrawer,
    onClosePanel,
    onEmote,
    onRequestExitShop,
    onToggleFirstPerson,
  ]);

  const saveStyle = useCallback((next: WorldAvatarStyle) => {
    setSelfStyle(next);
    try {
      window.localStorage.setItem(STYLE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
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
    (shopId: WorldShopZoneId, swapScene: () => void) => {
      runShopDoorTransition(SHOP_ENTER_LABELS[shopId], true, swapScene);
    },
    [runShopDoorTransition],
  );

  const exitShopWithTransition = useCallback(
    (swapScene: () => void) => {
      runShopDoorTransition("Back to OJT Island...", false, swapScene);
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
