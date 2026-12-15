"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_WORLD_CONTROL_SETTINGS,
  normalizeWorldControlSettings,
  resolveStoredWorldControlSettings,
  WORLD_CONTROLS_STORAGE_KEY,
  type WorldControlSettings,
} from "@/lib/world/control-settings";

export function useWorldControlSettings(
  initialServerSettings?: Partial<WorldControlSettings> | null,
) {
  const [controlSettings, setControlSettings] = useState<WorldControlSettings>(() =>
    initialServerSettings
      ? normalizeWorldControlSettings(initialServerSettings)
      : DEFAULT_WORLD_CONTROL_SETTINGS,
  );
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setControlSettings(resolveStoredWorldControlSettings(initialServerSettings));
    });
    return () => window.cancelAnimationFrame(id);
  }, [initialServerSettings]);

  useEffect(
    () => () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    },
    [],
  );

  const saveControlSettings = useCallback((next: WorldControlSettings) => {
    const normalized = normalizeWorldControlSettings(next);
    setControlSettings(normalized);
    setSaveStatus("saving");
    try {
      window.localStorage.setItem(
        WORLD_CONTROLS_STORAGE_KEY,
        JSON.stringify(normalized),
      );
    } catch {
      // Ignore storage errors.
    }
    void fetch("/api/profile/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ worldControlSettings: normalized }),
      keepalive: true,
    })
      .catch(() => {})
      .finally(() => {
        setSaveStatus("saved");
        if (feedbackTimerRef.current !== null) {
          window.clearTimeout(feedbackTimerRef.current);
        }
        feedbackTimerRef.current = window.setTimeout(() => {
          setSaveStatus("idle");
          feedbackTimerRef.current = null;
        }, 2000);
      });
  }, []);

  const resetControlSettings = useCallback(() => {
    saveControlSettings({ ...DEFAULT_WORLD_CONTROL_SETTINGS, customLayout: {} });
  }, [saveControlSettings]);

  return {
    controlSettings,
    controlSaveStatus: saveStatus,
    saveControlSettings,
    resetControlSettings,
  };
}
