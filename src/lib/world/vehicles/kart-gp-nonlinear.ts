/**
 * Pure zero-GC Non-Linear Track Features & Dynamic Lap Events for ALL 8 Grand Prix Circuits:
 * - Dual-Lane Split Island Dividers (High-Risk Turbo Left vs Safe Coin Right)
 * - True Off-Road Hairpin Shortcut Corridors (relaxed wall clamp + speed bonus for Boost/Star/Baja Buggy)
 * - Mega Cannon Launcher Pads (30m+ ballistic flight + Mega Trick Boosts)
 * - Biome Surface Physics Zones (`wind` tailwind, `ice-wet` drift slip, `splash` shallow drag)
 * - Smashable Adventure Crates (+1 Coin & +8% Superpower Charge; zero slowdown on Boost/Star/Jeepney)
 * - Lap 2 & Lap 3 Dynamic Map Escalation (unlocked hyper-pads & overdrive speed)
 */
import {
  getKartCourseProfile,
  type GpSurfaceZoneKind,
} from "@/lib/world/vehicles/kart-gp-course-profiles";
import {
  placeSpotOnSpline,
  projectOntoGpLoopInto,
  type GpPoint2D,
  type GpProjectionOut,
  type PrecomputedGpLoop,
} from "@/lib/world/vehicles/kart-gp-layout";
import type { KartTrackBiome, KartTrackId } from "@/lib/world/vehicles/kart-gp-track-blueprints";

export type { GpSurfaceZoneKind };

export interface GpLaserGateSpec {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly halfWidth: number;
  readonly periodSec: number;
  readonly activeDurSec: number;
  readonly warnDurSec: number;
  readonly phaseOffsetSec: number;
  readonly lap3Only?: boolean;
}

export interface GpSlalomGateSpec {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly halfWidth: number;
  readonly lap3Only?: boolean;
}

export interface GpSplitIslandSpec {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly halfWidth: number;
  readonly halfLen: number;
}

export interface GpShortcutCorridorSpec {
  readonly entryX: number;
  readonly entryY: number;
  readonly entryZ: number;
  readonly entryYaw: number;
  readonly midX: number;
  readonly midY: number;
  readonly midZ: number;
  readonly radius: number;
}

export interface GpMegaCannonSpec {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly radius: number;
  /** If true, activates starting on Lap 2+ for dynamic lap escalation. */
  readonly lap2Only: boolean;
  /** Exact lap on which this cannon unlocks (1, 2, or 3). */
  readonly unlockLap: 1 | 2 | 3;
}

export interface GpSurfaceZoneSpec {
  readonly kind: GpSurfaceZoneKind;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly halfWidth: number;
  readonly halfLen: number;
}

export interface GpDestructibleCrateSpec {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}

export interface KartCrateState {
  readonly id: number;
  readonly x: number;
  readonly z: number;
  respawnTimer: number;
}

export interface GpNonLinearFeatures {
  readonly splitIslands: readonly GpSplitIslandSpec[];
  readonly shortcuts: readonly GpShortcutCorridorSpec[];
  readonly megaCannons: readonly GpMegaCannonSpec[];
  readonly surfaceZones: readonly GpSurfaceZoneSpec[];
  readonly crates: readonly GpDestructibleCrateSpec[];
  readonly laserGates: readonly GpLaserGateSpec[];
  readonly slalomGates: readonly GpSlalomGateSpec[];
}

/** Evaluates whether a Laser Barrier Gate is currently idle / warning / active (zero GC). */
export function evalLaserGatePhase(spec: GpLaserGateSpec, elapsedSec: number): "idle" | "warn" | "active" {
  const period = Math.max(1.2, spec.periodSec);
  const t = ((elapsedSec + spec.phaseOffsetSec) % period + period) % period;
  if (t < spec.activeDurSec) return "active";
  if (t >= period - spec.warnDurSec) return "warn";
  return "idle";
}

const _projScratch: GpProjectionOut = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cy: 0, cz: 0 };

/** Auto-derives unique per-course, elevation-seated non-linear adventure features for all 8 GP circuits. */
export function buildTrackNonLinearFeatures(
  pts: readonly GpPoint2D[],
  loop: PrecomputedGpLoop,
  _biome: KartTrackBiome,
  trackId: KartTrackId = "ojt-international",
): GpNonLinearFeatures {
  const n = pts.length;
  const profile = getKartCourseProfile(trackId);

  // 1. Unique Dual-Lane Split Island Dividers per course
  const splitIslands: GpSplitIslandSpec[] = [];
  for (const idx of profile.splitIslandIndices) {
    const k = idx % n;
    const p = placeSpotOnSpline(pts, k, 0);
    splitIslands.push({
      x: p.x, y: loop.pointsY[k] ?? 0, z: p.z, yaw: p.yaw,
      halfWidth: 1.55, halfLen: 6.2,
    });
  }

  // 2. Two True Hairpin Shortcut Corridors across the sharpest ground-level corners (y <= 0.35m)
  const shortcuts: GpShortcutCorridorSpec[] = [];
  const ranked: Array<{ idx: number; turn: number; side: -1 | 1 }> = [];
  for (let i = 20; i < n - 18; i += 1) {
    if ((loop.pointsY[i] ?? 0) > 0.35) continue;
    const prev = pts[(i - 1 + n) % n]!;
    const cur = pts[i]!;
    const nxt = pts[(i + 1) % n]!;
    const dx1 = cur.x - prev.x; const dz1 = cur.z - prev.z;
    const dx2 = nxt.x - cur.x; const dz2 = nxt.z - cur.z;
    const cross = dx1 * dz2 - dz1 * dx2;
    const turn = Math.abs(cross) / ((Math.hypot(dx1, dz1) || 1) * (Math.hypot(dx2, dz2) || 1));
    if (turn > 0.03) ranked.push({ idx: i, turn, side: cross >= 0 ? 1 : -1 });
  }
  ranked.sort((a, b) => b.turn - a.turn);
  const pickedShort: number[] = [];
  for (const cand of ranked) {
    if (pickedShort.length >= 2) break;
    if (pickedShort.some((p) => Math.min(Math.abs(p - cand.idx), n - Math.abs(p - cand.idx)) < 34)) continue;
    pickedShort.push(cand.idx);
    const entry = placeSpotOnSpline(pts, (cand.idx - 3 + n) % n, cand.side * 10.8);
    const apex = placeSpotOnSpline(pts, (cand.idx - 1 + n) % n, cand.side * 15.2);
    projectOntoGpLoopInto(loop, entry.x, entry.z, _projScratch);
    shortcuts.push({
      entryX: entry.x, entryY: _projScratch.cy ?? 0, entryZ: entry.z, entryYaw: entry.yaw,
      midX: apex.x, midY: 0, midZ: apex.z, radius: 7.4,
    });
  }

  // 3. Unique Mega Cannon Launcher Pads (Lap 1 / Lap 2 / Lap 3 dynamic unlocks!)
  const megaCannons: GpMegaCannonSpec[] = profile.megaCannons.map(([idx, lat, unlockLap]) => {
    const k = idx % n;
    const p = placeSpotOnSpline(pts, k, lat);
    return { x: p.x, y: loop.pointsY[k] ?? 0, z: p.z, yaw: p.yaw, radius: 2.8, lap2Only: unlockLap >= 2, unlockLap };
  });

  // 4. Biome-True Surface Physics Zones (magma vents, neon hyper, cobble rumble, sand drift, wet rain, wind!)
  const surfaceZones: GpSurfaceZoneSpec[] = profile.surfaceZones.map(([idx, kind]) => {
    const k = idx % n;
    const p = placeSpotOnSpline(pts, k, 0.0);
    return {
      kind, x: p.x, y: loop.pointsY[k] ?? 0, z: p.z, yaw: p.yaw,
      halfWidth: Math.max(5.8, (loop.halfWidths[k] ?? 10.6) - 1.4),
      halfLen: 10.5,
    };
  });

  // 5. Unique Smashable Adventure Crates per course
  const crates: GpDestructibleCrateSpec[] = profile.crates.map(([idx, lat], id) => {
    const k = idx % n;
    const p = placeSpotOnSpline(pts, k, lat);
    return { id, x: p.x, y: loop.pointsY[k] ?? 0, z: p.z, yaw: p.yaw };
  });

  // 6. Unique Pulsing Laser Barrier Gates per course (with optional Lap 3 Overclock gates!)
  const laserGates: GpLaserGateSpec[] = profile.laserGates.map(([idx, periodSec, activeDurSec, warnDurSec, phaseOffsetSec, lap3Only]) => {
    const k = idx % n;
    const p = placeSpotOnSpline(pts, k, 0);
    return {
      x: p.x, y: loop.pointsY[k] ?? 0, z: p.z, yaw: p.yaw,
      halfWidth: Math.max(6.2, (loop.halfWidths[k] ?? 10.6) - 0.6),
      periodSec, activeDurSec, warnDurSec, phaseOffsetSec, lap3Only,
    };
  });

  // 7. Unique High-Risk Turbo Slalom Boost Gates per course (with optional Lap 3 bonus gates!)
  const slalomGates: GpSlalomGateSpec[] = profile.slalomGates.map(([idx, lat, lap3Only], id) => {
    const k = idx % n;
    const p = placeSpotOnSpline(pts, k, lat);
    return { id, x: p.x, y: loop.pointsY[k] ?? 0, z: p.z, yaw: p.yaw, halfWidth: 2.35, lap3Only };
  });

  return { splitIslands, shortcuts, megaCannons, surfaceZones, crates, laserGates, slalomGates };
}

export function createInitialCrateStates(crates: readonly GpDestructibleCrateSpec[]): KartCrateState[] {
  return crates.map((c) => ({ id: c.id, x: c.x, z: c.z, respawnTimer: 0 }));
}

/** Returns true if `(x, z)` lies inside an open Hairpin Shortcut Corridor (relaxes outer wall clamp!). */
export function isInsideShortcutCorridor(
  shortcuts: readonly GpShortcutCorridorSpec[],
  x: number,
  z: number,
): boolean {
  for (let i = 0; i < shortcuts.length; i += 1) {
    const sc = shortcuts[i]!;
    const dx = x - sc.midX;
    const dz = z - sc.midZ;
    if (dx * dx + dz * dz <= sc.radius * sc.radius) return true;
  }
  return false;
}

/** Evaluates which biome surface physics zone (if any) the kart is currently driving over. */
export function evalActiveSurfaceZone(
  zones: readonly GpSurfaceZoneSpec[],
  x: number,
  z: number,
  airY: number,
): GpSurfaceZoneKind | null {
  if (airY > 0.2) return null;
  for (let i = 0; i < zones.length; i += 1) {
    const zn = zones[i]!;
    const dx = x - zn.x;
    const dz = z - zn.z;
    const c = Math.cos(zn.yaw);
    const s = Math.sin(zn.yaw);
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    if (Math.abs(lx) <= zn.halfWidth && Math.abs(lz) <= zn.halfLen) return zn.kind;
  }
  return null;
}

export interface NonLinearStepActor {
  status: "countdown" | "racing" | "finished";
  lap: number;
  x: number;
  z: number;
  yaw: number;
  airY: number;
  airVy: number;
  speedKph: number;
  boostTimer: number;
  boostPeakKph: number;
  starTimer: number;
  shieldTimer: number;
  invulnTimer?: number;
  spinOutTimer: number;
  spinOutDuration: number;
  spinOutDir: -1 | 1;
  dizzyTimer: number;
  heavyBumper: boolean;
  abilityCharge: number;
  coins: number;
  coinSeq: number;
  cannonCooldown: number;
  pulseCooldown: number;
  padCooldown: number;
  laserCooldown?: number;
  slalomCooldown?: number;
  simTimeSec: number;
  totalRaceSec: number;
  activeSurfaceZone: GpSurfaceZoneKind | null;
  inShortcut: boolean;
  crateStates: KartCrateState[];
  crateSmashSeq?: number;
  crateSmashX?: number;
  crateSmashY?: number;
  crateSmashZ?: number;
  elevationY?: number;
  eventBanner: string | null;
  eventBannerTimer: number;
}

/** Zero-GC per-frame step for Split Island dividers, Hairpin Shortcuts, Mega Cannons, Surface Zones & Smashable Crates. */
export function stepKartNonLinearFeatures(
  state: NonLinearStepActor,
  features: GpNonLinearFeatures,
  jumpMult: number,
  dt: number,
): void {
  // Tick crate respawns & cannon cooldown
  if (state.cannonCooldown > 0) state.cannonCooldown = Math.max(0, state.cannonCooldown - dt);
  for (let i = 0; i < state.crateStates.length; i += 1) {
    const cr = state.crateStates[i]!;
    if (cr.respawnTimer > 0) cr.respawnTimer = Math.max(0, cr.respawnTimer - dt);
  }
  if (state.status !== "racing") {
    state.activeSurfaceZone = null;
    state.inShortcut = false;
    return;
  }

  // 1. Hairpin Shortcut Corridor check
  const wasInShortcut = state.inShortcut;
  state.inShortcut = isInsideShortcutCorridor(features.shortcuts, state.x, state.z);
  if (state.inShortcut && !wasInShortcut) {
    state.eventBanner = "SHORTCUT!";
    state.eventBannerTimer = 1.05;
  }

  // 2. Biome Surface Physics Zones (Tailwind, Crosswind Gust, Neon Hyper Charge, Magma Thermal, Cobble, Sand, Ice, Splash)
  state.activeSurfaceZone = evalActiveSurfaceZone(features.surfaceZones, state.x, state.z, state.airY);
  if (state.activeSurfaceZone === "crosswind" && state.airY <= 0.25 && state.starTimer <= 0 && !state.heavyBumper) {
    const gust = 1.65 * dt;
    state.x += Math.cos(state.yaw) * gust;
    state.z -= Math.sin(state.yaw) * gust;
  } else if (state.activeSurfaceZone === "neon-hyper") {
    state.abilityCharge = Math.min(1, state.abilityCharge + 0.14 * dt);
  }

  // 3. Split-Island Central Divider Deflection (matches full 2.45m visual height + smooth minimum-axis push!)
  if (state.airY < 2.45) {
    for (let i = 0; i < features.splitIslands.length; i += 1) {
      const isl = features.splitIslands[i]!;
      const dx = state.x - isl.x;
      const dz = state.z - isl.z;
      const c = Math.cos(isl.yaw);
      const s = Math.sin(isl.yaw);
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      const padX = isl.halfWidth + 0.82;
      const padZ = isl.halfLen + 0.82;
      if (Math.abs(lx) < padX && Math.abs(lz) < padZ) {
        const penX = padX - Math.abs(lx);
        const penZ = padZ - Math.abs(lz);
        if (penZ < penX && penZ < 1.1) {
          const pushZ = (penZ + 0.14) * (lz >= 0 ? 1 : -1);
          state.x += pushZ * s;
          state.z += pushZ * c;
        } else {
          const pushSign = lx >= 0 ? 1 : -1;
          const pushOut = Math.min(1.4, penX + 0.12) * pushSign;
          state.x += pushOut * c;
          state.z -= pushOut * s;
        }
        state.speedKph *= 0.88;
      }
    }
  }

  // 4. Mega Cannon Launcher Pads (Lap 1 / Lap 2 / Lap 3 dynamic unlocks!)
  if (state.cannonCooldown <= 0 && state.airY <= 0.18) {
    for (let i = 0; i < features.megaCannons.length; i += 1) {
      const mc = features.megaCannons[i]!;
      const reqLap = mc.unlockLap ?? (mc.lap2Only ? 2 : 1);
      if (state.lap < reqLap) continue;
      if ((state.x - mc.x) ** 2 + (state.z - mc.z) ** 2 <= mc.radius * mc.radius) {
        state.cannonCooldown = 2.4;
        state.airVy = 11.4 * jumpMult;
        state.boostTimer = Math.max(state.boostTimer, 2.2);
        state.boostPeakKph = Math.max(state.boostPeakKph, 148);
        state.speedKph = Math.max(state.speedKph, 140);
        state.abilityCharge = Math.min(1, state.abilityCharge + 0.12);
        state.eventBanner = reqLap === 3 ? "LAP 3 HYPER CANNON!" : reqLap === 2 ? "LAP 2 HYPER CANNON!" : "MEGA CANNON!";
        state.eventBannerTimer = 1.25;
        break;
      }
    }
  }

  // 5. Smashable Adventure Crates (+1 Coin, +8% Superpower Charge; zero slowdown on Boost/Star/Jeepney!)
  if (state.airY <= 0.75) {
    const smashFree = state.boostTimer > 0 || state.starTimer > 0 || state.shieldTimer > 0 || state.heavyBumper;
    for (let i = 0; i < state.crateStates.length; i += 1) {
      const cr = state.crateStates[i]!;
      if (cr.respawnTimer > 0) continue;
      if ((state.x - cr.x) ** 2 + (state.z - cr.z) ** 2 <= 1.75 * 1.75) {
        cr.respawnTimer = 14.0;
        if (state.coins < 10) state.coins += 1;
        state.coinSeq += 1;
        state.abilityCharge = Math.min(1, state.abilityCharge + 0.08);
        if (state.crateSmashSeq !== undefined) {
          state.crateSmashSeq += 1;
          state.crateSmashX = cr.x;
          state.crateSmashY = state.elevationY ?? 0;
          state.crateSmashZ = cr.z;
        }
        if (!smashFree) state.speedKph *= 0.91;
        state.eventBanner = "CRATE SMASH! +1 COIN";
        state.eventBannerTimer = 0.85;
        break;
      }
    }
  }

  // 6. Pulsing Laser Barrier Gates (clear by timing safe window, jumping > 0.85m, or shield/star!)
  const simClock = Math.max(state.totalRaceSec, state.simTimeSec);
  const laserCd = state.laserCooldown ?? state.pulseCooldown;
  if (state.airY < 0.85 && laserCd <= 0) {
    for (let i = 0; i < features.laserGates.length; i += 1) {
      const lg = features.laserGates[i]!;
      if (lg.lap3Only && state.lap < 3) continue;
      if (evalLaserGatePhase(lg, simClock) !== "active") continue;
      const dx = state.x - lg.x;
      const dz = state.z - lg.z;
      const c = Math.cos(lg.yaw);
      const s = Math.sin(lg.yaw);
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      if (Math.abs(lx) <= lg.halfWidth && Math.abs(lz) <= 0.9) {
        if (state.laserCooldown !== undefined) state.laserCooldown = 2.0;
        else state.pulseCooldown = 2.0;
        if (state.shieldTimer > 0 || state.starTimer > 0) {
          state.eventBanner = "LASER GUARDED!";
          state.eventBannerTimer = 0.85;
        } else if ((state.invulnTimer ?? 0) <= 0) {
          state.speedKph *= 0.48;
          state.spinOutDuration = 0.72;
          state.spinOutTimer = 0.72;
          state.spinOutDir = 1;
          state.dizzyTimer = Math.max(state.dizzyTimer, 1.65);
          state.eventBanner = "LASER BARRIER ZAP!";
          state.eventBannerTimer = 1.05;
        }
        break;
      }
    }
  }

  // 7. Turbo Slalom Boost Gates (off-line precision reward: +1.25s 134 kph turbo + +15% power + +1 coin!)
  const slalomCd = state.slalomCooldown ?? state.padCooldown;
  if (slalomCd <= 0) {
    for (let i = 0; i < features.slalomGates.length; i += 1) {
      const sg = features.slalomGates[i]!;
      if (sg.lap3Only && state.lap < 3) continue;
      const dx = state.x - sg.x;
      const dz = state.z - sg.z;
      const c = Math.cos(sg.yaw);
      const s = Math.sin(sg.yaw);
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      if (Math.abs(lx) <= sg.halfWidth && Math.abs(lz) <= 1.25) {
        if (state.slalomCooldown !== undefined) state.slalomCooldown = 1.35;
        else state.padCooldown = 1.35;
        state.boostTimer = Math.max(state.boostTimer, 1.25);
        state.boostPeakKph = Math.max(state.boostPeakKph, 134);
        state.speedKph = Math.max(state.speedKph, 124);
        state.abilityCharge = Math.min(1, state.abilityCharge + 0.15);
        if (state.coins < 10) state.coins += 1;
        state.coinSeq += 1;
        state.eventBanner = "SLALOM GATE BOOST!";
        state.eventBannerTimer = 1.0;
        break;
      }
    }
  }
}
