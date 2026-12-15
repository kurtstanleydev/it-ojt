export type WorldHapticKind =
  | "tap"
  | "jump"
  | "land"
  | "shift"
  | "horn"
  | "bump"
  | "hit"
  | "heavy"
  | "ko"
  | "swish"
  | "dunk";

const HAPTIC_PATTERNS: Record<WorldHapticKind, number | readonly number[]> = {
  tap: 10,
  jump: 12,
  land: 15,
  shift: 14,
  horn: [16, 22, 16],
  bump: 18,
  hit: 22,
  heavy: [26, 18, 36],
  ko: [42, 28, 64],
  swish: [12, 16, 20],
  dunk: [32, 20, 44],
};

let lastHapticMs = 0;

/**
 * Tactile mobile vibration feedback via `navigator.vibrate` (safe silent no-op on
 * desktop/iOS/SSR and strictly disabled when `reducedMotion` is requested).
 */
export function triggerWorldHaptic(
  kind: WorldHapticKind,
  reducedMotion = false,
): boolean {
  if (reducedMotion || typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { vibrate?: (pattern: number | number[]) => boolean };
  if (typeof nav.vibrate !== "function") return false;
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (now - lastHapticMs < 35) return false;
  lastHapticMs = now;
  const pattern = HAPTIC_PATTERNS[kind];
  try {
    return Boolean(nav.vibrate(Array.isArray(pattern) ? [...pattern] : (pattern as number)));
  } catch {
    return false;
  }
}

export interface InputBuffer<T> {
  queue: (action: T, nowMs: number) => void;
  peek: (nowMs: number) => T | null;
  consume: (nowMs: number) => T | null;
  clear: () => void;
}

/**
 * Lightweight timestamped action buffer (default 140ms) so fast presses right before
 * recovery/cooldown expires execute smoothly on the exact first actionable frame.
 */
export function createInputBuffer<T>(windowMs = 140): InputBuffer<T> {
  let pending: T | null = null;
  let expiresAtMs = 0;

  return {
    queue(action: T, nowMs: number) {
      pending = action;
      expiresAtMs = nowMs + windowMs;
    },
    peek(nowMs: number) {
      if (pending === null || nowMs > expiresAtMs) {
        pending = null;
        return null;
      }
      return pending;
    },
    consume(nowMs: number) {
      if (pending === null || nowMs > expiresAtMs) {
        pending = null;
        return null;
      }
      const next = pending;
      pending = null;
      return next;
    },
    clear() {
      pending = null;
      expiresAtMs = 0;
    },
  };
}
