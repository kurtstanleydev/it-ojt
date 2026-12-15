"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";
import {
  persistUserUiPreferences,
  writeSidebarStateLocal,
} from "@/lib/preferences/client";
import {
  SYNCED_USER_STORAGE_KEY,
  type SavedTheme,
} from "@/lib/preferences/constants";

interface UserPreferencesSyncProps {
  userId: string;
  savedTheme: SavedTheme | null;
  savedSidebarCollapsed: boolean | null;
  onSidebarSynced: () => void;
}

export function UserPreferencesSync({
  userId,
  savedTheme,
  savedSidebarCollapsed,
  onSidebarSynced,
}: UserPreferencesSyncProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const syncedUserRef = useRef<string | null>(null);

  useEffect(() => {
    if (syncedUserRef.current === userId) {
      return;
    }
    if (savedTheme === null && !resolvedTheme) {
      return;
    }
    syncedUserRef.current = userId;

    let previousUserId: string | null = null;
    try {
      previousUserId = window.localStorage.getItem(SYNCED_USER_STORAGE_KEY);
      window.localStorage.setItem(SYNCED_USER_STORAGE_KEY, userId);
    } catch {
      // Ignore storage access errors.
    }

    const isAccountSwitch = Boolean(previousUserId && previousUserId !== userId);

    if (savedTheme) {
      if (resolvedTheme !== savedTheme) {
        setTheme(savedTheme);
      }
    } else if (isAccountSwitch) {
      // Avoid carrying over the previous account's dark mode on shared devices.
      setTheme("light");
    } else if (resolvedTheme === "dark") {
      // User toggled dark mode before signing in and has no saved DB theme yet.
      persistUserUiPreferences({ theme: "dark" });
    }

    if (savedSidebarCollapsed !== null) {
      writeSidebarStateLocal(savedSidebarCollapsed);
      onSidebarSynced();
    } else if (isAccountSwitch) {
      writeSidebarStateLocal(false);
      onSidebarSynced();
    }
  }, [
    userId,
    savedTheme,
    savedSidebarCollapsed,
    resolvedTheme,
    setTheme,
    onSidebarSynced,
  ]);

  return null;
}
