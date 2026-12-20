"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_FPS_CONTROL_SETTINGS,
  FPS_CONTROLS_STORAGE_KEY,
  normalizeFpsControlSettings,
  type FpsControlSettings,
  type FpsKeybinds,
  type FpsMobileSlotId,
} from "@/lib/world/fps/fps-types";

function readStoredFpsControls(): FpsControlSettings {
  if (typeof window === "undefined") {
    return normalizeFpsControlSettings(null);
  }
  try {
    const raw = window.localStorage.getItem(FPS_CONTROLS_STORAGE_KEY);
    if (raw) {
      return normalizeFpsControlSettings(JSON.parse(raw) as Partial<FpsControlSettings>);
    }
  } catch {
    // Ignore storage parse failures
  }
  return normalizeFpsControlSettings(null);
}

export function useFpsControlSettings(
  onSync?: (settings: FpsControlSettings) => void,
) {
  const [settings, setSettings] = useState<FpsControlSettings>(() =>
    readStoredFpsControls(),
  );

  useEffect(() => {
    onSync?.(settings);
    try {
      window.localStorage.setItem(FPS_CONTROLS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings, onSync]);

  const updateSettings = useCallback((patch: Partial<FpsControlSettings>) => {
    setSettings((prev) => normalizeFpsControlSettings({ ...prev, ...patch }));
  }, []);

  const updateKeybind = useCallback((action: keyof FpsKeybinds, code: string) => {
    setSettings((prev) =>
      normalizeFpsControlSettings({
        ...prev,
        keybinds: { ...prev.keybinds, [action]: code },
      }),
    );
  }, []);

  const updateMobileSlotOffset = useCallback(
    (slotId: FpsMobileSlotId, dxPct: number, dyPct: number) => {
      setSettings((prev) =>
        normalizeFpsControlSettings({
          ...prev,
          mobileLayout: { ...prev.mobileLayout, [slotId]: { dxPct, dyPct } },
        }),
      );
    },
    [],
  );

  const resetDefaults = useCallback(() => {
    setSettings(normalizeFpsControlSettings(DEFAULT_FPS_CONTROL_SETTINGS));
  }, []);

  return {
    settings,
    updateSettings,
    updateKeybind,
    updateMobileSlotOffset,
    resetDefaults,
  };
}
