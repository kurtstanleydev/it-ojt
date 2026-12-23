/**
 * Zero-GC Karting GP gameplay craft helpers extracted from `kart-physics.ts`:
 * - 0.45s Counter-Play Parry on incoming shells, fireworks & diving blue shells
 * - 2.2s Wrong-Way / Stuck Auto-Rescue drop-in with brief invulnerability
 * - Slope physics (uphill drag / downhill momentum) & Apex-Line cornering bonus
 * - Safe forward warp (advances `maxCheckpoint` and clears split-island dividers)
 */
import {
  sampleGpLoop,
  type GpLoopSample,
  type PrecomputedGpLoop,
} from "@/lib/world/vehicles/kart-gp-layout";
import type { GpSplitIslandSpec } from "@/lib/world/vehicles/kart-gp-nonlinear";
import type { KartIncomingThreat } from "@/lib/world/vehicles/kart-items";
import type { KartRaceState } from "@/lib/world/vehicles/kart-physics";

const _craftSample: GpLoopSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };

/** Scans active projectiles for incoming lock-on threats and opens the 0.45s parry window when close. */
export function updateIncomingThreatAndParryWindow(state: KartRaceState, dt: number): KartIncomingThreat {
  if (state.parryCooldown > 0) state.parryCooldown = Math.max(0, state.parryCooldown - dt);
  if (state.parryWindowTimer > 0) state.parryWindowTimer = Math.max(0, state.parryWindowTimer - dt);

  let threat: KartIncomingThreat = null;
  let criticalClose = false;

  if (state.blueShell.active && state.blueShell.targetId === "player") {
    threat = "blue-shell";
    const dSq = (state.blueShell.x - state.x) ** 2 + (state.blueShell.z - state.z) ** 2;
    if (state.blueShell.diving || dSq < 14 * 14) criticalClose = true;
  }
  if (!threat) {
    for (let i = 0; i < state.fireworks.length; i += 1) {
      const fw = state.fireworks[i]!;
      if (!fw.active || fw.ownerId === "player") continue;
      const dSq = (fw.x - state.x) ** 2 + (fw.z - state.z) ** 2;
      if (dSq < 26 * 26) {
        threat = "firework";
        if (dSq < 13 * 13) criticalClose = true;
        break;
      }
    }
  }
  if (!threat) {
    for (let i = 0; i < state.shells.length; i += 1) {
      const sh = state.shells[i]!;
      if (!sh.active || sh.ownerId === "player") continue;
      const dSq = (sh.x - state.x) ** 2 + (sh.z - state.z) ** 2;
      if (dSq < 22 * 22) {
        threat = "shell";
        if (dSq < 11 * 11) criticalClose = true;
        break;
      }
    }
  }

  if (criticalClose && state.parryCooldown <= 0 && state.status === "racing") {
    state.parryWindowTimer = Math.max(state.parryWindowTimer, 0.45);
  }
  state.incomingThreat = threat;
  return threat;
}

/**
 * Context-sensitive 0.45s Counter-Play Parry:
 * Pressing Item while a projectile is in the parry window neutralizes it, grants a mini-boost + Flow + Shield!
 */
export function tryParryIncomingThreat(state: KartRaceState): boolean {
  if (state.status !== "racing" || state.parryWindowTimer <= 0 || state.parryCooldown > 0) return false;

  let parried = false;
  if (state.blueShell.active && state.blueShell.targetId === "player") {
    const dSq = (state.blueShell.x - state.x) ** 2 + (state.blueShell.z - state.z) ** 2;
    if (state.blueShell.diving || dSq < 16 * 16) {
      state.blueShell.active = false;
      parried = true;
    }
  }
  if (!parried) {
    for (let i = 0; i < state.fireworks.length; i += 1) {
      const fw = state.fireworks[i]!;
      if (fw.active && fw.ownerId !== "player" && (fw.x - state.x) ** 2 + (fw.z - state.z) ** 2 < 16 * 16) {
        fw.active = false;
        parried = true;
        break;
      }
    }
  }
  if (!parried) {
    for (let i = 0; i < state.shells.length; i += 1) {
      const sh = state.shells[i]!;
      if (sh.active && sh.ownerId !== "player" && (sh.x - state.x) ** 2 + (sh.z - state.z) ** 2 < 14 * 14) {
        sh.active = false;
        parried = true;
        break;
      }
    }
  }
  if (!parried) return false;

  state.parryWindowTimer = 0;
  state.parryCooldown = 1.4;
  state.incomingThreat = null;
  state.shieldTimer = Math.max(state.shieldTimer, 1.15);
  state.invulnTimer = Math.max(state.invulnTimer, 1.15);
  state.boostTimer = Math.max(state.boostTimer, 0.95);
  state.boostPeakKph = Math.max(state.boostPeakKph, 128);
  state.speedKph = Math.max(state.speedKph, 118);
  state.abilityCharge = Math.min(1, state.abilityCharge + 0.16);
  state.comboCount = Math.min(5, state.comboCount + 1);
  state.comboTimer = 4.2;
  state.vfxEventSeq += 1;
  state.vfxEventKind = "parry";
  state.eventBanner = "PERFECT PARRY!";
  state.eventBannerTimer = 1.15;
  return true;
}

/**
 * 2.2s Wrong-Way / Stuck Auto-Rescue:
 * Drops the kart cleanly onto the spline centerline with brief invulnerability if reversed or wedged.
 */
export function stepWrongWayAndStuckRescue(
  state: KartRaceState,
  loop: PrecomputedGpLoop,
  throttle: number,
  isSpinLocked: boolean,
  dt: number,
): boolean {
  if (state.status !== "racing") {
    state.stuckTimer = 0;
    return false;
  }
  const isWedged = throttle > 0.45 && Math.abs(state.speedKph) < 4.5 && !isSpinLocked && state.airY <= 0.05;
  if (state.wrongWay || isWedged) {
    state.stuckTimer += dt;
  } else {
    state.stuckTimer = Math.max(0, state.stuckTimer - dt * 2.5);
  }
  if (state.stuckTimer < 2.2) return false;

  state.stuckTimer = 0;
  sampleGpLoop(loop, state.arcDist, _craftSample);
  state.x = _craftSample.x;
  state.z = _craftSample.z;
  state.yaw = _craftSample.yaw;
  state.elevationY = _craftSample.y ?? 0;
  state.slope = _craftSample.slope ?? 0;
  state.lateral = 0;
  state.lastSegIdx = _craftSample.segmentIndex;
  state.airY = 1.45;
  state.airVy = -1.2;
  state.speedKph = Math.max(state.speedKph, 46);
  state.wrongWay = false;
  state.spinOutTimer = 0;
  state.crashSpinTimer = 0;
  state.dizzyTimer = 0;
  state.invulnTimer = Math.max(state.invulnTimer, 2.0);
  state.eventBanner = "AUTO-RESCUE!";
  state.eventBannerTimer = 1.1;
  return true;
}

/**
 * Computes downhill momentum bonus and rewards holding a clean inner-apex drift line.
 * Returns top-speed delta in kph (`> 0` downhill, `< 0` steep uphill).
 */
export function stepSlopeAndApexCraft(
  state: KartRaceState,
  loop: PrecomputedGpLoop,
  dt: number,
): number {
  const slopeKphDelta = state.slope < -0.012
    ? Math.min(9.5, -state.slope * 58)
    : state.slope > 0.012
      ? -Math.min(6.0, state.slope * 32)
      : 0;

  if (state.status !== "racing" || state.offTrack || !state.isDrifting || state.speedKph < 52) {
    state.apexHoldSec = Math.max(0, state.apexHoldSec - dt * 2.0);
    return slopeKphDelta;
  }

  sampleGpLoop(loop, state.arcDist, _craftSample);
  const tr = _craftSample.turnRate;
  // Inner apex: lateral is on the inside of the curve
  const onInnerApex = Math.abs(tr) > 0.022 && Math.abs(state.lateral) >= 2.2 && state.lateral * Math.sign(tr) < 0;
  if (onInnerApex) {
    state.apexHoldSec += dt;
    if (state.apexHoldSec >= 0.48) {
      state.apexHoldSec = -1.4; // cooldown before next apex trigger
      state.abilityCharge = Math.min(1, state.abilityCharge + 0.12);
      state.comboCount = Math.min(5, state.comboCount + 1);
      state.comboTimer = 4.2;
      state.boostTimer = Math.max(state.boostTimer, 0.58);
      state.boostPeakKph = Math.max(state.boostPeakKph, 124);
      if (!state.eventBanner) {
        state.eventBanner = "APEX LINE!";
        state.eventBannerTimer = 0.85;
      }
    }
  } else if (state.apexHoldSec > 0) {
    state.apexHoldSec = Math.max(0, state.apexHoldSec - dt * 1.5);
  } else if (state.apexHoldSec < 0) {
    state.apexHoldSec = Math.min(0, state.apexHoldSec + dt);
  }
  return slopeKphDelta;
}

/**
 * Safely warps a racer forward by `distM` along the spline:
 * - Monotonically advances `maxCheckpoint` if crossing 30% / 65% markers
 * - Offsets laterally clear of any `splitIslands` at the destination
 */
export function applySafeForwardWarp(
  state: {
    arcDist: number; x: number; z: number; yaw: number;
    elevationY: number; slope: number; lastSegIdx: number; lateral: number;
    maxCheckpoint?: 0 | 1 | 2;
  },
  loop: PrecomputedGpLoop,
  distM: number,
  splitIslands?: readonly GpSplitIslandSpec[],
): void {
  const len = loop.totalLength;
  const nextArc = (state.arcDist + distM) % len;
  if (state.maxCheckpoint !== undefined) {
    if (state.maxCheckpoint === 0 && nextArc > len * 0.3 && nextArc < len * 0.65) state.maxCheckpoint = 1;
    else if (state.maxCheckpoint === 1 && nextArc > len * 0.65) state.maxCheckpoint = 2;
  }
  sampleGpLoop(loop, nextArc, _craftSample);
  let safeLat = 0;
  if (splitIslands) {
    for (let i = 0; i < splitIslands.length; i += 1) {
      const isl = splitIslands[i]!;
      if ((_craftSample.x - isl.x) ** 2 + (_craftSample.z - isl.z) ** 2 <= (isl.halfLen + 4) ** 2) {
        safeLat = state.lateral >= 0 ? isl.halfWidth + 2.4 : -(isl.halfWidth + 2.4);
        break;
      }
    }
  }
  state.arcDist = nextArc;
  state.lateral = safeLat;
  state.x = _craftSample.x - Math.cos(_craftSample.yaw) * safeLat;
  state.z = _craftSample.z + Math.sin(_craftSample.yaw) * safeLat;
  state.yaw = _craftSample.yaw;
  state.elevationY = _craftSample.y ?? 0;
  state.slope = _craftSample.slope ?? 0;
  state.lastSegIdx = _craftSample.segmentIndex;
}
