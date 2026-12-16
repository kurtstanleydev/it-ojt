export type BootWarmupPhase = "compiling" | "warming" | "ready";

export interface BootWarmupState {
  phase: BootWarmupPhase;
  compileStartedAtMs: number;
  warmingStartedAtMs: number;
  lastWarmupFrameMs: number;
  warmupFrames: number;
  smoothStreak: number;
}

export interface BootWarmupOptions {
  readonly minWarmupFrames?: number;
  readonly requiredSmoothStreak?: number;
  readonly smoothFrameMaxMs?: number;
  readonly maxWarmupDurationMs?: number;
}

/** Max wait for WebGL `compileAsync` before proceeding to warmup renders. */
export const BOOT_COMPILE_TIMEOUT_MS = 900;
/** Minimum rendered warmup frames behind the opaque curtain (shadow bake + VRAM flush + LOD pass). */
export const DEFAULT_MIN_WARMUP_FRAMES = 3;
/** Consecutive smooth frames required to confirm cold-start GPU stalls have cleared. */
export const DEFAULT_SMOOTH_STREAK = 2;
/** Frame delta threshold (44ms accommodates both 60Hz and 30 FPS Potato caps cleanly). */
export const DEFAULT_SMOOTH_FRAME_MAX_MS = 44;
/** Hard warmup ceiling so low-end / software GPUs never stall behind the curtain. */
export const DEFAULT_MAX_WARMUP_DURATION_MS = 1150;

export function createBootWarmupState(nowMs: number): BootWarmupState {
  return {
    phase: "compiling",
    compileStartedAtMs: nowMs,
    warmingStartedAtMs: 0,
    lastWarmupFrameMs: 0,
    warmupFrames: 0,
    smoothStreak: 0,
  };
}

/** Transitions from off-thread shader compile into behind-the-curtain GPU warmup rendering. */
export function beginWarmupRender(state: BootWarmupState, nowMs: number): void {
  if (state.phase !== "compiling") return;
  state.phase = "warming";
  state.warmingStartedAtMs = nowMs;
  state.lastWarmupFrameMs = nowMs;
  state.warmupFrames = 0;
  state.smoothStreak = 0;
}

/**
 * Advances the honest GPU warmup gate after each rendered warmup frame.
 * Returns `true` on the exact frame that transitions to `"ready"` (when shaders, shadows,
 * textures, and LOD chunks are warm and frame times have genuinely stabilized, or when the
 * hard ceiling elapses on slow hardware).
 */
export function stepBootWarmup(
  state: BootWarmupState,
  nowMs: number,
  opts?: BootWarmupOptions,
): boolean {
  if (state.phase !== "warming") return false;

  const minFrames = opts?.minWarmupFrames ?? DEFAULT_MIN_WARMUP_FRAMES;
  const reqStreak = opts?.requiredSmoothStreak ?? DEFAULT_SMOOTH_STREAK;
  const smoothMaxMs = opts?.smoothFrameMaxMs ?? DEFAULT_SMOOTH_FRAME_MAX_MS;
  const maxDurationMs = opts?.maxWarmupDurationMs ?? DEFAULT_MAX_WARMUP_DURATION_MS;

  if (state.warmupFrames > 0) {
    const frameDeltaMs = Math.max(0, nowMs - state.lastWarmupFrameMs);
    if (frameDeltaMs <= smoothMaxMs) {
      state.smoothStreak += 1;
    } else {
      state.smoothStreak = 0;
    }
  }
  state.lastWarmupFrameMs = nowMs;
  state.warmupFrames += 1;

  const settled = state.warmupFrames >= minFrames && state.smoothStreak >= reqStreak;
  const timedOut = state.warmupFrames >= 1 && nowMs - state.warmingStartedAtMs >= maxDurationMs;
  if (settled || timedOut) {
    state.phase = "ready";
    return true;
  }
  return false;
}

/**
 * Yields control back to the browser between heavy scene-build chunks so the arrival
 * curtain spinner stays responsive at 60 FPS with zero multi-second main-thread freezes.
 */
export function yieldBootSlice(): Promise<void> {
  if (typeof window === "undefined" || typeof window.requestAnimationFrame !== "function") {
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}
