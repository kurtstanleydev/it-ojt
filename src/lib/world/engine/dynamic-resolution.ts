import type { WorldFpsCap, WorldGraphicsQuality } from "@/lib/world/types";

export const DRS_SCALE_STEPS: readonly number[] = [1.0, 0.88, 0.78, 0.68];

export interface DrsState {
  stepIndex: number;
  lowStreak: number;
  highStreak: number;
  cooldownSec: number;
}

export interface WorldPerfTelemetry {
  readonly fps: number;
  readonly calls: number;
  readonly triangles: number;
  readonly drsScale: number;
}

export function createDrsState(): DrsState {
  return {
    stepIndex: 0,
    lowStreak: 0,
    highStreak: 0,
    cooldownSec: 0,
  };
}

export function resetDrsState(state: DrsState): void {
  state.stepIndex = 0;
  state.lowStreak = 0;
  state.highStreak = 0;
  state.cooldownSec = 2.0;
}

export function getDrsScale(state: DrsState): number {
  return DRS_SCALE_STEPS[state.stepIndex] ?? 1.0;
}

export function computeBasePixelRatio(
  quality: WorldGraphicsQuality,
  dpr: number,
): number {
  const safeDpr = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  if (quality === "potato") return Math.min(safeDpr, 0.6);
  if (quality === "eco") return 0.75;
  if (quality === "high") return Math.min(safeDpr, 1.25);
  return Math.min(safeDpr, 1.0);
}

export function computeEffectivePixelRatio(
  quality: WorldGraphicsQuality,
  dpr: number,
  drsScale: number,
): number {
  const base = computeBasePixelRatio(quality, dpr);
  if (quality === "potato" || quality === "eco") return base;
  const clampedScale = Math.max(0.65, Math.min(1.0, drsScale));
  return Math.max(0.65, Number((base * clampedScale).toFixed(3)));
}

/**
 * Hysteresis-guarded Dynamic Resolution Scaling controller evaluated on 500ms FPS samples.
 * Gently steps internal pixelRatio down (`1.0 -> 0.88 -> 0.78`) before auto-quality drops
 * shadows/foliage, and recovers cleanly once sustained FPS returns.
 * Returns `true` when the active DRS scale changed.
 */
export function stepDrsController(
  state: DrsState,
  fps: number,
  sampleSec: number,
  quality: WorldGraphicsQuality,
  fpsCap: WorldFpsCap,
  enabled: boolean,
): boolean {
  if (!enabled || quality === "potato" || quality === "eco") {
    if (state.stepIndex !== 0) {
      resetDrsState(state);
      return true;
    }
    return false;
  }

  if (state.cooldownSec > 0) {
    state.cooldownSec = Math.max(0, state.cooldownSec - sampleSec);
    return false;
  }

  const lowThreshold = fpsCap <= 30 ? 24 : 48;
  const highThreshold = fpsCap <= 30 ? 29 : 56;

  if (fps > 0 && fps < lowThreshold) {
    state.lowStreak += fps < 24 ? 2 : 1;
    state.highStreak = 0;
    if (state.lowStreak >= 3 && state.stepIndex < DRS_SCALE_STEPS.length - 1) {
      state.stepIndex += 1;
      state.lowStreak = 0;
      state.cooldownSec = 1.8;
      return true;
    }
  } else if (fps >= highThreshold) {
    state.highStreak += 1;
    state.lowStreak = 0;
    if (state.highStreak >= 8 && state.stepIndex > 0) {
      state.stepIndex -= 1;
      state.highStreak = 0;
      state.cooldownSec = 4.0;
      return true;
    }
  } else {
    state.lowStreak = 0;
    state.highStreak = 0;
  }
  return false;
}
