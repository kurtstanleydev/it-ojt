"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";
import {
  persistUserUiPreferences,
  writeSidebarStateLocal,
  writeSidebarWidthLocal,
} from "@/lib/preferences/client";
import {
  SIDEBAR_DEFAULT_WIDTH,
  SYNCED_USER_STORAGE_KEY,
  type SavedTheme,
} from "@/lib/preferences/constants";

interface UserPreferencesSyncProps {
  userId: string;
  savedTheme: SavedTheme | null;
  savedSidebarCollapsed: boolean | null;
  savedSidebarWidth: number | null;
  onSidebarSynced: () => void;
}

export function UserPreferencesSync({
  userId,
  savedTheme,
  savedSidebarCollapsed,
  savedSidebarWidth,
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

    if (savedSidebarWidth !== null) {
      writeSidebarWidthLocal(savedSidebarWidth);
      onSidebarSynced();
    } else if (isAccountSwitch) {
      writeSidebarWidthLocal(SIDEBAR_DEFAULT_WIDTH);
      onSidebarSynced();
    }
  }, [
    userId,
    savedTheme,
    savedSidebarCollapsed,
    savedSidebarWidth,
    resolvedTheme,
    setTheme,
    onSidebarSynced,
  ]);

  return null;
}
