"use client";

import {
  clampSidebarWidth,
  OPEN_TUTORIAL_EVENT,
  SIDEBAR_COOKIE_NAME,
  SIDEBAR_STORAGE_KEY,
  SIDEBAR_WIDTH_COOKIE_NAME,
  SIDEBAR_WIDTH_STORAGE_KEY,
  TUTORIAL_SEEN_STORAGE_PREFIX,
  type UiPreferencesPatch,
} from "@/lib/preferences/constants";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function writeSidebarStateLocal(collapsed: boolean): void {
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "1" : "0");
  } catch {
    // Ignore storage write errors (e.g., restricted private mode).
  }
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${SIDEBAR_COOKIE_NAME}=${collapsed ? "1" : "0"}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure}`;
  } catch {
    // Ignore cookie write errors.
  }
}

export function writeSidebarWidthLocal(width: number): void {
  const clamped = clampSidebarWidth(width);
  try {
    window.localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(clamped));
  } catch {
    // Ignore storage write errors (e.g., restricted private mode).
  }
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${SIDEBAR_WIDTH_COOKIE_NAME}=${clamped}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure}`;
  } catch {
    // Ignore cookie write errors.
  }
}

export function persistUserUiPreferences(patch: UiPreferencesPatch): void {
  void fetch("/api/profile/preferences", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
    keepalive: true,
  }).catch(() => {
    // Non-blocking UI preference sync; localStorage/cookie remain authoritative locally.
  });
}

export function hasSeenTutorialLocal(userId: string): boolean {
  try {
    return Boolean(
      window.localStorage.getItem(`${TUTORIAL_SEEN_STORAGE_PREFIX}${userId}`),
    );
  } catch {
    return false;
  }
}

export function markTutorialSeenLocal(
  userId: string,
  completedAtIso = new Date().toISOString(),
): void {
  try {
    window.localStorage.setItem(
      `${TUTORIAL_SEEN_STORAGE_PREFIX}${userId}`,
      completedAtIso,
    );
  } catch {
    // Ignore storage write errors (e.g., restricted private mode).
  }
}

export function triggerWorkspaceTutorial(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_TUTORIAL_EVENT));
}
