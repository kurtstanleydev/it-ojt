import {
  applyPlayerTrackObstacleHits,
  clampPlayerInsideTrackWall,
  resolvePlayerRivalBump,
  resolvePlayerWallCollision,
} from "@/lib/world/vehicles/kart-collisions";
import {
  isInsideRunoffTraps,
  projectOntoGpLoopInto,
  sampleGpLoop,
  type GpLoopSample,
  type GpProjectionOut,
  type PrecomputedGpLoop,
} from "@/lib/world/vehicles/kart-gp-layout";
import { getKartTrackSpec, type KartTrackId } from "@/lib/world/vehicles/kart-gp-tracks";
import {
  createBananaPool,
  createBlueShellState,
  createInitialCoins,
  createInitialItemBoxes,
  createOilBombPool,
  createShellPool,
  KART_ROULETTE_DURATION_SEC,
  rollKartItemForPosition,
  stepKartBananaHazards,
  stepKartBlueShell,
  stepKartOilBombHazards,
  stepKartShellProjectiles,
  type KartBananaHazard,
  type KartBlueShellProjectile,
  type KartCoinState,
  type KartCollisionKind,
  type KartItemBoxState,
  type KartItemKind,
  type KartOilBombHazard,
  type KartShellProjectile,
} from "@/lib/world/vehicles/kart-items";
import {
  activateKartPowerItem,
  createKartHazardTargetBuffer,
  stepKartCoins,
} from "@/lib/world/vehicles/kart-powerups";
import {
  createInitialRivals,
  resolveKartTrackObstacles,
  stepRivalKart,
  type AiRivalInternal,
  type KartRaceDifficulty,
  type KartTrackObstaclesOut,
} from "@/lib/world/vehicles/kart-rivals-hazards";
import { getKartChassisSpec, type KartChassisId } from "@/lib/world/vehicles/kart-roster";

export type { KartItemKind, KartDynamicItemsSnapshot } from "@/lib/world/vehicles/kart-items";
export type { KartTrackId } from "@/lib/world/vehicles/kart-gp-tracks";
export type { KartRaceDifficulty } from "@/lib/world/vehicles/kart-rivals-hazards";
export type { KartChassisId } from "@/lib/world/vehicles/kart-roster";
export {
  snapshotKartRaceFrame,
  type KartPoseFrame,
  type KartRaceLiveFrame,
} from "@/lib/world/vehicles/kart-snapshot";
export type KartRaceStatus = "countdown" | "racing" | "finished";
export type KartTurboStage = 0 | 1 | 2 | 3;
export type KartRaceMode = "gp" | "time-trial";

export interface KartRaceConfig {
  mode?: KartRaceMode;
  difficulty?: KartRaceDifficulty;
  trackId?: KartTrackId;
  kartId?: KartChassisId;
}
export interface KartRaceInput { throttle: number; brake: number; drift: number; steer: number; useItem?: boolean }

export interface KartRaceState {
  trackId: KartTrackId; kartId: KartChassisId; mode: KartRaceMode; difficulty: KartRaceDifficulty;
  heavyBumper: boolean;
  status: KartRaceStatus; countdownSec: number; lap: number; totalLaps: 3;
  lapSec: number; totalRaceSec: number; bestLapSec: number | null;
  position: 1 | 2 | 3 | 4; wrongWay: boolean; offTrack: boolean; inGravel: boolean;
  x: number; z: number; yaw: number; visualSlip: number; speedKph: number;
  smoothedSteer: number; wheelSpin: number; hopT: number; hopY: number;
  airY: number; airVy: number; bodyRoll: number; bodyPitch: number;
  trickActive: boolean; trickTimer: number; trickSeq: number;
  isDrifting: boolean; driftDir: -1 | 0 | 1; driftBlend: number; driftCharge: number;
  turboStage: KartTurboStage; boostTimer: number; boostPeakKph: number;
  padCooldown: number; oilCooldown: number; rampCooldown: number;
  sweeperCooldown: number; airRingCooldown: number; pulseCooldown: number; crusherCooldown: number;
  wallHitCooldown: number; bumpCooldown: number; launchGraceTimer: number; itemPickupCooldown: number;
  spinOutTimer: number; spinOutDuration: number; spinOutDir: -1 | 1;
  crashSpinTimer: number; crashSpinDuration: number; crashSpinDir: -1 | 1;
  dizzyTimer: number; shieldTimer: number; starTimer: number; magnetTimer: number;
  coins: number; coinSeq: number;
  collisionSeq: number; lastCollisionKind: KartCollisionKind | null;
  heldItem: KartItemKind | null; rouletteTimer: number; pendingItem: KartItemKind | null;
  rouletteSeq: number; boxSmashSeq: number; itemLockSeq: number;
  nextItem: KartItemKind | null; nextRouletteTimer: number; nextPendingItem: KartItemKind | null;
  nextRouletteSeq: number; nextItemLockSeq: number;
  itemBoxes: KartItemBoxState[]; coinStates: KartCoinState[];
  bananas: KartBananaHazard[]; oilBombs: KartOilBombHazard[];
  shells: KartShellProjectile[]; blueShell: KartBlueShellProjectile;
  drafting: boolean; eventBanner: string | null; eventBannerTimer: number;
  prevDriftHeld: boolean; prevUseItem: boolean; arcDist: number; lateral: number;
  lastSegIdx: number; maxCheckpoint: 0 | 1 | 2; lastStepMs: number;
  rivals: AiRivalInternal[];
}

const KPH_TO_MPS = 0.235;
const BASE_MAX_KPH = 98;
const GRASS_MAX_KPH = 46;
const GRAVEL_MAX_KPH = 32;
const KART_RADIUS = 0.82;

const _sample: GpLoopSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };
const _proj: GpProjectionOut = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cz: 0, segIndex: 0 };
const _obstacles: KartTrackObstaclesOut = {
  hitOil: false, conePushX: 0, conePushZ: 0, hitCone: false, hitRamp: false,
  hitAirRing: false, hitSweeper: false, sweeperShieldSmash: false,
  sweeperPushX: 0, sweeperPushZ: 0, sweeperVelDir: 1, hitPulse: false, pulseShieldBlocked: false,
};
const _hazardTargets = createKartHazardTargetBuffer(4);

function gridSlot(loop: PrecomputedGpLoop, arcDist: number, lane: number) {
  sampleGpLoop(loop, arcDist, _sample);
  return {
    x: _sample.x - Math.cos(_sample.yaw) * lane,
    z: _sample.z + Math.sin(_sample.yaw) * lane,
    yaw: _sample.yaw,
    segIdx: _sample.segmentIndex,
  };
}

function triggerBanner(state: KartRaceState, text: string, duration = 1.3): void {
  state.eventBanner = text;
  state.eventBannerTimer = duration;
}

/** Creates a fresh 3-lap Grand Prix (4-kart grid) or Time Trial (solo) race state on any of the 8 tracks. */
export function createKartRaceState(config: KartRaceConfig = {}): KartRaceState {
  const track = getKartTrackSpec(config.trackId);
  const chassis = getKartChassisSpec(config.kartId);
  const mode: KartRaceMode = config.mode ?? "gp";
  const difficulty: KartRaceDifficulty = config.difficulty ?? "club";
  const loop = track.loop;
  const len = loop.totalLength;
  const isTimeTrial = mode === "time-trial";
  const p = isTimeTrial ? gridSlot(loop, len - 4.0, 0) : gridSlot(loop, len - 14.6, 2.5);
  const rivals = createInitialRivals(loop, difficulty, isTimeTrial);

  return {
    trackId: track.id, kartId: chassis.id, mode, difficulty, heavyBumper: chassis.heavyBumper,
    status: "countdown", countdownSec: 3.0, lap: 1, totalLaps: 3, lapSec: 0, totalRaceSec: 0,
    bestLapSec: null, position: isTimeTrial ? 1 : 4, wrongWay: false, offTrack: false, inGravel: false,
    x: p.x, z: p.z, yaw: p.yaw, visualSlip: 0, speedKph: 0, smoothedSteer: 0, wheelSpin: 0,
    hopT: 0, hopY: 0, airY: 0, airVy: 0, bodyRoll: 0, bodyPitch: 0,
    trickActive: false, trickTimer: 0, trickSeq: 0,
    isDrifting: false, driftDir: 0, driftBlend: 0, driftCharge: 0, turboStage: 0,
    boostTimer: 0, boostPeakKph: BASE_MAX_KPH + chassis.topSpeedDeltaKph, padCooldown: 0, oilCooldown: 0, rampCooldown: 0,
    sweeperCooldown: 0, airRingCooldown: 0, pulseCooldown: 0, crusherCooldown: 0,
    wallHitCooldown: 0, bumpCooldown: 0, launchGraceTimer: 0, itemPickupCooldown: 0,
    spinOutTimer: 0, spinOutDuration: 0.8, spinOutDir: 1,
    crashSpinTimer: 0, crashSpinDuration: 0.68, crashSpinDir: 1,
    dizzyTimer: 0, shieldTimer: 0, starTimer: 0, magnetTimer: 0, coins: 0, coinSeq: 0,
    collisionSeq: 0, lastCollisionKind: null,
    heldItem: null, rouletteTimer: 0, pendingItem: null, rouletteSeq: 0, boxSmashSeq: 0, itemLockSeq: 0,
    nextItem: null, nextRouletteTimer: 0, nextPendingItem: null, nextRouletteSeq: 0, nextItemLockSeq: 0,
    itemBoxes: createInitialItemBoxes(track.itemBoxSlots), coinStates: createInitialCoins(track.coinSlots),
    bananas: createBananaPool(), oilBombs: createOilBombPool(),
    shells: createShellPool(), blueShell: createBlueShellState(),
    drafting: false, eventBanner: null, eventBannerTimer: 0,
    prevDriftHeld: false, prevUseItem: false,
    arcDist: isTimeTrial ? len - 4.0 : len - 14.6, lateral: isTimeTrial ? 0 : 2.5,
    lastSegIdx: p.segIdx, maxCheckpoint: 0, lastStepMs: 0, rivals,
  };
}

/** Activates the player's currently held Power Item (any of the 9 items). */
export function activatePlayerKartItem(state: KartRaceState): boolean {
  const chassis = getKartChassisSpec(state.kartId);
  const track = getKartTrackSpec(state.trackId);
  return activateKartPowerItem(state, chassis.boostMult, track.loop.totalLength);
}

/** Zero-GC GP kart physics: O(1) hinted projection, 1.5–1.85 km circuits, sweepers, air rings & pulse hazards. */
export function stepKartRace(state: KartRaceState, input: KartRaceInput, rawDt: number, nowMs: number): void {
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  state.lastStepMs = nowMs;
  const track = getKartTrackSpec(state.trackId);
  const chassis = getKartChassisSpec(state.kartId);
  const loop = track.loop;
  const len = loop.totalLength;
  if (state.eventBannerTimer > 0) {
    state.eventBannerTimer = Math.max(0, state.eventBannerTimer - dt);
    if (state.eventBannerTimer <= 0) state.eventBanner = null;
  }

  if (state.status === "countdown") {
    state.countdownSec = Math.max(0, state.countdownSec - dt);
    state.bodyPitch = input.throttle > 0.2 ? -0.026 - Math.sin(nowMs * 0.04) * 0.01 : 0;
    if (state.countdownSec <= 0) {
      state.status = "racing";
      state.launchGraceTimer = 0.95;
      if (input.throttle > 0.45) {
        state.boostTimer = 1.1; state.boostPeakKph = 114; state.speedKph = 66;
        triggerBanner(state, "BOOST START!", 1.2);
      }
    }
    return;
  }

  const isSpinLocked = state.spinOutTimer > 0 || state.crashSpinTimer > 0;
  const throttle = state.status === "finished" ? 0 : Math.max(0, Math.min(1, input.throttle));
  const brake = state.status === "finished" ? 0.65 : Math.max(0, Math.min(1, input.brake));
  const driftHeld = state.status === "racing" && !isSpinLocked && input.drift > 0.25;
  const rawSteer = state.status === "finished" || isSpinLocked ? 0 : Math.max(-1, Math.min(1, input.steer));
  if (state.status === "racing") { state.lapSec += dt; state.totalRaceSec += dt; }

  // Tick cooldowns, timers & Primary/Reserve Item Roulettes
  if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);
  if (state.padCooldown > 0) state.padCooldown = Math.max(0, state.padCooldown - dt);
  if (state.oilCooldown > 0) state.oilCooldown = Math.max(0, state.oilCooldown - dt);
  if (state.rampCooldown > 0) state.rampCooldown = Math.max(0, state.rampCooldown - dt);
  if (state.sweeperCooldown > 0) state.sweeperCooldown = Math.max(0, state.sweeperCooldown - dt);
  if (state.airRingCooldown > 0) state.airRingCooldown = Math.max(0, state.airRingCooldown - dt);
  if (state.pulseCooldown > 0) state.pulseCooldown = Math.max(0, state.pulseCooldown - dt);
  if (state.crusherCooldown > 0) state.crusherCooldown = Math.max(0, state.crusherCooldown - dt);
  if (state.wallHitCooldown > 0) state.wallHitCooldown = Math.max(0, state.wallHitCooldown - dt);
  if (state.bumpCooldown > 0) state.bumpCooldown = Math.max(0, state.bumpCooldown - dt);
  if (state.launchGraceTimer > 0) state.launchGraceTimer = Math.max(0, state.launchGraceTimer - dt);
  if (state.itemPickupCooldown > 0) state.itemPickupCooldown = Math.max(0, state.itemPickupCooldown - dt);
  if (state.shieldTimer > 0) state.shieldTimer = Math.max(0, state.shieldTimer - dt);
  if (state.starTimer > 0) state.starTimer = Math.max(0, state.starTimer - dt);
  if (state.magnetTimer > 0) state.magnetTimer = Math.max(0, state.magnetTimer - dt);
  if (state.trickTimer > 0) state.trickTimer = Math.max(0, state.trickTimer - dt);
  if (state.spinOutTimer > 0) state.spinOutTimer = Math.max(0, state.spinOutTimer - dt);
  if (state.crashSpinTimer > 0) state.crashSpinTimer = Math.max(0, state.crashSpinTimer - dt);
  if (state.dizzyTimer > 0) state.dizzyTimer = Math.max(0, state.dizzyTimer - dt);
  if (state.rouletteTimer > 0) {
    state.rouletteTimer = Math.max(0, state.rouletteTimer - dt);
    if (state.rouletteTimer <= 0 && state.pendingItem) {
      state.heldItem = state.pendingItem; state.pendingItem = null; state.itemLockSeq += 1;
    }
  }
  if (state.nextRouletteTimer > 0) {
    state.nextRouletteTimer = Math.max(0, state.nextRouletteTimer - dt);
    if (state.nextRouletteTimer <= 0 && state.nextPendingItem) {
      state.nextItem = state.nextPendingItem; state.nextPendingItem = null; state.nextItemLockSeq += 1;
    }
  }
  const useHeld = Boolean(input.useItem);
  if (useHeld && !state.prevUseItem) activatePlayerKartItem(state);
  state.prevUseItem = useHeld;

  if (isSpinLocked) {
    state.smoothedSteer = 0;
  } else {
    const steerLerp = Math.abs(rawSteer) > Math.abs(state.smoothedSteer) ? 9.5 : 13.5;
    state.smoothedSteer += (rawSteer - state.smoothedSteer) * Math.min(1, dt * steerLerp);
    if (Math.abs(state.smoothedSteer) < 0.01 && rawSteer === 0) state.smoothedSteer = 0;
  }
  if (state.hopT > 0) {
    state.hopT = Math.max(0, state.hopT - dt * 4.8);
    state.hopY = Math.sin(state.hopT * Math.PI) * 0.14;
  } else state.hopY = 0;

  if (state.airY > 0 || state.airVy > 0) {
    // Mid-air Stunt Trick: tap Drift while airborne >= 0.32m to perform a 360° barrel roll for a landing turbo!
    if (state.airY >= 0.32 && !state.trickActive && driftHeld && !state.prevDriftHeld) {
      state.trickActive = true;
      state.trickTimer = 0.56;
      state.trickSeq += 1;
      triggerBanner(state, "JUMP TRICK!", 0.85);
    }
    state.airY += state.airVy * dt;
    state.airVy -= 18.5 * dt;
    if (state.airY <= 0) {
      state.airY = 0; state.airVy = 0;
      const didTrick = state.trickActive;
      state.trickActive = false;
      state.trickTimer = 0;
      state.boostTimer = Math.max(state.boostTimer, (didTrick ? 1.55 : 0.95) * chassis.boostMult);
      state.boostPeakKph = Math.max(state.boostPeakKph, didTrick ? 134 : 120);
      if (didTrick) {
        state.speedKph = Math.max(state.speedKph, 126);
        triggerBanner(state, "TRICK BOOST!", 1.05);
      } else if (state.eventBanner !== "AERIAL RING BOOST!") {
        triggerBanner(state, "AIR BOOST!", 0.95);
      }
    }
  }

  // Hop-Into-Drift & 3-Stage Mini-Turbo
  if (driftHeld && state.airY <= 0.05 && (state.speedKph > 30 || (state.isDrifting && state.speedKph > 18))) {
    if (!state.isDrifting && Math.abs(rawSteer) > 0.16) {
      state.isDrifting = true; state.driftDir = rawSteer > 0 ? 1 : -1;
      state.hopT = 0.85; state.hopY = Math.sin(state.hopT * Math.PI) * 0.14;
    }
    if (state.isDrifting) {
      state.driftBlend = Math.min(1, state.driftBlend + dt * 6.5);
      const sameDir = rawSteer * state.driftDir > 0.15 ? 1.2 : 0.78;
      state.driftCharge = Math.min(1, state.driftCharge + dt * 0.72 * sameDir * chassis.driftMult);
      state.turboStage = state.driftCharge >= 0.99 ? 3 : state.driftCharge >= 0.75 ? 2 : state.driftCharge >= 0.42 ? 1 : 0;
    }
  } else {
    if (!driftHeld && !isSpinLocked && state.prevDriftHeld && state.isDrifting && state.turboStage > 0) {
      const stg = state.turboStage;
      state.boostTimer = Math.max(state.boostTimer, (stg === 3 ? 2.0 : stg === 2 ? 1.45 : 1.0) * chassis.boostMult);
      state.boostPeakKph = Math.max(state.boostPeakKph, stg === 3 ? 134 : stg === 2 ? 120 : 108);
      state.speedKph = Math.min(state.boostPeakKph, Math.max(state.speedKph + stg * 8 + 8, state.boostPeakKph - 8));
      if (stg === 3) triggerBanner(state, "ULTRA TURBO!", 1.1);
      else if (stg === 2) triggerBanner(state, "SUPER TURBO!", 0.95);
    }
    state.isDrifting = false; state.driftDir = 0; state.driftCharge = 0; state.turboStage = 0;
    state.driftBlend = Math.max(0, state.driftBlend - dt * 8.0);
  }
  state.prevDriftHeld = driftHeld;

  // Item Boxes (5 rows x 3 spaced 3.85m), Boost Pads & Track Obstacles / Sweepers / Air Rings / Pulse Hazards
  for (let i = 0; i < state.itemBoxes.length; i += 1) {
    const box = state.itemBoxes[i]!;
    if (box.respawnTimer > 0) box.respawnTimer = Math.max(0, box.respawnTimer - dt);
  }
  if (state.status === "racing" && state.itemPickupCooldown <= 0) {
    for (let i = 0; i < state.itemBoxes.length; i += 1) {
      const box = state.itemBoxes[i]!;
      if (box.respawnTimer > 0) continue;
      if ((state.x - box.x) ** 2 + (state.z - box.z) ** 2 <= 1.45 * 1.45) {
        box.respawnTimer = 5.0;
        state.boxSmashSeq += 1;
        state.itemPickupCooldown = 0.32;
        if (!state.heldItem && state.rouletteTimer <= 0) {
          state.rouletteTimer = KART_ROULETTE_DURATION_SEC;
          state.pendingItem = rollKartItemForPosition(state.position, nowMs * 0.01 + box.id * 17);
          state.rouletteSeq += 1;
        } else if (!state.nextItem && state.nextRouletteTimer <= 0) {
          state.nextRouletteTimer = KART_ROULETTE_DURATION_SEC;
          state.nextPendingItem = rollKartItemForPosition(state.position, nowMs * 0.01 + box.id * 31 + 7);
          state.nextRouletteSeq += 1;
        } else if (state.eventBannerTimer <= 0 || state.eventBanner === "ITEMS FULL!") {
          triggerBanner(state, "ITEMS FULL!", 0.7);
        }
        break;
      }
    }
  }
  if (state.status === "racing" && state.padCooldown <= 0 && state.airY <= 0.05) {
    for (let p = 0; p < track.boostPads.length; p += 1) {
      const pad = track.boostPads[p]!;
      if ((state.x - pad.x) ** 2 + (state.z - pad.z) ** 2 <= 3.0 * 3.0) {
        state.boostTimer = Math.max(state.boostTimer, 1.25);
        state.boostPeakKph = Math.max(state.boostPeakKph, 126);
        state.speedKph = Math.max(state.speedKph, 114);
        state.padCooldown = 1.5;
        triggerBanner(state, "BOOST PAD!", 0.95);
        break;
      }
    }
  }
  if (state.status === "racing") {
    stepKartCoins(state, dt);
    const inv = state.shieldTimer > 0 || state.starTimer > 0;
    const obs = resolveKartTrackObstacles(
      track, state.x, state.z, state.airY, inv, state.boostTimer > 0 || state.starTimer > 0, _obstacles, state.totalRaceSec,
    );
    applyPlayerTrackObstacleHits(state, track, obs, isSpinLocked);
  }

  // Speed, Coins (+1.5 kph each), Magnet (+9 kph), Chassis Stats & Star Overdrive dynamics
  const boostActive = state.boostTimer > 0 || state.starTimer > 0;
  const coinBonus = state.coins * 1.5;
  const draftBonus = (state.drafting && !state.offTrack ? 11 : 0) + (state.magnetTimer > 0 ? 9 : 0);
  const baseCap = BASE_MAX_KPH + chassis.topSpeedDeltaKph + coinBonus;
  const offroadCap = state.starTimer > 0
    ? baseCap + 20
    : (state.inGravel ? GRAVEL_MAX_KPH : GRASS_MAX_KPH) * chassis.offroadMult;
  const maxKph = isSpinLocked ? 18
    : boostActive ? Math.max(state.boostPeakKph, state.starTimer > 0 ? 132 : 0) + coinBonus * 0.5
      : state.offTrack ? offroadCap
        : (state.isDrifting ? baseCap - 3 : baseCap) + draftBonus;

  const prevSpd = state.speedKph;
  if (boostActive && !isSpinLocked) {
    state.speedKph += (maxKph - state.speedKph) * Math.min(1, dt * 6.8);
  } else if (throttle > 0.05 && !isSpinLocked) {
    const accel = (state.inGravel ? 17 : state.offTrack ? 24 : 48) * chassis.accelMult;
    const decelOverCap = state.inGravel && state.starTimer <= 0 ? 58 : 34;
    state.speedKph = state.speedKph < maxKph ? Math.min(maxKph, state.speedKph + accel * throttle * dt) : Math.max(maxKph, state.speedKph - decelOverCap * dt);
  } else if (brake > 0.05 && !isSpinLocked) {
    state.speedKph = state.speedKph > 1 ? Math.max(0, state.speedKph - 78 * brake * dt) : Math.max(-24, state.speedKph - 26 * brake * dt);
  } else {
    const drag = isSpinLocked ? 58 : state.inGravel ? 44 : state.offTrack ? 30 : 16;
    if (state.speedKph > 0) state.speedKph = Math.max(0, state.speedKph - drag * dt);
    else if (state.speedKph < 0) state.speedKph = Math.min(0, state.speedKph + drag * dt);
  }

  const speedNorm = Math.min(1, Math.abs(state.speedKph) / 34);
  if (state.isDrifting && state.driftDir !== 0) {
    const steerAlign = state.smoothedSteer * state.driftDir;
    const mod = Math.max(0.22, Math.min(1.16, 0.56 + 0.56 * steerAlign));
    const brakeBite = brake > 0.2 ? 1.14 : 1.0;
    state.yaw += state.driftDir * (1.02 * state.driftBlend) * mod * brakeBite * dt;
    state.visualSlip += (state.driftDir * (0.24 + 0.07 * Math.max(0, steerAlign)) - state.visualSlip) * Math.min(1, dt * 7.5);
  } else {
    const highSpeedUndersteer = Math.max(0.68, 1 - Math.max(0, state.speedKph - 62) * 0.008);
    state.yaw += state.smoothedSteer * 1.62 * highSpeedUndersteer * (state.inGravel ? 0.74 : 1) * speedNorm * (state.speedKph >= -0.1 ? 1 : -1) * dt;
    state.visualSlip += (0 - state.visualSlip) * Math.min(1, dt * 8.5);
  }

  const targetRoll = -(state.isDrifting ? state.driftDir * 0.12 : state.smoothedSteer * 0.1 * speedNorm);
  const targetPitch = state.airY > 0.05 ? -Math.min(0.22, state.airVy * 0.028) : boostActive ? -0.065 : brake > 0.2 && state.speedKph > 15 ? 0.058 : (prevSpd < state.speedKph - 0.15 ? -0.022 : 0);
  state.bodyRoll += (targetRoll - state.bodyRoll) * Math.min(1, dt * 9);
  state.bodyPitch += (targetPitch - state.bodyPitch) * Math.min(1, dt * 9);

  const moveM = state.speedKph * KPH_TO_MPS * dt;
  state.x += Math.sin(state.yaw) * moveM;
  state.z += Math.cos(state.yaw) * moveM;
  state.wheelSpin += moveM / 0.185;

  projectOntoGpLoopInto(loop, state.x, state.z, _proj, state.lastSegIdx);
  state.lastSegIdx = _proj.segIndex ?? -1;
  const absLat = Math.abs(_proj.lateral);
  state.offTrack = absLat > track.trackHalfWidth;
  state.inGravel = state.offTrack && isInsideRunoffTraps(track.gravelTraps, state.x, state.z);
  resolvePlayerWallCollision(state, track, _proj, throttle, dt);
  if (absLat > track.wallHalfWidth) {
    projectOntoGpLoopInto(loop, state.x, state.z, _proj, state.lastSegIdx);
    state.lastSegIdx = _proj.segIndex ?? -1;
    state.offTrack = Math.abs(_proj.lateral) > track.trackHalfWidth;
    state.inGravel = state.offTrack && isInsideRunoffTraps(track.gravelTraps, state.x, state.z);
  }
  state.lateral = _proj.lateral;

  const dotFwd = Math.sin(state.yaw) * Math.sin(_proj.segYaw) + Math.cos(state.yaw) * Math.cos(_proj.segYaw);
  state.wrongWay = state.status === "racing" && state.speedKph > 8 && dotFwd < -0.35;

  const prevArc = state.arcDist;
  state.arcDist = _proj.dist;
  if (state.status === "racing") {
    if (state.maxCheckpoint === 0 && state.arcDist > len * 0.3 && state.arcDist < len * 0.65) state.maxCheckpoint = 1;
    else if (state.maxCheckpoint === 1 && state.arcDist > len * 0.65) state.maxCheckpoint = 2;
    else if (state.maxCheckpoint === 2 && prevArc > len * 0.8 && state.arcDist < len * 0.2) {
      const isNewBest = state.bestLapSec === null || state.lapSec < state.bestLapSec;
      if (isNewBest) state.bestLapSec = state.lapSec;
      state.lapSec = 0; state.maxCheckpoint = 0;
      if (state.lap < state.totalLaps) {
        state.lap += 1;
        triggerBanner(state, state.lap === 3 ? "FINAL LAP!" : isNewBest ? "BEST LAP!" : `LAP ${state.lap}`, 1.35);
      } else state.status = "finished";
    }
  }

  const pArc = state.maxCheckpoint === 0 && state.arcDist > len * 0.75 ? state.arcDist - len : state.arcDist;
  const playerProg = (state.lap - 1) * len + pArc;
  let ahead = 0;
  let draftFound = false;
  const fwdX = Math.sin(state.yaw); const fwdZ = Math.cos(state.yaw);

  for (let i = 0; i < state.rivals.length; i += 1) {
    const rv = state.rivals[i]!;
    stepRivalKart(rv, track, playerProg, state.difficulty, state.itemBoxes, state.bananas, state.shells, dt, state.totalRaceSec, state.oilBombs);
    if (resolvePlayerRivalBump(state, rv, KART_RADIUS * 2)) {
      projectOntoGpLoopInto(loop, state.x, state.z, _proj, state.lastSegIdx);
      state.lastSegIdx = _proj.segIndex ?? -1;
      if (Math.abs(_proj.lateral) > track.wallHalfWidth) {
        clampPlayerInsideTrackWall(state, track, _proj);
        projectOntoGpLoopInto(loop, state.x, state.z, _proj, state.lastSegIdx);
        state.lastSegIdx = _proj.segIndex ?? -1;
      }
      state.lateral = _proj.lateral;
    }
    const relX = rv.x - state.x; const relZ = rv.z - state.z;
    const aheadDist = relX * fwdX + relZ * fwdZ;
    const sideDist = Math.abs(relX * fwdZ - relZ * fwdX);
    if (aheadDist > 2.4 && aheadDist < 12.0 && sideDist < 1.65 && state.speedKph > 48) draftFound = true;
    const rArc = !rv.passedMid && rv.arcDist > len * 0.75 ? rv.arcDist - len : rv.arcDist;
    const rProg = (rv.lap - 1) * len + rArc;
    if (rv.finished && (state.status !== "finished" || rv.finishSec < state.totalRaceSec)) ahead += 1;
    else if (!rv.finished && state.status !== "finished" && rProg > playerProg) ahead += 1;
  }

  const racerTargets = _hazardTargets.populate(state, state.lateral, state.arcDist, state.rivals);
  try {
    stepKartBananaHazards(state.bananas, racerTargets, dt);
    stepKartOilBombHazards(state.oilBombs, racerTargets, dt);
    stepKartShellProjectiles(state.shells, loop, racerTargets, dt);
    if (stepKartBlueShell(state.blueShell, loop, racerTargets, dt)) {
      triggerBanner(state, "BLUE SHELL BLAST!", 1.25);
    }
  } finally {
    _hazardTargets.clearRefs();
  }

  state.drafting = draftFound;
  state.position = (ahead + 1) as 1 | 2 | 3 | 4;
}
