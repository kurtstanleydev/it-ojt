"use client";

import { flushSync } from "react-dom";
import { persistUserUiPreferences } from "@/lib/preferences/client";
import type { SavedTheme } from "@/lib/preferences/constants";

type ViewTransitionDocument = Document & {
  startViewTransition?: (updateCallback: () => void) => {
    ready: Promise<void>;
  };
};

export function switchThemeWithTransition(
  nextTheme: SavedTheme,
  setTheme: (theme: string) => void,
  persistToAccount = true,
): void {
  if (persistToAccount) {
    persistUserUiPreferences({ theme: nextTheme });
  }

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const doc = document as ViewTransitionDocument;

  if (typeof doc.startViewTransition !== "function" || prefersReducedMotion) {
    setTheme(nextTheme);
    return;
  }

  const transition = doc.startViewTransition(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(nextTheme);
    root.style.colorScheme = nextTheme;
    flushSync(() => {
      setTheme(nextTheme);
    });
  });

  transition.ready.catch(() => {
    // Ignore AbortError when toggling rapidly mid-transition.
  });
}
