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
  createInitialItemBoxes,
  createShellPool,
  getRoulettePreviewItem,
  rollKartItemForPosition,
  spawnKartBanana,
  spawnKartShell,
  stepKartBananaHazards,
  stepKartShellProjectiles,
  type KartBananaHazard,
  type KartDynamicItemsSnapshot,
  type KartItemBoxState,
  type KartItemKind,
  type KartShellProjectile,
} from "@/lib/world/vehicles/kart-items";
import {
  resolveKartTrackObstacles,
  stepRivalKart,
  type AiRivalInternal,
  type KartRaceDifficulty,
} from "@/lib/world/vehicles/kart-rivals-hazards";
import { from3dX, from3dZ } from "@/lib/world/studio/room-types";

export type { KartItemKind, KartDynamicItemsSnapshot } from "@/lib/world/vehicles/kart-items";
export type { KartTrackId } from "@/lib/world/vehicles/kart-gp-tracks";
export type { KartRaceDifficulty } from "@/lib/world/vehicles/kart-rivals-hazards";
export type KartRaceStatus = "countdown" | "racing" | "finished";
export type KartTurboStage = 0 | 1 | 2 | 3;
export type KartRaceMode = "gp" | "time-trial";

export interface KartRaceConfig { mode?: KartRaceMode; difficulty?: KartRaceDifficulty; trackId?: KartTrackId }
export interface KartRaceInput { throttle: number; brake: number; drift: number; steer: number; useItem?: boolean }

export interface KartPoseFrame {
  x: number; z: number; wx: number; wy: number;
  yaw: number; visualYaw: number; steerAngle: number; wheelSpin: number;
  hopY: number; bodyRoll: number; bodyPitch: number;
  speedKph: number; boostActive: boolean; shielded: boolean; spinning: boolean;
}

export interface KartRaceLiveFrame {
  trackId: KartTrackId; mode: KartRaceMode; difficulty: KartRaceDifficulty; totalRacers: 1 | 4;
  status: KartRaceStatus; countdownSec: number; lap: number; totalLaps: 3;
  lapSec: number; totalRaceSec: number; bestLapSec: number | null;
  position: 1 | 2 | 3 | 4; wrongWay: boolean; speedKph: number;
  isDrifting: boolean; driftCharge: number; turboStage: KartTurboStage;
  boostActive: boolean; boostTimer: number; drafting: boolean;
  eventBanner: string | null; offTrack: boolean; inGravel: boolean;
  items: KartDynamicItemsSnapshot;
  player: KartPoseFrame;
  rivals: KartPoseFrame[];
}

export interface KartRaceState {
  trackId: KartTrackId; mode: KartRaceMode; difficulty: KartRaceDifficulty;
  status: KartRaceStatus; countdownSec: number; lap: number; totalLaps: 3;
  lapSec: number; totalRaceSec: number; bestLapSec: number | null;
  position: 1 | 2 | 3 | 4; wrongWay: boolean; offTrack: boolean; inGravel: boolean;
  x: number; z: number; yaw: number; visualSlip: number; speedKph: number;
  smoothedSteer: number; wheelSpin: number; hopT: number; hopY: number;
  airY: number; airVy: number; bodyRoll: number; bodyPitch: number;
  isDrifting: boolean; driftDir: -1 | 0 | 1; driftBlend: number; driftCharge: number;
  turboStage: KartTurboStage; boostTimer: number; boostPeakKph: number;
  padCooldown: number; oilCooldown: number; rampCooldown: number;
  spinOutTimer: number; shieldTimer: number;
  heldItem: KartItemKind | null; rouletteTimer: number; pendingItem: KartItemKind | null;
  itemBoxes: KartItemBoxState[]; bananas: KartBananaHazard[]; shells: KartShellProjectile[];
  drafting: boolean; eventBanner: string | null; eventBannerTimer: number;
  prevDriftHeld: boolean; prevUseItem: boolean; arcDist: number; lateral: number;
  maxCheckpoint: 0 | 1 | 2; lastStepMs: number;
  rivals: AiRivalInternal[];
}

const KPH_TO_MPS = 0.235;
const BASE_MAX_KPH = 98;
const GRASS_MAX_KPH = 46;
const GRAVEL_MAX_KPH = 32;
const KART_RADIUS = 0.82;

const _sample: GpLoopSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };
const _proj: GpProjectionOut = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cz: 0 };

function gridSlot(loop: PrecomputedGpLoop, arcDist: number, lane: number) {
  sampleGpLoop(loop, arcDist, _sample);
  return { x: _sample.x - Math.cos(_sample.yaw) * lane, z: _sample.z + Math.sin(_sample.yaw) * lane, yaw: _sample.yaw };
}

function triggerBanner(state: KartRaceState, text: string, duration = 1.3): void {
  state.eventBanner = text;
  state.eventBannerTimer = duration;
}

/** Creates a fresh 3-lap Grand Prix (4-kart grid) or Time Trial (solo) race state on any of the 6 tracks. */
export function createKartRaceState(config: KartRaceConfig = {}): KartRaceState {
  const track = getKartTrackSpec(config.trackId);
  const mode: KartRaceMode = config.mode ?? "gp";
  const difficulty: KartRaceDifficulty = config.difficulty ?? "club";
  const loop = track.loop;
  const len = loop.totalLength;
  const isTimeTrial = mode === "time-trial";
  const p = isTimeTrial ? gridSlot(loop, len - 4.0, 0) : gridSlot(loop, len - 13.5, 1.9);
  const kphBonus = difficulty === "apex" ? 13 : difficulty === "pro" ? 6.5 : 0;
  const skillScale = difficulty === "apex" ? 0.42 : difficulty === "pro" ? 0.62 : 0.88;

  const rivalSpecs = isTimeTrial ? [] : [
    ["rival-cobalt", len - 3.6, -1.9, -1.5, 0.4, 98.5 + kphBonus, skillScale] as const,
    ["rival-amber", len - 6.9, 1.9, 1.5, 2.1, 95.5 + kphBonus, skillScale + 0.08] as const,
    ["rival-emerald", len - 10.2, -1.9, 0.2, 4.0, 92.5 + kphBonus, skillScale + 0.14] as const,
  ];
  const rivals: AiRivalInternal[] = rivalSpecs.map(([id, arc, lane, baseLane, phase, kph, skill]) => {
    const slot = gridSlot(loop, arc, lane);
    return {
      id, arcDist: arc, laneOffset: lane, baseLane, lanePhase: phase, baseKph: kph, cornerSkill: skill,
      speedKph: 0, lap: 1, passedMid: false, finished: false, finishSec: 0, x: slot.x, z: slot.z, yaw: slot.yaw,
      steerAngle: 0, wheelSpin: 0, boostTimer: 0, bodyRoll: 0, airY: 0, airVy: 0, spinOutTimer: 0,
      shieldTimer: 0, heldItem: null, itemUseTimer: 0, prevPeakTurn: 0,
    };
  });

  return {
    trackId: track.id, mode, difficulty,
    status: "countdown", countdownSec: 3.0, lap: 1, totalLaps: 3, lapSec: 0, totalRaceSec: 0,
    bestLapSec: null, position: isTimeTrial ? 1 : 4, wrongWay: false, offTrack: false, inGravel: false,
    x: p.x, z: p.z, yaw: p.yaw, visualSlip: 0, speedKph: 0, smoothedSteer: 0, wheelSpin: 0,
    hopT: 0, hopY: 0, airY: 0, airVy: 0, bodyRoll: 0, bodyPitch: 0,
    isDrifting: false, driftDir: 0, driftBlend: 0, driftCharge: 0, turboStage: 0,
    boostTimer: 0, boostPeakKph: BASE_MAX_KPH, padCooldown: 0, oilCooldown: 0, rampCooldown: 0,
    spinOutTimer: 0, shieldTimer: 0,
    heldItem: null, rouletteTimer: 0, pendingItem: null,
    itemBoxes: createInitialItemBoxes(track.itemBoxSlots), bananas: createBananaPool(), shells: createShellPool(),
    drafting: false, eventBanner: null, eventBannerTimer: 0,
    prevDriftHeld: false, prevUseItem: false,
    arcDist: isTimeTrial ? len - 4.0 : len - 13.5, lateral: isTimeTrial ? 0 : 1.9,
    maxCheckpoint: 0, lastStepMs: 0, rivals,
  };
}

/** Activates the player's currently held Power Item (Nitro, Banana, Shell, Shield, or Storm Zap). */
export function activatePlayerKartItem(state: KartRaceState): boolean {
  if (state.status !== "racing" || !state.heldItem || state.rouletteTimer > 0) return false;
  const item = state.heldItem;
  state.heldItem = null;
  if (item === "nitro") {
    state.boostTimer = Math.max(state.boostTimer, 1.55);
    state.boostPeakKph = Math.max(state.boostPeakKph, 134);
    state.speedKph = Math.max(state.speedKph, 120);
    triggerBanner(state, "NITRO BOOST!", 1.15);
  } else if (item === "banana") {
    spawnKartBanana(state.bananas, "player", state.x, state.z, state.yaw);
    triggerBanner(state, "BANANA DROPPED!", 0.95);
  } else if (item === "shell") {
    spawnKartShell(state.shells, "player", state.arcDist, state.lateral, state.x, state.z, state.yaw);
    triggerBanner(state, "SHELL FIRED!", 0.95);
  } else if (item === "shield") {
    state.shieldTimer = 6.0;
    triggerBanner(state, "PLASMA SHIELD!", 1.15);
  } else if (item === "zap") {
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if (rv.shieldTimer > 0) rv.shieldTimer = 0;
      else { rv.spinOutTimer = Math.max(rv.spinOutTimer, 1.05); rv.speedKph *= 0.55; }
    }
    triggerBanner(state, "STORM ZAP!", 1.25);
  }
  return true;
}

/** Zero-GC GP kart physics: smooth controllable drift, 1.1km obstacles, harder bots & live Power Items. */
export function stepKartRace(state: KartRaceState, input: KartRaceInput, rawDt: number, nowMs: number): void {
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  state.lastStepMs = nowMs;
  const track = getKartTrackSpec(state.trackId);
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
      if (input.throttle > 0.45) {
        state.boostTimer = 1.1; state.boostPeakKph = 114; state.speedKph = 66;
        triggerBanner(state, "BOOST START!", 1.2);
      }
    }
    return;
  }

  const throttle = state.status === "finished" ? 0 : Math.max(0, Math.min(1, input.throttle));
  const brake = state.status === "finished" ? 0.65 : Math.max(0, Math.min(1, input.brake));
  const driftHeld = state.status === "racing" && state.spinOutTimer <= 0 && input.drift > 0.25;
  const rawSteer = state.status === "finished" || state.spinOutTimer > 0 ? 0 : Math.max(-1, Math.min(1, input.steer));
  if (state.status === "racing") { state.lapSec += dt; state.totalRaceSec += dt; }

  // Tick timers & Item Roulette
  if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);
  if (state.padCooldown > 0) state.padCooldown = Math.max(0, state.padCooldown - dt);
  if (state.oilCooldown > 0) state.oilCooldown = Math.max(0, state.oilCooldown - dt);
  if (state.rampCooldown > 0) state.rampCooldown = Math.max(0, state.rampCooldown - dt);
  if (state.shieldTimer > 0) state.shieldTimer = Math.max(0, state.shieldTimer - dt);
  if (state.spinOutTimer > 0) state.spinOutTimer = Math.max(0, state.spinOutTimer - dt);
  if (state.rouletteTimer > 0) {
    state.rouletteTimer = Math.max(0, state.rouletteTimer - dt);
    if (state.rouletteTimer <= 0 && state.pendingItem) {
      state.heldItem = state.pendingItem; state.pendingItem = null;
    }
  }
  const useHeld = Boolean(input.useItem);
  if (useHeld && !state.prevUseItem) activatePlayerKartItem(state);
  state.prevUseItem = useHeld;

  // Smooth exponential steering & vertical hop / aerial ramp arc
  const steerLerp = Math.abs(rawSteer) > Math.abs(state.smoothedSteer) ? 9.5 : 13.5;
  state.smoothedSteer += (rawSteer - state.smoothedSteer) * Math.min(1, dt * steerLerp);
  if (Math.abs(state.smoothedSteer) < 0.01 && rawSteer === 0) state.smoothedSteer = 0;
  if (state.hopT > 0) {
    state.hopT = Math.max(0, state.hopT - dt * 4.8);
    state.hopY = Math.sin(state.hopT * Math.PI) * 0.14;
  } else state.hopY = 0;

  if (state.airY > 0 || state.airVy > 0) {
    state.airY += state.airVy * dt;
    state.airVy -= 18.5 * dt;
    if (state.airY <= 0) {
      state.airY = 0; state.airVy = 0;
      state.boostTimer = Math.max(state.boostTimer, 0.95);
      state.boostPeakKph = Math.max(state.boostPeakKph, 120);
      triggerBanner(state, "AIR BOOST!", 0.95);
    }
  }

  // Smooth, Less Twitchy Hop-Into-Drift & 3-Stage Mini-Turbo
  if (driftHeld && state.airY <= 0.05 && (state.speedKph > 30 || (state.isDrifting && state.speedKph > 18))) {
    if (!state.isDrifting && Math.abs(rawSteer) > 0.16) {
      state.isDrifting = true; state.driftDir = rawSteer > 0 ? 1 : -1;
      state.hopT = 0.85; state.hopY = Math.sin(state.hopT * Math.PI) * 0.14;
    }
    if (state.isDrifting) {
      state.driftBlend = Math.min(1, state.driftBlend + dt * 6.5);
      const sameDir = rawSteer * state.driftDir > 0.15 ? 1.2 : 0.78;
      state.driftCharge = Math.min(1, state.driftCharge + dt * 0.72 * sameDir);
      state.turboStage = state.driftCharge >= 0.99 ? 3 : state.driftCharge >= 0.75 ? 2 : state.driftCharge >= 0.42 ? 1 : 0;
    }
  } else {
    if (!driftHeld && state.prevDriftHeld && state.isDrifting && state.turboStage > 0) {
      const stg = state.turboStage;
      state.boostTimer = Math.max(state.boostTimer, stg === 3 ? 2.0 : stg === 2 ? 1.45 : 1.0);
      state.boostPeakKph = Math.max(state.boostPeakKph, stg === 3 ? 134 : stg === 2 ? 120 : 108);
      state.speedKph = Math.min(state.boostPeakKph, Math.max(state.speedKph + stg * 8 + 8, state.boostPeakKph - 8));
      if (stg === 3) triggerBanner(state, "ULTRA TURBO!", 1.1);
      else if (stg === 2) triggerBanner(state, "SUPER TURBO!", 0.95);
    }
    state.isDrifting = false; state.driftDir = 0; state.driftCharge = 0; state.turboStage = 0;
    state.driftBlend = Math.max(0, state.driftBlend - dt * 8.0);
  }
  state.prevDriftHeld = driftHeld;

  // Item Boxes, Boost Pads & Track Obstacles (Jump Ramps, Oil Slicks, Chicane Cones)
  for (let i = 0; i < state.itemBoxes.length; i += 1) {
    const box = state.itemBoxes[i]!;
    if (box.respawnTimer > 0) { box.respawnTimer = Math.max(0, box.respawnTimer - dt); continue; }
    if (state.status === "racing" && (state.x - box.x) ** 2 + (state.z - box.z) ** 2 <= 2.4 * 2.4) {
      box.respawnTimer = 5.0;
      if (!state.heldItem && state.rouletteTimer <= 0) {
        state.rouletteTimer = 0.82;
        state.pendingItem = rollKartItemForPosition(state.position, nowMs * 0.01 + box.id * 17);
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
    const obs = resolveKartTrackObstacles(track, state.x, state.z, state.airY, state.shieldTimer > 0, state.boostTimer > 0);
    if (obs.hitRamp && state.rampCooldown <= 0) {
      state.airVy = 7.4; state.rampCooldown = 1.8;
      triggerBanner(state, "BIG AIR!", 0.85);
    }
    if (obs.hitOil && state.oilCooldown <= 0) {
      state.spinOutTimer = 0.65; state.oilCooldown = 2.0; state.speedKph *= 0.62;
      state.isDrifting = false; state.driftDir = 0; state.driftCharge = 0; state.turboStage = 0;
      triggerBanner(state, "OIL SLIP!", 0.95);
    }
    if (obs.hitCone) { state.x += obs.conePushX; state.z += obs.conePushZ; state.speedKph *= 0.88; }
  }

  // Speed, Gravel & Spin-Out dynamics
  const boostActive = state.boostTimer > 0;
  const draftBonus = state.drafting && !state.offTrack ? 11 : 0;
  const maxKph = state.spinOutTimer > 0 ? 28
    : boostActive ? state.boostPeakKph
      : state.offTrack ? (state.inGravel ? GRAVEL_MAX_KPH : GRASS_MAX_KPH)
        : (state.isDrifting ? BASE_MAX_KPH - 3 : BASE_MAX_KPH) + draftBonus;

  const prevSpd = state.speedKph;
  if (boostActive && state.spinOutTimer <= 0) {
    state.speedKph += (state.boostPeakKph - state.speedKph) * Math.min(1, dt * 6.8);
  } else if (throttle > 0.05 && state.spinOutTimer <= 0) {
    const accel = state.inGravel ? 17 : state.offTrack ? 24 : 48;
    const decelOverCap = state.inGravel ? 58 : 34;
    state.speedKph = state.speedKph < maxKph ? Math.min(maxKph, state.speedKph + accel * throttle * dt) : Math.max(maxKph, state.speedKph - decelOverCap * dt);
  } else if (brake > 0.05) {
    state.speedKph = state.speedKph > 1 ? Math.max(0, state.speedKph - 78 * brake * dt) : Math.max(-24, state.speedKph - 26 * brake * dt);
  } else {
    const drag = state.spinOutTimer > 0 ? 48 : state.inGravel ? 44 : state.offTrack ? 30 : 16;
    if (state.speedKph > 0) state.speedKph = Math.max(0, state.speedKph - drag * dt);
    else if (state.speedKph < 0) state.speedKph = Math.min(0, state.speedKph + drag * dt);
  }

  // Smooth, forgiving drift steering (lessened inward snap + wider counter-steer feathering!)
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

  projectOntoGpLoopInto(loop, state.x, state.z, _proj);
  state.lateral = _proj.lateral;
  const absLat = Math.abs(_proj.lateral);
  state.offTrack = absLat > track.trackHalfWidth;
  state.inGravel = state.offTrack && isInsideRunoffTraps(track.gravelTraps, state.x, state.z);
  if (absLat > track.wallHalfWidth) {
    const sign = _proj.lateral >= 0 ? 1 : -1;
    state.x = _proj.cx - Math.cos(_proj.segYaw) * track.wallHalfWidth * sign;
    state.z = _proj.cz + Math.sin(_proj.segYaw) * track.wallHalfWidth * sign;
    const scrubbed = state.speedKph * Math.max(0.55, 1 - 1.75 * dt);
    state.speedKph = throttle > 0.2 ? Math.max(Math.min(state.speedKph, 26), scrubbed) : scrubbed;
  }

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
    stepRivalKart(rv, track, playerProg, state.difficulty, state.itemBoxes, state.bananas, state.shells, dt, state.totalRaceSec);
    const dx = state.x - rv.x; const dz = state.z - rv.z;
    const dSq = dx * dx + dz * dz; const minSep = KART_RADIUS * 2;
    if (dSq > 1e-5 && dSq < minSep * minSep && Math.abs(state.airY - rv.airY) < 0.7) {
      const d = Math.sqrt(dSq); const push = (minSep - d) * 0.65;
      state.x += (dx / d) * push; state.z += (dz / d) * push; state.speedKph *= 0.94;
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

  // Step active Banana Peels & Homing Shells against player + rivals
  const racerTargets = [
    {
      id: "player", x: state.x, z: state.z, airY: state.airY, laneOffset: state.lateral, arcDist: state.arcDist,
      shielded: state.shieldTimer > 0,
      onHit: () => { state.spinOutTimer = 0.9; state.speedKph *= 0.5; triggerBanner(state, "HIT!", 1.0); },
      onBlocked: () => { state.shieldTimer = 0; triggerBanner(state, "SHIELD BLOCK!", 0.95); },
    },
    ...state.rivals.map((rv) => ({
      id: rv.id, x: rv.x, z: rv.z, airY: rv.airY, laneOffset: rv.laneOffset, arcDist: rv.arcDist,
      shielded: rv.shieldTimer > 0,
      onHit: () => { rv.spinOutTimer = 1.0; rv.speedKph *= 0.5; triggerBanner(state, "DIRECT HIT!", 0.95); },
      onBlocked: () => { rv.shieldTimer = 0; },
    })),
  ];
  stepKartBananaHazards(state.bananas, racerTargets, dt);
  stepKartShellProjectiles(state.shells, loop, racerTargets, dt);

  state.drafting = draftFound;
  state.position = (ahead + 1) as 1 | 2 | 3 | 4;
}

function writePose(
  dst: KartPoseFrame, x: number, z: number, yaw: number, visYaw: number, steer: number,
  spin: number, hopY: number, roll: number, pitch: number, kph: number,
  boost: boolean, shielded: boolean, spinning: boolean,
) {
  dst.x = x; dst.z = z; dst.wx = from3dX(x); dst.wy = from3dZ(z);
  dst.yaw = yaw; dst.visualYaw = visYaw; dst.steerAngle = steer;
  dst.wheelSpin = spin; dst.hopY = hopY; dst.bodyRoll = roll; dst.bodyPitch = pitch;
  dst.speedKph = kph; dst.boostActive = boost; dst.shielded = shielded; dst.spinning = spinning;
}

/** Captures a live render/HUD frame from `state` (reuses `out` when supplied for zero-GC rAF loops). */
export function snapshotKartRaceFrame(state: KartRaceState, out?: KartRaceLiveFrame): KartRaceLiveFrame {
  const mk = (): KartPoseFrame => ({
    x: 0, z: 0, wx: 0, wy: 0, yaw: 0, visualYaw: 0, steerAngle: 0, wheelSpin: 0,
    hopY: 0, bodyRoll: 0, bodyPitch: 0, speedKph: 0, boostActive: false, shielded: false, spinning: false,
  });
  const t: KartRaceLiveFrame = out ?? {
    trackId: state.trackId, mode: state.mode, difficulty: state.difficulty, totalRacers: state.mode === "time-trial" ? 1 : 4,
    status: state.status, countdownSec: 3, lap: 1, totalLaps: 3, lapSec: 0, totalRaceSec: 0, bestLapSec: null,
    position: state.position, wrongWay: false, speedKph: 0, isDrifting: false, driftCharge: 0, turboStage: 0,
    boostActive: false, boostTimer: 0, drafting: false, eventBanner: null, offTrack: false, inGravel: false,
    items: {
      heldItem: null, rouletteTimer: 0, roulettePreview: null, shieldTimer: 0, spinOutTimer: 0, airY: 0,
      itemBoxes: state.itemBoxes.map(() => true), bananas: [], shells: [],
    },
    player: mk(), rivals: state.rivals.map(() => mk()),
  };
  t.trackId = state.trackId; t.mode = state.mode; t.difficulty = state.difficulty;
  t.totalRacers = state.mode === "time-trial" ? 1 : 4;
  t.status = state.status; t.countdownSec = state.countdownSec; t.lap = state.lap; t.totalLaps = 3;
  t.lapSec = state.lapSec; t.totalRaceSec = state.totalRaceSec; t.bestLapSec = state.bestLapSec;
  t.position = state.position; t.wrongWay = state.wrongWay; t.speedKph = Math.round(Math.abs(state.speedKph));
  t.isDrifting = state.isDrifting; t.driftCharge = state.driftCharge; t.turboStage = state.turboStage;
  t.boostActive = state.boostTimer > 0; t.boostTimer = state.boostTimer; t.drafting = state.drafting;
  t.eventBanner = state.eventBanner; t.offTrack = state.offTrack; t.inGravel = state.inGravel;

  t.items.heldItem = state.heldItem; t.items.rouletteTimer = state.rouletteTimer;
  t.items.roulettePreview = state.rouletteTimer > 0 ? getRoulettePreviewItem(state.rouletteTimer) : null;
  t.items.shieldTimer = state.shieldTimer; t.items.spinOutTimer = state.spinOutTimer; t.items.airY = state.airY;
  for (let i = 0; i < state.itemBoxes.length; i += 1) t.items.itemBoxes[i] = state.itemBoxes[i]!.respawnTimer <= 0;
  t.items.bananas.length = 0;
  for (let i = 0; i < state.bananas.length; i += 1) if (state.bananas[i]!.active) t.items.bananas.push({ x: state.bananas[i]!.x, z: state.bananas[i]!.z });
  t.items.shells.length = 0;
  for (let i = 0; i < state.shells.length; i += 1) if (state.shells[i]!.active) t.items.shells.push({ x: state.shells[i]!.x, z: state.shells[i]!.z, yaw: state.shells[i]!.yaw });

  const spinYaw = state.spinOutTimer > 0 ? state.spinOutTimer * Math.PI * 6.5 : 0;
  writePose(t.player, state.x, state.z, state.yaw, state.yaw + state.visualSlip + spinYaw, state.smoothedSteer * 0.44, state.wheelSpin, state.hopY + state.airY, state.bodyRoll, state.bodyPitch, state.speedKph, state.boostTimer > 0, state.shieldTimer > 0, state.spinOutTimer > 0);
  while (t.rivals.length < state.rivals.length) t.rivals.push(mk());
  if (t.rivals.length > state.rivals.length) t.rivals.length = state.rivals.length;
  for (let i = 0; i < state.rivals.length; i += 1) {
    const rv = state.rivals[i]!;
    writePose(t.rivals[i]!, rv.x, rv.z, rv.yaw, rv.yaw + (rv.spinOutTimer > 0 ? rv.spinOutTimer * Math.PI * 6.5 : 0), rv.steerAngle, rv.wheelSpin, rv.airY, rv.bodyRoll, rv.airY > 0.05 ? -0.15 : rv.boostTimer > 0 ? -0.04 : 0, rv.speedKph, rv.boostTimer > 0, rv.shieldTimer > 0, rv.spinOutTimer > 0);
  }
  return t;
}
