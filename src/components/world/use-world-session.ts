"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { WORLD_EMOTES } from "@/components/world/world-hud";
import {
  areRenderSettingsEqual,
  detectDeviceGraphicsProfile,
  resolveStoredRenderSettings,
  stepDownGraphicsQuality,
  WORLD_RENDER_STORAGE_KEY,
  type DetectedGraphicsProfile,
} from "@/lib/world/graphics-profile";
import { getMemberAccentColor } from "@/lib/world/layout";
import { bindWorldSoundscapeWithUnlock } from "@/lib/world/audio/audio-unlock";
import {
  playShopDoorChime,
  playWorldChime,
  releaseWorldAudio,
  setWorldSoundtrackDuck,
} from "@/lib/world/sfx";
import { getManilaClockParts } from "@/lib/world/sky";
import type {
  WorldActivePanel,
  WorldAvatarStyle,
  WorldEmoteId,
  WorldRenderSettings,
  WorldShopInteriorInfo,
  WorldShopZoneId,
  WorldSoundscape,
} from "@/lib/world/types";

export {
  applyShiftUpdateToMembers,
  createFallbackWorldMember,
  deriveWorldStats,
} from "@/lib/world/member-state-helpers";

const SHOP_ENTER_LABELS: Record<WorldShopZoneId, string> = {
  jabili: "Entering Jabili...",
  starsbak: "Entering Starsbak...",
  "seven-evelyn": "Entering Seven Evelyn...",
  gym: "Entering Moby Gym...",
};

const STYLE_STORAGE_KEY = "it-ojt:world-style-v2";
const DEFAULT_RENDER_SETTINGS: WorldRenderSettings = {
  fpsCap: 60,
  quality: "balanced",
  showFps: false,
  autoQuality: true,
};

export function useWorldSessionEffects(options: {
  userId: string;
  graduated: boolean;
  initialWorldStyle: WorldAvatarStyle | null;
  initialWorldRenderSettings?: WorldRenderSettings | null;
  soundscape: WorldSoundscape;
  activePanel: WorldActivePanel;
  activeShop: WorldShopInteriorInfo | null;
  activeMinigame: boolean;
  isRidingVehicle?: boolean;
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
    initialWorldRenderSettings = null,
    soundscape,
    activePanel,
    activeShop,
    activeMinigame,
    isRidingVehicle = false,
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
  const [savedRenderSettings, setSavedRenderSettings] = useState<WorldRenderSettings>(
    DEFAULT_RENDER_SETTINGS,
  );
  const [renderSaveStatus, setRenderSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const saveFeedbackTimerRef = useRef<number | null>(null);
  const [detectedGraphics, setDetectedGraphics] = useState<DetectedGraphicsProfile | null>(null);
  const [graphicsReady, setGraphicsReady] = useState(false);
  const [autoDowngradeNotice, setAutoDowngradeNotice] = useState<string | null>(null);
  const lowFpsStreakRef = useRef(0);
  const renderSettingsRef = useRef(renderSettings);

  useEffect(() => {
    renderSettingsRef.current = renderSettings;
  }, [renderSettings]);

  useEffect(
    () => () => {
      if (saveFeedbackTimerRef.current !== null) {
        window.clearTimeout(saveFeedbackTimerRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      const profile = detectDeviceGraphicsProfile();
      setDetectedGraphics(profile);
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
      } catch {
        // Ignore style storage errors.
      }
      const resolved = resolveStoredRenderSettings(
        profile,
        initialWorldRenderSettings,
      );
      setRenderSettings(resolved);
      setSavedRenderSettings(resolved);
      setGraphicsReady(true);
    });
    return () => window.cancelAnimationFrame(id);
  }, [initialWorldStyle, initialWorldRenderSettings]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(getManilaClockParts().formatted);
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => bindWorldSoundscapeWithUnlock(soundscape), [soundscape]);

  useEffect(() => {
    setWorldSoundtrackDuck(activeMinigame || isRidingVehicle);
  }, [activeMinigame, isRidingVehicle]);

  const isFocusing = focusSecondsLeft !== null;
  const focusSecondsRef = useRef<number | null>(focusSecondsLeft);
  useEffect(() => {
    focusSecondsRef.current = focusSecondsLeft;
  }, [focusSecondsLeft]);

  useEffect(() => {
    if (!isFocusing) return;
    const id = window.setInterval(() => {
      const cur = focusSecondsRef.current;
      if (cur === null) return;
      if (cur <= 1) {
        focusSecondsRef.current = null;
        setFocusSecondsLeft(null);
        playWorldChime(880);
        onFocusComplete();
        return;
      }
      focusSecondsRef.current = cur - 1;
      setFocusSecondsLeft(cur - 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isFocusing, onFocusComplete]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (activeMinigame || storeOverlayRef.current) return;
      const target = event.target as HTMLElement | null;
      const inInput = Boolean(
        target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable),
      );
      if (event.key === "Escape") {
        if (inInput) {
          target?.blur();
          return;
        }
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
      if (
        inInput ||
        activePanel ||
        drawerOpenRef.current ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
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
      if (event.key.toLowerCase() === "f" && onToggleFullView && !isRidingVehicle) {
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
    isRidingVehicle,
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

  const previewRenderSettings = useCallback((next: WorldRenderSettings) => {
    lowFpsStreakRef.current = 0;
    setAutoDowngradeNotice(null);
    setRenderSaveStatus("idle");
    setRenderSettings(next);
  }, []);

  const saveRenderSettings = useCallback((nextOverride?: WorldRenderSettings) => {
    const target = nextOverride ?? renderSettingsRef.current;
    const normalized: WorldRenderSettings = {
      quality: target.quality,
      fpsCap: target.fpsCap,
      showFps: Boolean(target.showFps),
      autoQuality: Boolean(target.autoQuality),
    };
    lowFpsStreakRef.current = 0;
    setAutoDowngradeNotice(null);
    setRenderSettings(normalized);
    setSavedRenderSettings(normalized);
    setRenderSaveStatus("saving");
    try {
      window.localStorage.setItem(WORLD_RENDER_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage errors.
    }
    void fetch("/api/profile/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ worldRenderSettings: normalized }),
      keepalive: true,
    })
      .catch(() => {})
      .finally(() => {
        setRenderSaveStatus("saved");
        if (saveFeedbackTimerRef.current !== null) {
          window.clearTimeout(saveFeedbackTimerRef.current);
        }
        saveFeedbackTimerRef.current = window.setTimeout(() => {
          setRenderSaveStatus("idle");
          saveFeedbackTimerRef.current = null;
        }, 2200);
      });
  }, []);

  const revertRenderSettings = useCallback(() => {
    lowFpsStreakRef.current = 0;
    setAutoDowngradeNotice(null);
    setRenderSaveStatus("idle");
    setRenderSettings(savedRenderSettings);
  }, [savedRenderSettings]);

  const hasUnsavedRenderChanges = !areRenderSettingsEqual(
    renderSettings,
    savedRenderSettings,
  );

  const handleEngineFpsSample = useCallback(
    (fps: number, onUpdateReadout: (val: number) => void) => {
      const cur = renderSettingsRef.current;
      if (cur.showFps) onUpdateReadout(fps);
      if (!cur.autoQuality) {
        lowFpsStreakRef.current = 0;
        return;
      }
      if (fps > 0 && fps < 25) {
        lowFpsStreakRef.current += fps < 16 ? 2 : 1;
        if (lowFpsStreakRef.current >= 5) {
          lowFpsStreakRef.current = 0;
          const nextQuality = stepDownGraphicsQuality(cur.quality);
          if (nextQuality) {
            const nextSettings: WorldRenderSettings = {
              ...cur,
              quality: nextQuality,
              fpsCap: nextQuality === "potato" ? 30 : cur.fpsCap,
              autoQuality: true,
            };
            setRenderSettings(nextSettings);
            const label =
              nextQuality === "potato"
                ? "Potato Mode"
                : nextQuality === "eco"
                  ? "Eco Mode"
                  : "Balanced Mode";
            setAutoDowngradeNotice(`Switched to ${label} for smoother FPS`);
          }
        }
      } else {
        lowFpsStreakRef.current = 0;
      }
    },
    [],
  );

  const dismissAutoDowngradeNotice = useCallback(
    () => setAutoDowngradeNotice(null),
    [],
  );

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
    hasUnsavedRenderChanges,
    renderSaveStatus,
    previewRenderSettings,
    saveRenderSettings,
    revertRenderSettings,
    detectedGraphics,
    graphicsReady,
    autoDowngradeNotice,
    dismissAutoDowngradeNotice,
    handleEngineFpsSample,
    shopTransition,
    enterShopWithTransition,
    exitShopWithTransition,
  };
}
