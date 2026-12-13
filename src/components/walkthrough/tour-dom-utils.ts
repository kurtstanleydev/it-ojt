"use client";

import type {
  SafeInsets,
  SpotlightRect,
  TourStepId,
  ViewportBounds,
} from "@/lib/walkthrough/tour-steps";

export function getViewportBounds(): ViewportBounds {
  return { width: window.innerWidth, height: window.innerHeight };
}

export function getSafeViewportInsets(viewport: ViewportBounds): SafeInsets {
  return viewport.width < 768
    ? { top: 60, right: 12, bottom: 96, left: 12 }
    : { top: 16, right: 16, bottom: 16, left: 16 };
}

export function findVisibleTourTarget(tourId: TourStepId): HTMLElement | null {
  const candidates = document.querySelectorAll<HTMLElement>(
    `[data-tour="${tourId}"]`,
  );
  for (const el of candidates) {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    const style = window.getComputedStyle(el);
    if (
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      style.opacity !== "0"
    ) {
      return el;
    }
  }
  return null;
}

export function rectsNearlyEqual(
  a: SpotlightRect | null,
  b: SpotlightRect | null,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    Math.abs(a.top - b.top) < 0.5 &&
    Math.abs(a.left - b.left) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5
  );
}

export function isRectInSafeViewport(
  rect: SpotlightRect,
  viewport: ViewportBounds,
  safeInsets: SafeInsets,
): boolean {
  return (
    rect.top >= safeInsets.top + 8 &&
    rect.top + rect.height <= viewport.height - safeInsets.bottom - 8 &&
    rect.left >= 4 &&
    rect.left + rect.width <= viewport.width - 4
  );
}

export function scrollTargetIntoSafeView(el: HTMLElement): void {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({
    behavior: reduced ? "auto" : "smooth",
    block: "center",
    inline: "nearest",
  });
}
