import type * as THREE from "three";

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
/**
 * Minimum rendered warmup frames behind the opaque curtain:
 * 4 cardinal yaw angles (0°, 90°, 180°, 270°) so every mesh, InstancedMesh,
 * shader program, and texture behind the spawn camera is uploaded to VRAM
 * before the curtain lifts — eliminating the first 180° swipe FPS drop.
 */
export const DEFAULT_MIN_WARMUP_FRAMES = 4;
/** Cardinal yaw offsets swept during behind-the-curtain warmup (full 360° coverage). */
export const WARMUP_SWEEP_YAW_OFFSETS: readonly number[] = [
  0,
  Math.PI * 0.5,
  Math.PI,
  -Math.PI * 0.5,
];
/** Consecutive smooth frames required to confirm cold-start GPU stalls have cleared. */
export const DEFAULT_SMOOTH_STREAK = 2;
/** Frame delta threshold (44ms accommodates both 60Hz and 30 FPS Potato caps cleanly). */
export const DEFAULT_SMOOTH_FRAME_MAX_MS = 44;
/** Hard warmup ceiling so low-end / software GPUs never stall behind the curtain. */
export const DEFAULT_MAX_WARMUP_DURATION_MS = 1150;

const TEXTURE_SLOTS = [
  "map",
  "bumpMap",
  "normalMap",
  "roughnessMap",
  "metalnessMap",
  "emissiveMap",
  "alphaMap",
  "aoMap",
] as const;

/**
 * Eagerly uploads & mipmaps every unique GPU texture in a subtree via `renderer.initTexture()`.
 * Prevents first-turn `gl.texImage2D` + `gl.generateMipmap` stalls when swiping 180° after boot.
 */
export function prewarmSceneTextures(
  renderer: THREE.WebGLRenderer,
  root: THREE.Object3D,
): number {
  if (typeof renderer.initTexture !== "function") return 0;
  const seen = new Set<THREE.Texture>();
  const touchMaterial = (mat: THREE.Material | null | undefined) => {
    if (!mat) return;
    const rec = mat as unknown as Record<string, unknown>;
    for (let i = 0; i < TEXTURE_SLOTS.length; i += 1) {
      const tex = rec[TEXTURE_SLOTS[i]!];
      if (tex && typeof tex === "object" && "isTexture" in tex && !seen.has(tex as THREE.Texture)) {
        seen.add(tex as THREE.Texture);
        try {
          renderer.initTexture(tex as THREE.Texture);
        } catch {
          // Safe no-op in headless/mock WebGL test environments.
        }
      }
    }
  };
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    const mat = mesh.material;
    if (!mat) return;
    if (Array.isArray(mat)) {
      for (let i = 0; i < mat.length; i += 1) touchMaterial(mat[i]);
    } else {
      touchMaterial(mat);
    }
  });
  return seen.size;
}

/**
 * Eagerly uploads textures and renders a single 180°-reversed warmup pass before restoring
 * the player's spawn yaw — eliminates the first-flick GPU stall when entering FPS matches.
 */
export function prewarmOppositeAngle(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  roots: readonly (THREE.Object3D | null | undefined)[],
  applyYaw: (yaw: number) => void,
  spawnYaw: number,
): void {
  for (let i = 0; i < roots.length; i += 1) {
    const r = roots[i];
    if (r) prewarmSceneTextures(renderer, r);
  }
  applyYaw(spawnYaw + Math.PI);
  renderer.render(scene, camera);
  applyYaw(spawnYaw);
}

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
