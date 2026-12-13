"use client";

import {
  OPEN_TUTORIAL_EVENT,
  SIDEBAR_COOKIE_NAME,
  SIDEBAR_STORAGE_KEY,
  TUTORIAL_SEEN_STORAGE_PREFIX,
  type UiPreferencesPatch,
} from "@/lib/preferences/ui-preferences";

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

export function hasSeenTutorialLocal(userId: string): boolean {
  try {
    return (
      window.localStorage.getItem(`${TUTORIAL_SEEN_STORAGE_PREFIX}${userId}`) ===
      "1"
    );
  } catch {
    return false;
  }
}

export function markTutorialSeenLocal(userId: string): void {
  try {
    window.localStorage.setItem(`${TUTORIAL_SEEN_STORAGE_PREFIX}${userId}`, "1");
  } catch {
    // Ignore storage write errors (e.g., restricted private mode).
  }
}

export function triggerWorkspaceTutorial(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_TUTORIAL_EVENT));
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
