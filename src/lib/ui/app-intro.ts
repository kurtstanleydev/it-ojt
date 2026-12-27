export const APP_INTRO_STORAGE_KEY = "it-ojt:app-intro:v1";
export const APP_INTRO_HOLD_MS = 2200;
export const APP_INTRO_EXIT_MS = 420;
export const APP_INTRO_TOTAL_MS = APP_INTRO_HOLD_MS + APP_INTRO_EXIT_MS;
export const APP_INTRO_FAILSAFE_MS = 4800;

export type AppIntroPhase = "active" | "exiting" | "done";

export interface AppIntroSkipCheck {
  seenInSession: boolean;
  navigationType?: string | null;
}

export function shouldSkipAppIntro({
  seenInSession,
  navigationType,
}: AppIntroSkipCheck): boolean {
  if (seenInSession) {
    return true;
  }
  return navigationType === "back_forward";
}

export function computeRemainingIntroMs(params: {
  startedAtMs: number | null;
  nowMs: number;
  holdMs?: number;
}): number {
  const holdMs = params.holdMs ?? APP_INTRO_HOLD_MS;
  if (
    params.startedAtMs === null ||
    !Number.isFinite(params.startedAtMs) ||
    params.startedAtMs < 0
  ) {
    return holdMs;
  }
  const elapsed = Math.max(0, params.nowMs - params.startedAtMs);
  return Math.max(0, Math.round(holdMs - elapsed));
}

export interface IntroKeyEventLike {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}

export function shouldBlockIntroKeyEvent(event: IntroKeyEventLike): boolean {
  // Never intercept browser-level tab/window/devtools chords.
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return false;
  }
  // Keep browser refresh & DevTools keys usable.
  if (/^F(?:[1-9]|1[0-2])$/.test(event.key)) {
    return false;
  }
  return true;
}

/**
 * Synchronous pre-paint bootstrap script placed in `<head>` of RootLayout.
 * Sets `html[data-app-intro="active" | "done"]` before first paint so fresh
 * opens show the intro on Frame 0 (zero FOUC) while same-session visits stay
 * invisible. Includes a hard failsafe timer so no hydration fault can ever
 * strand the viewport behind the overlay.
 */
export const APP_INTRO_BOOTSTRAP_SCRIPT = `(function(){try{var d=document.documentElement;var k=${JSON.stringify(APP_INTRO_STORAGE_KEY)};var n=performance.getEntriesByType&&performance.getEntriesByType("navigation")[0];var bf=Boolean(n&&n.type==="back_forward");if(sessionStorage.getItem(k)==="1"||bf){d.dataset.appIntro="done";return;}d.dataset.appIntro="active";window.__appIntroStartedAt=performance.now();window.__appIntroFailsafe=setTimeout(function(){if(d.dataset.appIntro==="active"||d.dataset.appIntro==="exiting"){d.dataset.appIntro="done";try{sessionStorage.setItem(k,"1");}catch(e){}}},${APP_INTRO_FAILSAFE_MS});}catch(e){document.documentElement.dataset.appIntro="done";}})();`;
