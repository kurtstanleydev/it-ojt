"use client";

import {
  SIDEBAR_COOKIE_NAME,
  SIDEBAR_STORAGE_KEY,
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
