"use client";

import type {
  SafeInsets,
  SpotlightRect,
  TourStepId,
  ViewportBounds,
} from "@/lib/walkthrough/tour-steps";

export function getViewportBounds(): ViewportBounds {
  return {
    width: window.innerWidth,
    height: window.innerHeight,
  };
}

export function getSafeViewportInsets(viewport: ViewportBounds): SafeInsets {
  if (viewport.width < 768) {
    return { top: 60, right: 12, bottom: 96, left: 12 };
  }
  return { top: 16, right: 16, bottom: 16, left: 16 };
}

export function isElementVisibleForTour(el: HTMLElement): boolean {
  const style = window.getComputedStyle(el);
  if (
    style.display === "none" ||
    style.visibility === "hidden" ||
    Number.parseFloat(style.opacity) === 0
  ) {
    return false;
  }
  if (el.getClientRects().length === 0) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function findVisibleTourTarget(tourId: TourStepId): HTMLElement | null {
  const candidates = document.querySelectorAll<HTMLElement>(
    `[data-tour="${tourId}"]`,
  );
  for (const candidate of candidates) {
    if (isElementVisibleForTour(candidate)) {
      return candidate;
    }
  }
  return null;
}

export function measureElementRect(el: HTMLElement): SpotlightRect {
  const rect = el.getBoundingClientRect();
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
  };
}

export function isRectInSafeViewport(
  rect: SpotlightRect,
  viewport: ViewportBounds,
  safeInsets: SafeInsets,
): boolean {
  const minTop = safeInsets.top + 8;
  const maxBottom = viewport.height - safeInsets.bottom - 8;
  const minLeft = 4;
  const maxRight = viewport.width - 4;
  return (
    rect.top >= minTop &&
    rect.top + rect.height <= maxBottom &&
    rect.left >= minLeft &&
    rect.left + rect.width <= maxRight
  );
}

export function scrollTargetIntoSafeView(el: HTMLElement): void {
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  el.scrollIntoView({
    behavior: prefersReducedMotion ? "auto" : "smooth",
    block: "center",
    inline: "nearest",
  });
}
