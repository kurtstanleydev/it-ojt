"use client";

import { useCallback, useEffect, useState } from "react";
import { persistUserUiPreferences } from "@/lib/preferences/client";
import type { WorldAvatarStyle, WorldDeskSlot, WorldMemberSnapshot } from "@/lib/world/types";

const ONBOARDING_STORAGE_PREFIX = "it-ojt:world-onboarded-v1:";

export function useWorldOnboarding(options: {
  userId: string;
  initialOnboardedAt: string | null;
  desks: readonly WorldDeskSlot[];
  selfStyle: WorldAvatarStyle;
  setMembers: React.Dispatch<React.SetStateAction<WorldMemberSnapshot[]>>;
  sendWorldEvent: (topic: string, data: Record<string, unknown>) => void;
  subscribeWorldEvent: (
    topic: string,
    handler: (payload: Record<string, unknown>) => void,
  ) => () => void;
  onFinishSpawn: (deskIndex: number) => void;
}) {
  const {
    userId,
    initialOnboardedAt,
    desks,
    selfStyle,
    setMembers,
    sendWorldEvent,
    subscribeWorldEvent,
    onFinishSpawn,
  } = options;

  const [isFirstVisit, setIsFirstVisit] = useState(!initialOnboardedAt);
  const [open, setOpen] = useState(() => !initialOnboardedAt);

  useEffect(() => {
    if (initialOnboardedAt) return;
    try {
      if (window.localStorage.getItem(`${ONBOARDING_STORAGE_PREFIX}${userId}`)) {
        window.requestAnimationFrame(() => {
          setIsFirstVisit(false);
          setOpen(false);
        });
      }
    } catch {
      // Ignore storage errors.
    }
  }, [initialOnboardedAt, userId]);

  useEffect(() => {
    return subscribeWorldEvent("desk_claim", (payload) => {
      const uid = typeof payload.userId === "string" ? payload.userId : null;
      const idx = typeof payload.deskIndex === "number" ? payload.deskIndex : null;
      if (!uid || idx === null || uid === userId) return;
      setMembers((prev) =>
        prev.map((m) => (m.id === uid ? { ...m, preferredDeskIndex: idx } : m)),
      );
    });
  }, [subscribeWorldEvent, setMembers, userId]);

  const myDesk = desks.find((d) => d.memberId === userId);
  const selectedDeskIndex = myDesk?.index ?? 0;

  const selectDesk = useCallback(
    (deskIndex: number) => {
      setMembers((prev) =>
        prev.map((m) =>
          m.id === userId ? { ...m, preferredDeskIndex: deskIndex } : m,
        ),
      );
      persistUserUiPreferences({ worldDeskIndex: deskIndex });
      sendWorldEvent("desk_claim", { userId, deskIndex });
    },
    [userId, setMembers, sendWorldEvent],
  );

  const complete = useCallback(() => {
    const nowIso = new Date().toISOString();
    setOpen(false);
    setIsFirstVisit(false);
    try {
      window.localStorage.setItem(`${ONBOARDING_STORAGE_PREFIX}${userId}`, nowIso);
    } catch {
      // Ignore storage errors.
    }
    persistUserUiPreferences({
      worldOnboardedAt: nowIso,
      worldDeskIndex: selectedDeskIndex,
      worldStyle: selfStyle,
    });
    onFinishSpawn(selectedDeskIndex);
  }, [userId, selectedDeskIndex, selfStyle, onFinishSpawn]);

  const reopen = useCallback(() => setOpen(true), []);

  return { open, isFirstVisit, selectedDeskIndex, selectDesk, complete, reopen };
}

interface ScreenOrientationLockable {
  lock?: (orientation: "landscape" | "portrait" | "any") => Promise<void>;
  unlock?: () => void;
}

export interface WorldViewportApi {
  isFullView: boolean;
  isLandscapeMode: boolean;
  isCompactLandscape: boolean;
  showRotateHint: boolean;
  toggleFullView: () => void;
  toggleLandscapeView: () => void;
  dismissRotateHint: () => void;
}

/**
 * Manages edge-to-edge Full View (with optional browser Fullscreen API)
 * and mobile Landscape lock / graceful rotate prompt for /world.
 */
export function useWorldViewport(
  containerRef: React.RefObject<HTMLDivElement | null>,
): WorldViewportApi {
  const [isFullView, setIsFullView] = useState(false);
  const [isLandscapeMode, setIsLandscapeMode] = useState(false);
  const [isCompactLandscape, setIsCompactLandscape] = useState(false);
  const [rotateHintWanted, setRotateHintWanted] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncMetrics = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const landscape = w > h;
      setIsCompactLandscape(landscape && h <= 540);
      if (landscape) {
        setRotateHintWanted(false);
      }
    };
    syncMetrics();
    window.addEventListener("resize", syncMetrics);
    window.addEventListener("orientationchange", syncMetrics);
    return () => {
      window.removeEventListener("resize", syncMetrics);
      window.removeEventListener("orientationchange", syncMetrics);
    };
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullView(false);
        setIsLandscapeMode(false);
        setRotateHintWanted(false);
        const ori = (
          window.screen as Screen & { orientation?: ScreenOrientationLockable }
        )?.orientation;
        try {
          ori?.unlock?.();
        } catch {
          // Ignore unsupported unlock.
        }
      }
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
    };
  }, []);

  const enterNativeFullscreen = useCallback(async () => {
    const el = containerRef.current ?? document.documentElement;
    if (el && typeof el.requestFullscreen === "function" && !document.fullscreenElement) {
      try {
        await el.requestFullscreen();
      } catch {
        // Fallback to CSS fixed inset-0 Full View (e.g., iOS Safari).
      }
    }
  }, [containerRef]);

  const exitNativeFullscreen = useCallback(async () => {
    const ori = (
      window.screen as Screen & { orientation?: ScreenOrientationLockable }
    )?.orientation;
    try {
      ori?.unlock?.();
    } catch {
      // Ignore unsupported unlock.
    }
    if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore if already exited.
      }
    }
  }, []);

  const toggleFullView = useCallback(() => {
    setIsFullView((prev) => {
      const next = !prev;
      if (next) {
        void enterNativeFullscreen();
      } else {
        setIsLandscapeMode(false);
        setRotateHintWanted(false);
        void exitNativeFullscreen();
      }
      return next;
    });
  }, [enterNativeFullscreen, exitNativeFullscreen]);

  const toggleLandscapeView = useCallback(() => {
    setIsLandscapeMode((prev) => {
      const next = !prev;
      if (next) {
        setIsFullView(true);
        void (async () => {
          await enterNativeFullscreen();
          const ori = (
            window.screen as Screen & { orientation?: ScreenOrientationLockable }
          )?.orientation;
          let locked = false;
          if (ori?.lock) {
            try {
              await ori.lock("landscape");
              locked = true;
            } catch {
              locked = false;
            }
          }
          if (!locked && window.innerWidth <= window.innerHeight) {
            setRotateHintWanted(true);
          }
        })();
      } else {
        setRotateHintWanted(false);
        setIsFullView(false);
        void exitNativeFullscreen();
      }
      return next;
    });
  }, [enterNativeFullscreen, exitNativeFullscreen]);

  const dismissRotateHint = useCallback(() => setRotateHintWanted(false), []);

  // Ensure orientation unlocks if user navigates away from /world.
  useEffect(() => {
    return () => {
      void exitNativeFullscreen();
    };
  }, [exitNativeFullscreen]);

  return {
    isFullView,
    isLandscapeMode,
    isCompactLandscape,
    showRotateHint: rotateHintWanted,
    toggleFullView,
    toggleLandscapeView,
    dismissRotateHint,
  };
}
