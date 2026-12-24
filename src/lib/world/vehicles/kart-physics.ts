import {
  applyPlayerTrackObstacleHits,
  getEffectiveWallHalfWidth,
  resolvePlayerWallCollision,
} from "@/lib/world/vehicles/kart-collisions";
import {
  stepSlopeAndApexCraft,
  stepWrongWayAndStuckRescue,
  tryParryIncomingThreat,
  updateIncomingThreatAndParryWindow,
} from "@/lib/world/vehicles/kart-gameplay-craft";
import {
  isInsideRunoffTraps,
  projectOntoGpLoopInto,
  sampleGpLoop,
  type GpLoopSample,
  type GpProjectionOut,
  type PrecomputedGpLoop,
} from "@/lib/world/vehicles/kart-gp-layout";
import {
  stepKartNonLinearFeatures,
  type GpSurfaceZoneKind,
  type KartCrateState,
} from "@/lib/world/vehicles/kart-gp-nonlinear";
import { getKartTrackSpec, type KartTrackId } from "@/lib/world/vehicles/kart-gp-tracks";
import {
  stepKartBananaHazards,
  stepKartBlueShell,
  stepKartFakeBoxes,
  stepKartFireworks,
  stepKartOilBombHazards,
  stepKartShellProjectiles,
  stepKartSpringTraps,
  type KartBananaHazard,
  type KartBlueShellProjectile,
  type KartCoinState,
  type KartCollisionKind,
  type KartFakeBoxHazard,
  type KartFireworkProjectile,
  type KartIncomingThreat,
  type KartItemBoxState,
  type KartItemKind,
  type KartOilBombHazard,
  type KartShellProjectile,
  type KartSpringTrapHazard,
  type KartVfxEventKind,
} from "@/lib/world/vehicles/kart-items";
import {
  activateKartPowerItem,
  activateKartSignatureAbility,
  createKartHazardTargetBuffer,
  stepKartCoins,
} from "@/lib/world/vehicles/kart-powerups";
import {
  createKartRaceStateImpl,
  stepAllRivalsAndBumps,
  stepKartBoxesAndPads,
  tickKartRaceTimers,
} from "@/lib/world/vehicles/kart-race-init";
import {
  resolveKartTrackObstacles,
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
  type KartStandingEntry,
} from "@/lib/world/vehicles/kart-snapshot";
export type KartRaceStatus = "countdown" | "racing" | "finished";
export type KartTurboStage = 0 | 1 | 2 | 3;
export type KartRaceMode = "gp" | "time-trial";

export interface KartRaceConfig { mode?: KartRaceMode; difficulty?: KartRaceDifficulty; trackId?: KartTrackId; kartId?: KartChassisId; }
export interface KartRaceInput { throttle: number; brake: number; drift: number; steer: number; useItem?: boolean; useAbility?: boolean; }

export interface KartRaceState {
  trackId: KartTrackId; kartId: KartChassisId; mode: KartRaceMode; difficulty: KartRaceDifficulty;
  heavyBumper: boolean;
  status: KartRaceStatus; countdownSec: number; lap: number; totalLaps: 3;
  lapSec: number; totalRaceSec: number; simTimeSec: number; bestLapSec: number | null; lastLapDeltaSec: number | null;
  position: 1 | 2 | 3 | 4 | 5 | 6; wrongWay: boolean; offTrack: boolean; inGravel: boolean;
  x: number; elevationY: number; slope: number; roadHalfWidth: number;
  z: number; yaw: number; visualSlip: number; speedKph: number;
  smoothedSteer: number; wheelSpin: number; hopT: number; hopY: number;
  airY: number; airVy: number; bodyRoll: number; bodyPitch: number;
  trickActive: boolean; trickTimer: number; trickSeq: number;
  isDrifting: boolean; driftDir: -1 | 0 | 1; driftBlend: number; driftCharge: number;
  turboStage: KartTurboStage; boostTimer: number; boostPeakKph: number;
  padCooldown: number; oilCooldown: number; rampCooldown: number;
  sweeperCooldown: number; airRingCooldown: number; pulseCooldown: number; laserCooldown: number; slalomCooldown: number;
  crusherCooldown: number; springPadCooldown: number; cannonCooldown: number;
  wallHitCooldown: number; bumpCooldown: number; launchGraceTimer: number; itemPickupCooldown: number;
  parryWindowTimer: number; parryCooldown: number; stuckTimer: number; apexHoldSec: number;
  activeSurfaceZone: GpSurfaceZoneKind | null; inShortcut: boolean; crateStates: KartCrateState[];
  spinOutTimer: number; spinOutDuration: number; spinOutDir: -1 | 1;
  crashSpinTimer: number; crashSpinDuration: number; crashSpinDir: -1 | 1;
  dizzyTimer: number; invulnTimer: number; shieldTimer: number; starTimer: number;
  megaTimer: number; cloakTimer: number;
  magnetTimer: number; hyperJetTimer: number; inkTimer: number; freezeTimer: number;
  vfxEventSeq: number; vfxEventKind: KartVfxEventKind;
  crateSmashSeq: number; crateSmashX: number; crateSmashY: number; crateSmashZ: number;
  abilityCharge: number; abilityActiveTimer: number; abilitySeq: number;
  tripleNitroCharges: number; globalChaosCooldown: number; incomingThreat: KartIncomingThreat;
  coins: number; coinSeq: number;
  collisionSeq: number; lastCollisionKind: KartCollisionKind | null;
  heldItem: KartItemKind | null; rouletteTimer: number; pendingItem: KartItemKind | null;
  rouletteSeq: number; boxSmashSeq: number; itemLockSeq: number;
  nextItem: KartItemKind | null; nextRouletteTimer: number; nextPendingItem: KartItemKind | null;
  nextRouletteSeq: number; nextItemLockSeq: number;
  itemBoxes: KartItemBoxState[]; coinStates: KartCoinState[];
  bananas: KartBananaHazard[]; oilBombs: KartOilBombHazard[];
  springTraps: KartSpringTrapHazard[]; fakeBoxes: KartFakeBoxHazard[];
  fireworks: KartFireworkProjectile[]; shells: KartShellProjectile[]; blueShell: KartBlueShellProjectile;
  drafting: boolean; draftHoldSec: number; launchHoldSec: number; comboCount: number; comboTimer: number;
  eventBanner: string | null; eventBannerTimer: number;
  prevDriftHeld: boolean; prevUseItem: boolean; prevUseAbility: boolean; arcDist: number; lateral: number;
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
const _hazardTargets = createKartHazardTargetBuffer(6);

function triggerBanner(state: KartRaceState, text: string, duration = 1.3): void {
  state.eventBanner = text;
  state.eventBannerTimer = duration;
}

/** Creates a fresh 3-lap Grand Prix (6-kart grid) or Time Trial (solo) race state on any of the 8 tracks. */
export function createKartRaceState(config: KartRaceConfig = {}): KartRaceState {
  return createKartRaceStateImpl(config);
}

/** Activates the player's currently held Power Item (any of the 25 items). */
export function activatePlayerKartItem(state: KartRaceState): boolean {
  const chassis = getKartChassisSpec(state.kartId);
  const track = getKartTrackSpec(state.trackId);
  return activateKartPowerItem(state, chassis.boostMult, track.loop, track.nonLinear.splitIslands);
}

/** Triggers the active chassis's Beach Buggy-style Signature Superpower (`Q`). */
export function activatePlayerKartAbility(state: KartRaceState): boolean {
  const chassis = getKartChassisSpec(state.kartId);
  const track = getKartTrackSpec(state.trackId);
  return activateKartSignatureAbility(state, chassis, track.loop, track.nonLinear.splitIslands);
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
    if (input.throttle > 0.45) state.launchHoldSec += dt;
    else state.launchHoldSec = Math.max(0, state.launchHoldSec - dt * 2);
    state.bodyPitch = input.throttle > 0.2 ? -0.026 - Math.sin(nowMs * 0.04) * 0.01 : 0;
    if (state.countdownSec <= 0) {
      state.status = "racing";
      state.launchGraceTimer = 0.95;
      if (input.throttle > 0.45) {
        const perfect = state.launchHoldSec >= 0.15 && state.launchHoldSec <= 1.15;
        state.boostTimer = perfect ? 1.55 : 1.1;
        state.boostPeakKph = perfect ? 132 : 116;
        state.speedKph = perfect ? 78 : 66;
        if (perfect) state.abilityCharge = Math.min(1, state.abilityCharge + 0.18);
        triggerBanner(state, perfect ? "PERFECT START!" : "BOOST START!", 1.25);
      }
    }
    return;
  }

  const isSpinLocked = state.spinOutTimer > 0 || state.crashSpinTimer > 0;
  const isFinished = state.status === "finished";
  const throttle = isFinished ? 0 : Math.max(0, Math.min(1, input.throttle));
  const brake = isFinished ? 0 : Math.max(0, Math.min(1, input.brake));
  const driftHeld = state.status === "racing" && !isSpinLocked && input.drift > 0.25;
  const rawSteer = isFinished || isSpinLocked ? 0 : Math.max(-1, Math.min(1, input.steer));
  state.simTimeSec += dt;
  if (state.status === "racing") { state.lapSec += dt; state.totalRaceSec += dt; }

  // Tick cooldowns, timers & Primary/Reserve Item Roulettes
  tickKartRaceTimers(state, dt);
  if (state.rouletteTimer > 0) {
    state.rouletteTimer = Math.max(0, state.rouletteTimer - dt);
    if (state.rouletteTimer <= 0 && state.pendingItem) {
      state.heldItem = state.pendingItem;
      state.tripleNitroCharges = state.pendingItem === "triple-nitro" ? 3 : 0;
      state.pendingItem = null; state.itemLockSeq += 1;
    }
  }
  if (state.nextRouletteTimer > 0) {
    state.nextRouletteTimer = Math.max(0, state.nextRouletteTimer - dt);
    if (state.nextRouletteTimer <= 0 && state.nextPendingItem) {
      state.nextItem = state.nextPendingItem; state.nextPendingItem = null; state.nextItemLockSeq += 1;
    }
  }
  if (state.status === "racing") {
    const comboBonus = state.comboCount > 0 ? 1 + state.comboCount * 0.12 : 1;
    state.abilityCharge = Math.min(1, state.abilityCharge + dt * (state.isDrifting ? 0.085 : 0.042) * comboBonus);
    if (state.comboTimer > 0) { state.comboTimer = Math.max(0, state.comboTimer - dt); if (state.comboTimer <= 0) state.comboCount = 0; }
  }
  const useHeld = Boolean(input.useItem);
  if (useHeld && !state.prevUseItem) {
    if (!tryParryIncomingThreat(state)) activatePlayerKartItem(state);
  }
  state.prevUseItem = useHeld;
  const abHeld = Boolean(input.useAbility);
  if (abHeld && !state.prevUseAbility) activatePlayerKartAbility(state);
  state.prevUseAbility = abHeld;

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
      state.abilityCharge = Math.min(1, state.abilityCharge + 0.14);
      triggerBanner(state, "JUMP TRICK!", 0.85);
    }
    state.airY += state.airVy * dt;
    const airGravity = brake > 0.35 && state.airY > 0.35 ? 34.0 : (state.kartId === "hover-glider" && state.abilityActiveTimer > 0 ? 6.8 : 18.5);
    state.airVy -= airGravity * dt;
    if (state.airY <= 0) {
      state.airY = 0; state.airVy = 0;
      const didTrick = state.trickActive;
      state.trickActive = false;
      state.trickTimer = 0;
      if (didTrick) { state.comboCount = Math.min(5, state.comboCount + 1); state.comboTimer = 4.2; }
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
      const surfaceDriftBonus = state.activeSurfaceZone === "cobble-rumble" ? 1.18 : state.activeSurfaceZone === "ice-wet" ? 1.22 : 1.0;
      const driftAbilityMult = state.kartId === "drift-gt" && state.abilityActiveTimer > 0 ? 2.0 : 1.0;
      state.driftCharge = Math.min(1, state.driftCharge + dt * 0.72 * sameDir * chassis.driftMult * surfaceDriftBonus * driftAbilityMult);
      state.turboStage = state.driftCharge >= 0.99 ? 3 : state.driftCharge >= 0.75 ? 2 : state.driftCharge >= 0.42 ? 1 : 0;
    }
  } else {
    if (!driftHeld && !isSpinLocked && state.prevDriftHeld && state.isDrifting && state.turboStage > 0) {
      const stg = state.turboStage;
      state.comboCount = Math.min(5, state.comboCount + 1); state.comboTimer = 4.2;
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

  // Item Boxes (5 rows x 3), Boost Pads, Non-Linear Adventure Features & Track Obstacles
  stepKartBoxesAndPads(state, track, dt, nowMs);
  stepKartNonLinearFeatures(state, track.nonLinear, chassis.jumpMult, dt);
  const simClockSec = Math.max(state.totalRaceSec, state.simTimeSec);
  if (state.status === "racing") {
    stepKartCoins(state, dt);
    const inv = state.shieldTimer > 0 || state.starTimer > 0;
    const obs = resolveKartTrackObstacles(
      track, state.x, state.z, state.airY, inv, state.boostTimer > 0 || state.starTimer > 0, _obstacles, simClockSec,
    );
    const prevAirVy = state.airVy;
    applyPlayerTrackObstacleHits(state, track, obs, isSpinLocked);
    if (obs.hitRamp && state.airVy > prevAirVy) state.airVy *= chassis.jumpMult;
  }

  // Speed, Coins (+1.5 kph), Magnet (+9 kph), Tailwind (+18 kph), Shortcuts & Amplified Car Handling
  const boostActive = state.boostTimer > 0 || state.starTimer > 0 || state.hyperJetTimer > 0;
  if (boostActive && state.inkTimer > 0) state.inkTimer = 0;
  const coinBonus = state.coins * 1.5 + state.comboCount * 1.4;
  const slopeKphDelta = stepSlopeAndApexCraft(state, loop, dt);
  const finalLapScale = state.lap >= 3 ? 1.05 : 1;
  const windBonus =
    state.activeSurfaceZone === "wind" ? 18
      : state.activeSurfaceZone === "neon-hyper" ? 20
        : state.activeSurfaceZone === "magma-vent" ? (state.lap >= 3 ? 22 : 14) : 0;
  const draftBonus = (state.drafting && !state.offTrack ? 11 : 0) + (state.magnetTimer > 0 ? 9 : 0) + windBonus;
  const baseCap = (BASE_MAX_KPH + chassis.topSpeedDeltaKph + coinBonus + slopeKphDelta) * finalLapScale;
  const offroadImmune = state.starTimer > 0 || state.hyperJetTimer > 0 || state.inShortcut || ((state.kartId === "baja-buggy" || state.kartId === "rally-evo") && state.abilityActiveTimer > 0);
  const offroadCap = offroadImmune
    ? baseCap + (state.inShortcut ? 12 : 18)
    : (state.inGravel ? GRAVEL_MAX_KPH : GRASS_MAX_KPH) * chassis.offroadMult;
  const splashScale = state.activeSurfaceZone === "splash" && !boostActive && state.kartId !== "baja-buggy" && state.kartId !== "rally-evo" ? 0.86 : 1;
  const freezeScale = state.freezeTimer > 0 && !boostActive ? 0.72 : 1;
  const maxKph = isSpinLocked ? 18
    : state.hyperJetTimer > 0 ? 160
      : boostActive ? Math.max(state.boostPeakKph, state.starTimer > 0 ? 134 : 0) + coinBonus * 0.5 + windBonus * 0.5
        : state.offTrack ? offroadCap
          : ((state.isDrifting ? baseCap - 3 : baseCap) + draftBonus) * freezeScale * splashScale;

  const prevSpd = state.speedKph;
  if (boostActive && !isSpinLocked) {
    state.speedKph += (maxKph - state.speedKph) * Math.min(1, dt * 6.8);
  } else if (throttle > 0.05 && !isSpinLocked) {
    const accel = (state.inGravel ? 17 : state.offTrack ? 24 : 48) * chassis.accelMult * (state.kartId === "rally-evo" && state.abilityActiveTimer > 0 ? 1.4 : 1);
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
  const iceSlip = state.activeSurfaceZone === "ice-wet" ? 1.32 : state.activeSurfaceZone === "sand-drift" ? 1.18 : 1.0;
  if (state.isDrifting && state.driftDir !== 0) {
    const steerAlign = state.smoothedSteer * state.driftDir;
    const mod = Math.max(0.22, Math.min(1.16, 0.56 + 0.56 * steerAlign));
    const brakeBite = brake > 0.2 ? 1.14 : 1.0;
    state.yaw += state.driftDir * (1.02 * chassis.steerMult * state.driftBlend) * mod * brakeBite * dt;
    state.visualSlip += (state.driftDir * (0.24 + 0.07 * Math.max(0, steerAlign)) * chassis.driftSlipMult * iceSlip - state.visualSlip) * Math.min(1, dt * 7.5);
  } else {
    const highSpeedUndersteer = state.kartId === "apex-f1" && state.abilityActiveTimer > 0 ? 1.22 : Math.max(0.68, 1 - Math.max(0, state.speedKph - 62) * 0.008);
    state.yaw += state.smoothedSteer * 1.62 * chassis.steerMult * highSpeedUndersteer * (state.inGravel ? 0.74 : 1) * speedNorm * (state.speedKph >= -0.1 ? 1 : -1) * dt;
    state.visualSlip += (0 - state.visualSlip) * Math.min(1, dt * (state.activeSurfaceZone === "ice-wet" ? 4.2 : 8.5));
  }

  const targetRoll = -(state.isDrifting ? state.driftDir * 0.12 : state.smoothedSteer * 0.1 * speedNorm);
  const targetPitch = state.airY > 0.05 ? -Math.min(0.22, state.airVy * 0.028) : boostActive ? -0.065 : brake > 0.2 && state.speedKph > 15 ? 0.058 : (prevSpd < state.speedKph - 0.15 ? -0.022 : 0);
  state.bodyRoll += (targetRoll - state.bodyRoll) * Math.min(1, dt * 9);
  state.bodyPitch += (targetPitch - state.bodyPitch) * Math.min(1, dt * 9);

  const moveM = state.speedKph * KPH_TO_MPS * dt;
  if (isFinished) {
    // Smooth victory-lap cruise autopilot along the spline for the Winner Montage!
    const targetCruise = state.position === 1 ? 74 : 58;
    state.speedKph += (targetCruise - state.speedKph) * Math.min(1, dt * 3.5);
    const cruiseMove = Math.max(0, state.speedKph) * KPH_TO_MPS * dt;
    const nextArc = (state.arcDist + cruiseMove) % len;
    sampleGpLoop(loop, nextArc, _sample);
    const desiredLat = state.lateral * Math.max(0, 1 - dt * 2.4);
    state.x = _sample.x - Math.cos(_sample.yaw) * desiredLat;
    state.z = _sample.z + Math.sin(_sample.yaw) * desiredLat;
    state.yaw = _sample.yaw;
    state.elevationY = _sample.y ?? 0;
    state.slope = _sample.slope ?? 0;
    state.smoothedSteer = Math.max(-0.45, Math.min(0.45, _sample.turnRate * 6.0));
    state.wheelSpin += cruiseMove / 0.185;
  } else if (state.hyperJetTimer > 0) {
    // Hyper Jet autopilot hugs the spline centerline at 160 kph!
    const nextArc = (state.arcDist + moveM) % len;
    sampleGpLoop(loop, nextArc, _sample);
    state.x = _sample.x; state.z = _sample.z; state.yaw = _sample.yaw;
    state.elevationY = _sample.y ?? 0; state.slope = _sample.slope ?? 0;
    state.wheelSpin += moveM / 0.185;
  } else {
    state.x += Math.sin(state.yaw) * moveM;
    state.z += Math.cos(state.yaw) * moveM;
    state.wheelSpin += moveM / 0.185;
  }

  projectOntoGpLoopInto(loop, state.x, state.z, _proj, state.lastSegIdx);
  state.lastSegIdx = _proj.segIndex ?? -1;
  state.elevationY = _proj.cy ?? 0;
  state.slope = _proj.slope ?? 0;
  state.roadHalfWidth = _proj.halfWidth ?? track.trackHalfWidth;
  const absLat = Math.abs(_proj.lateral);
  const wallLimit = getEffectiveWallHalfWidth(track, _proj, state.x, state.z);
  state.offTrack = absLat > state.roadHalfWidth && !state.inShortcut;
  state.inGravel = state.offTrack && isInsideRunoffTraps(track.gravelTraps, state.x, state.z);
  resolvePlayerWallCollision(state, track, _proj, throttle, dt);
  if (absLat > wallLimit) {
    projectOntoGpLoopInto(loop, state.x, state.z, _proj, state.lastSegIdx);
    state.lastSegIdx = _proj.segIndex ?? -1;
    state.elevationY = _proj.cy ?? 0;
    state.roadHalfWidth = _proj.halfWidth ?? track.trackHalfWidth;
    state.offTrack = Math.abs(_proj.lateral) > state.roadHalfWidth;
    state.inGravel = state.offTrack && isInsideRunoffTraps(track.gravelTraps, state.x, state.z);
  }
  state.lateral = _proj.lateral;

  const dotFwd = Math.sin(state.yaw) * Math.sin(_proj.segYaw) + Math.cos(state.yaw) * Math.cos(_proj.segYaw);
  state.wrongWay = state.status === "racing" && state.speedKph > 8 && dotFwd < -0.35;
  stepWrongWayAndStuckRescue(state, loop, throttle, isSpinLocked, dt);

  const prevArc = state.arcDist;
  state.arcDist = _proj.dist;
  if (state.status === "racing") {
    if (state.maxCheckpoint === 0 && state.arcDist > len * 0.3 && state.arcDist < len * 0.65) state.maxCheckpoint = 1;
    else if (state.maxCheckpoint === 1 && state.arcDist > len * 0.65) state.maxCheckpoint = 2;
    else if (state.maxCheckpoint === 2 && prevArc > len * 0.8 && state.arcDist < len * 0.2) {
      state.lastLapDeltaSec = state.bestLapSec !== null ? state.lapSec - state.bestLapSec : null;
      const isNewBest = state.bestLapSec === null || state.lapSec < state.bestLapSec;
      if (isNewBest) state.bestLapSec = state.lapSec;
      state.lapSec = 0; state.maxCheckpoint = 0;
      if (state.lap < state.totalLaps) {
        state.lap += 1;
        triggerBanner(state, state.lap === 3 ? track.lap3EventBanner : "LAP 2 · HYPER CANNON OPEN!", 1.7);
      } else state.status = "finished";
    }
  }

  const pArc = state.maxCheckpoint === 0 && state.arcDist > len * 0.75 ? state.arcDist - len : state.arcDist;
  const playerProg = (state.lap - 1) * len + pArc;
  const rivalStep = stepAllRivalsAndBumps(state, track, playerProg, KART_RADIUS * 2, dt, simClockSec);
  const ahead = rivalStep.ahead;
  const draftFound = rivalStep.draftFound;

  const racerTargets = _hazardTargets.populate(state, state.lateral, state.arcDist, state.rivals);
  try {
    stepKartBananaHazards(state.bananas, racerTargets, dt);
    stepKartOilBombHazards(state.oilBombs, racerTargets, dt);
    stepKartSpringTraps(state.springTraps, racerTargets, dt);
    stepKartFakeBoxes(state.fakeBoxes, racerTargets, dt);
    stepKartFireworks(state.fireworks, racerTargets, dt);
    stepKartShellProjectiles(state.shells, loop, racerTargets, dt);
    if (stepKartBlueShell(state.blueShell, loop, racerTargets, dt)) {
      triggerBanner(state, "BLUE SHELL BLAST!", 1.25);
    }
  } finally {
    _hazardTargets.clearRefs();
  }

  updateIncomingThreatAndParryWindow(state, dt);
  state.drafting = draftFound;
  if (draftFound && state.status === "racing") {
    state.draftHoldSec += dt;
    if (state.draftHoldSec >= 1.15) {
      state.draftHoldSec = 0;
      state.boostTimer = Math.max(state.boostTimer, 0.9);
      state.boostPeakKph = Math.max(state.boostPeakKph, 126);
      state.speedKph = Math.max(state.speedKph, 118);
      state.abilityCharge = Math.min(1, state.abilityCharge + 0.12);
      state.comboCount = Math.min(5, state.comboCount + 1); state.comboTimer = 4.2;
      triggerBanner(state, "SLIPSTREAM SURGE!", 0.95);
    }
  } else {
    state.draftHoldSec = Math.max(0, state.draftHoldSec - dt * 1.5);
  }
  state.position = Math.min(6, ahead + 1) as 1 | 2 | 3 | 4 | 5 | 6;
}
