import {
  GP_BOOST_PADS,
  GP_PRECOMPUTED_LOOP,
  GP_TRACK_HALF_WIDTH_M,
  GP_WALL_HALF_WIDTH_M,
  isInsideGpGravelTrap,
  sampleGpLoop,
  type GpLoopSample,
  type PrecomputedGpLoop,
} from "@/lib/world/vehicles/kart-gp-layout";
import { from3dX, from3dZ } from "@/lib/world/three-room";

export type KartRaceStatus = "countdown" | "racing" | "finished";
export type KartTurboStage = 0 | 1 | 2 | 3;
export type KartRaceMode = "gp" | "time-trial";
export type KartRaceDifficulty = "club" | "pro";

export interface KartRaceConfig {
  mode?: KartRaceMode;
  difficulty?: KartRaceDifficulty;
}

export interface KartRaceInput {
  throttle: number;
  brake: number;
  drift: number;
  steer: number;
}

export interface KartPoseFrame {
  x: number; z: number; wx: number; wy: number;
  yaw: number; visualYaw: number; steerAngle: number; wheelSpin: number;
  hopY: number; bodyRoll: number; bodyPitch: number;
  speedKph: number; boostActive: boolean;
}

export interface KartRaceLiveFrame {
  mode: KartRaceMode;
  difficulty: KartRaceDifficulty;
  totalRacers: 1 | 4;
  status: KartRaceStatus;
  countdownSec: number;
  lap: number;
  totalLaps: 3;
  lapSec: number;
  totalRaceSec: number;
  bestLapSec: number | null;
  position: 1 | 2 | 3 | 4;
  wrongWay: boolean;
  speedKph: number;
  isDrifting: boolean;
  driftCharge: number;
  turboStage: KartTurboStage;
  boostActive: boolean;
  boostTimer: number;
  drafting: boolean;
  eventBanner: string | null;
  offTrack: boolean;
  inGravel: boolean;
  player: KartPoseFrame;
  rivals: KartPoseFrame[];
}

interface AiRivalInternal {
  id: string; arcDist: number; laneOffset: number; baseLane: number; lanePhase: number;
  baseKph: number; cornerSkill: number; speedKph: number; lap: number;
  passedMid: boolean; finished: boolean; finishSec: number;
  x: number; z: number; yaw: number; steerAngle: number;
  wheelSpin: number; boostTimer: number; bodyRoll: number;
}

export interface KartRaceState {
  mode: KartRaceMode; difficulty: KartRaceDifficulty;
  status: KartRaceStatus; countdownSec: number; lap: number; totalLaps: 3;
  lapSec: number; totalRaceSec: number; bestLapSec: number | null;
  position: 1 | 2 | 3 | 4; wrongWay: boolean; offTrack: boolean; inGravel: boolean;
  x: number; z: number; yaw: number; visualSlip: number; speedKph: number;
  smoothedSteer: number; wheelSpin: number; hopT: number; hopY: number;
  bodyRoll: number; bodyPitch: number;
  isDrifting: boolean; driftDir: -1 | 0 | 1; driftCharge: number;
  turboStage: KartTurboStage; boostTimer: number; boostPeakKph: number;
  padCooldown: number; drafting: boolean;
  eventBanner: string | null; eventBannerTimer: number;
  prevDriftHeld: boolean; arcDist: number; maxCheckpoint: 0 | 1 | 2; lastStepMs: number;
  rivals: AiRivalInternal[];
}

const TRACK_HALF_M = GP_TRACK_HALF_WIDTH_M;
const OUTER_WALL_M = GP_WALL_HALF_WIDTH_M;
const KPH_TO_MPS = 0.235;
const BASE_MAX_KPH = 94;
const GRASS_MAX_KPH = 44;
const GRAVEL_MAX_KPH = 30;
const KART_RADIUS = 0.82;

const _sample: GpLoopSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };
const _proj = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cz: 0 };

function projectOntoLoopInto(loop: PrecomputedGpLoop, px: number, pz: number): void {
  const n = loop.pointsX.length;
  let bestSq = Number.POSITIVE_INFINITY;
  for (let i = 0; i < n; i += 1) {
    const nxt = (i + 1) % n;
    const ax = loop.pointsX[i]!; const az = loop.pointsZ[i]!;
    const vx = loop.pointsX[nxt]! - ax; const vz = loop.pointsZ[nxt]! - az;
    const lenSq = vx * vx + vz * vz;
    if (lenSq < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
    const cx = ax + vx * t; const cz = az + vz * t;
    const dx = px - cx; const dz = pz - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestSq) {
      bestSq = dSq;
      const segLen = Math.sqrt(lenSq);
      _proj.dist = loop.cumLen[i]! + t * segLen;
      _proj.segYaw = loop.segYaw[i]!;
      _proj.cx = cx; _proj.cz = cz;
      _proj.lateral = (dx * -vz + dz * vx) / segLen;
    }
  }
}

function gridSlot(loop: PrecomputedGpLoop, arcDist: number, lane: number) {
  sampleGpLoop(loop, arcDist, _sample);
  return { x: _sample.x - Math.cos(_sample.yaw) * lane, z: _sample.z + Math.sin(_sample.yaw) * lane, yaw: _sample.yaw };
}

function triggerBanner(state: KartRaceState, text: string, duration = 1.35): void {
  state.eventBanner = text;
  state.eventBannerTimer = duration;
}

/** Creates a fresh 3-lap full-scale Grand Prix (4-kart grid) or Time Trial (solo) race state. */
export function createKartRaceState(config: KartRaceConfig = {}): KartRaceState {
  const mode: KartRaceMode = config.mode ?? "gp";
  const difficulty: KartRaceDifficulty = config.difficulty ?? "club";
  const loop = GP_PRECOMPUTED_LOOP;
  const len = loop.totalLength;
  const isTimeTrial = mode === "time-trial";
  const p = isTimeTrial ? gridSlot(loop, len - 4.0, 0) : gridSlot(loop, len - 13.5, 1.85);
  const pro = difficulty === "pro";

  const rivalSpecs = isTimeTrial
    ? []
    : [
        { id: "rival-cobalt", arc: len - 3.6, lane: -1.85, baseLane: -1.45, phase: 0.4, kph: pro ? 97.5 : 88.5, skill: pro ? 0.65 : 0.95 },
        { id: "rival-amber", arc: len - 6.9, lane: 1.85, baseLane: 1.45, phase: 2.1, kph: pro ? 94.0 : 85.0, skill: pro ? 0.72 : 1.05 },
        { id: "rival-emerald", arc: len - 10.2, lane: -1.85, baseLane: 0.15, phase: 4.0, kph: pro ? 90.5 : 81.5, skill: pro ? 0.8 : 1.12 },
      ];

  const rivals: AiRivalInternal[] = rivalSpecs.map((spec) => {
    const slot = gridSlot(loop, spec.arc, spec.lane);
    return {
      id: spec.id, arcDist: spec.arc, laneOffset: spec.lane, baseLane: spec.baseLane,
      lanePhase: spec.phase, baseKph: spec.kph, cornerSkill: spec.skill,
      speedKph: 0, lap: 1, passedMid: false, finished: false, finishSec: 0,
      x: slot.x, z: slot.z, yaw: slot.yaw, steerAngle: 0, wheelSpin: 0, boostTimer: 0, bodyRoll: 0,
    };
  });

  return {
    mode, difficulty,
    status: "countdown", countdownSec: 3.0, lap: 1, totalLaps: 3, lapSec: 0, totalRaceSec: 0,
    bestLapSec: null, position: isTimeTrial ? 1 : 4, wrongWay: false, offTrack: false, inGravel: false,
    x: p.x, z: p.z, yaw: p.yaw, visualSlip: 0, speedKph: 0, smoothedSteer: 0, wheelSpin: 0,
    hopT: 0, hopY: 0, bodyRoll: 0, bodyPitch: 0,
    isDrifting: false, driftDir: 0, driftCharge: 0, turboStage: 0, boostTimer: 0,
    boostPeakKph: BASE_MAX_KPH, padCooldown: 0, drafting: false,
    eventBanner: null, eventBannerTimer: 0,
    prevDriftHeld: false, arcDist: isTimeTrial ? len - 4.0 : len - 13.5, maxCheckpoint: 0, lastStepMs: 0,
    rivals,
  };
}

function stepRival(
  rv: AiRivalInternal, loop: PrecomputedGpLoop, playerProg: number,
  pro: boolean, dt: number, raceSec: number,
): void {
  const len = loop.totalLength;
  sampleGpLoop(loop, rv.arcDist, _sample);
  if (rv.boostTimer > 0) rv.boostTimer = Math.max(0, rv.boostTimer - dt);
  for (let p = 0; p < GP_BOOST_PADS.length; p += 1) {
    const pad = GP_BOOST_PADS[p]!;
    if ((rv.x - pad.x) ** 2 + (rv.z - pad.z) ** 2 < 2.9 * 2.9 && rv.boostTimer <= 0) rv.boostTimer = 1.1;
  }
  // Look 12m ahead so rivals brake smoothly into Hairpin & Mabini Chicane and hug the apex!
  const curTurn = _sample.turnRate;
  sampleGpLoop(loop, rv.arcDist + 12, _sample);
  const peakTurn = Math.max(Math.abs(curTurn), Math.abs(_sample.turnRate));
  const cornerSlow = Math.min(28, peakTurn * 360 * rv.cornerSkill);
  const rvArc = !rv.passedMid && rv.arcDist > len * 0.75 ? rv.arcDist - len : rv.arcDist;
  const gap = playerProg - ((rv.lap - 1) * len + rvArc);
  const rubber = pro
    ? Math.max(-3.5, Math.min(8.5, gap * 0.14))
    : Math.max(-5.5, Math.min(6.0, gap * 0.11));
  const boostBonus = rv.boostTimer > 0 ? 18 : 0;
  const targetKph = rv.finished ? 36 : Math.max(46, rv.baseKph - cornerSlow + rubber + boostBonus);
  const accel = targetKph > rv.speedKph ? (pro ? 44 : 38) : 54;
  rv.speedKph += Math.max(-accel * dt, Math.min(accel * dt, targetKph - rv.speedKph));

  const prevArc = rv.arcDist;
  const stepM = rv.speedKph * KPH_TO_MPS * dt;
  rv.arcDist = (rv.arcDist + stepM) % len;
  if (rv.arcDist > len * 0.35 && rv.arcDist < len * 0.75) rv.passedMid = true;
  if (rv.passedMid && prevArc > len * 0.8 && rv.arcDist < len * 0.2) {
    rv.passedMid = false;
    if (rv.lap < 3) rv.lap += 1;
    else if (!rv.finished) { rv.finished = true; rv.finishSec = raceSec; }
  }

  sampleGpLoop(loop, rv.arcDist, _sample);
  // Apex-hugging racing line: pull toward inside of sharp corners!
  const apexBias = Math.max(-2.6, Math.min(2.6, -_sample.turnRate * 42));
  const weave = Math.sin(raceSec * 0.45 + rv.lanePhase) * (pro ? 0.45 : 0.9);
  const desiredLane = Math.max(-3.1, Math.min(3.1, rv.baseLane * 0.45 + apexBias + weave));
  rv.laneOffset += (desiredLane - rv.laneOffset) * Math.min(1, dt * (pro ? 3.2 : 2.2));
  rv.x = _sample.x - Math.cos(_sample.yaw) * rv.laneOffset;
  rv.z = _sample.z + Math.sin(_sample.yaw) * rv.laneOffset;
  rv.yaw = _sample.yaw;
  rv.steerAngle = Math.max(-0.46, Math.min(0.46, _sample.turnRate * 5.8));
  rv.bodyRoll += (-rv.steerAngle * 0.26 - rv.bodyRoll) * Math.min(1, dt * 8);
  rv.wheelSpin += stepM / 0.185;
}

/** Zero-GC technical GP kart physics: speed-sensitive understeer, hop-drift 3-stage turbo, gravel drag & slipstream. */
export function stepKartRace(state: KartRaceState, input: KartRaceInput, rawDt: number, nowMs: number): void {
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  state.lastStepMs = nowMs;
  const loop = GP_PRECOMPUTED_LOOP;
  const len = loop.totalLength;
  if (state.eventBannerTimer > 0) {
    state.eventBannerTimer = Math.max(0, state.eventBannerTimer - dt);
    if (state.eventBannerTimer <= 0) state.eventBanner = null;
  }

  if (state.status === "countdown") {
    state.countdownSec = Math.max(0, state.countdownSec - dt);
    state.bodyPitch = input.throttle > 0.2 ? -0.028 - Math.sin(nowMs * 0.04) * 0.01 : 0;
    if (state.countdownSec <= 0) {
      state.status = "racing";
      if (input.throttle > 0.45) {
        state.boostTimer = 1.1;
        state.boostPeakKph = 112;
        state.speedKph = 64;
        triggerBanner(state, "BOOST START!", 1.25);
      }
    }
    return;
  }

  const throttle = state.status === "finished" ? 0 : Math.max(0, Math.min(1, input.throttle));
  const brake = state.status === "finished" ? 0.65 : Math.max(0, Math.min(1, input.brake));
  const driftHeld = state.status === "racing" && input.drift > 0.25;
  const rawSteer = state.status === "finished" ? 0 : Math.max(-1, Math.min(1, input.steer));
  if (state.status === "racing") { state.lapSec += dt; state.totalRaceSec += dt; }

  const steerLerp = Math.abs(rawSteer) > Math.abs(state.smoothedSteer) ? 10.5 : 14.5;
  state.smoothedSteer += (rawSteer - state.smoothedSteer) * Math.min(1, dt * steerLerp);
  if (Math.abs(state.smoothedSteer) < 0.01 && rawSteer === 0) state.smoothedSteer = 0;
  if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);
  if (state.padCooldown > 0) state.padCooldown = Math.max(0, state.padCooldown - dt);
  if (state.hopT > 0) {
    state.hopT = Math.max(0, state.hopT - dt * 4.4);
    state.hopY = Math.sin(state.hopT * Math.PI) * 0.18;
  } else state.hopY = 0;

  // Hop-Into-Drift & 3-Stage Mini-Turbo (Blue -> Orange -> Purple Ultra Turbo)
  if (driftHeld && (state.speedKph > 30 || (state.isDrifting && state.speedKph > 18))) {
    if (!state.isDrifting && Math.abs(rawSteer) > 0.14) {
      state.isDrifting = true; state.driftDir = rawSteer > 0 ? 1 : -1;
      state.hopT = 0.88;
      state.hopY = Math.sin(state.hopT * Math.PI) * 0.18;
    }
    if (state.isDrifting) {
      const sameDir = rawSteer * state.driftDir > 0.15 ? 1.24 : 0.72;
      state.driftCharge = Math.min(1, state.driftCharge + dt * 0.74 * sameDir);
      state.turboStage = state.driftCharge >= 0.99 ? 3 : state.driftCharge >= 0.76 ? 2 : state.driftCharge >= 0.44 ? 1 : 0;
    }
  } else {
    if (!driftHeld && state.prevDriftHeld && state.isDrifting && state.turboStage > 0) {
      const stg = state.turboStage;
      state.boostTimer = stg === 3 ? 2.15 : stg === 2 ? 1.5 : 1.05;
      state.boostPeakKph = stg === 3 ? 132 : stg === 2 ? 118 : 106;
      state.speedKph = Math.min(state.boostPeakKph, Math.max(state.speedKph + stg * 9 + 8, state.boostPeakKph - 8));
      if (stg === 3) triggerBanner(state, "ULTRA TURBO!", 1.15);
      else if (stg === 2) triggerBanner(state, "SUPER TURBO!", 1.0);
    }
    state.isDrifting = false; state.driftDir = 0; state.driftCharge = 0; state.turboStage = 0;
  }
  state.prevDriftHeld = driftHeld;

  // 4 Strategic Glowing GP Boost Pads (1:1 aligned to 3D chevron pads!)
  if (state.status === "racing" && state.padCooldown <= 0) {
    for (let p = 0; p < GP_BOOST_PADS.length; p += 1) {
      const pad = GP_BOOST_PADS[p]!;
      if ((state.x - pad.x) ** 2 + (state.z - pad.z) ** 2 <= 2.85 * 2.85) {
        state.boostTimer = Math.max(state.boostTimer, 1.2);
        state.boostPeakKph = Math.max(state.boostPeakKph, 122);
        state.speedKph = Math.max(state.speedKph, 110);
        state.padCooldown = 1.6;
        triggerBanner(state, "BOOST PAD!", 1.0);
        break;
      }
    }
  }

  const boostActive = state.boostTimer > 0;
  const draftBonus = state.drafting && !state.offTrack ? 10 : 0;
  const offCap = state.inGravel ? GRAVEL_MAX_KPH : GRASS_MAX_KPH;
  const maxKph = boostActive
    ? state.boostPeakKph
    : state.offTrack
      ? offCap
      : (state.isDrifting ? BASE_MAX_KPH - 4 : BASE_MAX_KPH) + draftBonus;

  const prevSpd = state.speedKph;
  if (boostActive) {
    state.speedKph += (state.boostPeakKph - state.speedKph) * Math.min(1, dt * 6.8);
  } else if (throttle > 0.05) {
    const accel = state.inGravel ? 16 : state.offTrack ? 22 : 46;
    const decelOverCap = state.inGravel ? 62 : 36;
    state.speedKph =
      state.speedKph < maxKph
        ? Math.min(maxKph, state.speedKph + accel * throttle * dt)
        : Math.max(maxKph, state.speedKph - decelOverCap * dt);
  } else if (brake > 0.05) {
    state.speedKph = state.speedKph > 1 ? Math.max(0, state.speedKph - 78 * brake * dt) : Math.max(-24, state.speedKph - 26 * brake * dt);
  } else {
    const drag = state.inGravel ? 46 : state.offTrack ? 32 : 16;
    if (state.speedKph > 0) state.speedKph = Math.max(0, state.speedKph - drag * dt);
    else if (state.speedKph < 0) state.speedKph = Math.min(0, state.speedKph + drag * dt);
  }

  // Harder technical cornering tuned 1:1 to 22m/s full-scale GP radii (R=11m hairpin..R=30m sweepers)
  const speedNorm = Math.min(1, Math.abs(state.speedKph) / 34);
  if (state.isDrifting && state.driftDir !== 0) {
    const mod = Math.max(0.25, 0.72 + 0.65 * (state.smoothedSteer * state.driftDir));
    const brakeBite = brake > 0.2 ? 1.18 : 1.0;
    state.yaw += state.driftDir * 1.42 * mod * brakeBite * dt;
    state.visualSlip += (state.driftDir * 0.4 - state.visualSlip) * Math.min(1, dt * 10);
  } else {
    const highSpeedUndersteer = Math.max(0.62, 1 - Math.max(0, state.speedKph - 58) * 0.0095);
    const gripTurn = 1.72 * highSpeedUndersteer * (state.inGravel ? 0.72 : 1);
    state.yaw += state.smoothedSteer * gripTurn * speedNorm * (state.speedKph >= -0.1 ? 1 : -1) * dt;
    state.visualSlip += (0 - state.visualSlip) * Math.min(1, dt * 11);
  }

  const targetRoll = -(state.isDrifting ? state.driftDir * 0.15 : state.smoothedSteer * 0.11 * speedNorm);
  const targetPitch = boostActive ? -0.07 : brake > 0.2 && state.speedKph > 15 ? 0.062 : (prevSpd < state.speedKph - 0.15 ? -0.025 : 0);
  state.bodyRoll += (targetRoll - state.bodyRoll) * Math.min(1, dt * 10);
  state.bodyPitch += (targetPitch - state.bodyPitch) * Math.min(1, dt * 10);

  const moveM = state.speedKph * KPH_TO_MPS * dt;
  state.x += Math.sin(state.yaw) * moveM;
  state.z += Math.cos(state.yaw) * moveM;
  state.wheelSpin += moveM / 0.185;

  projectOntoLoopInto(loop, state.x, state.z);
  const absLat = Math.abs(_proj.lateral);
  state.offTrack = absLat > TRACK_HALF_M;
  state.inGravel = state.offTrack && isInsideGpGravelTrap(state.x, state.z);
  if (absLat > OUTER_WALL_M) {
    const sign = _proj.lateral >= 0 ? 1 : -1;
    state.x = _proj.cx - Math.cos(_proj.segYaw) * OUTER_WALL_M * sign;
    state.z = _proj.cz + Math.sin(_proj.segYaw) * OUTER_WALL_M * sign;
    // Framerate-independent wall rub drag (identical feel across 30/60/120 Hz, never dead-stalls under throttle!)
    const scrubbed = state.speedKph * Math.max(0.5, 1 - 1.9 * dt);
    state.speedKph = throttle > 0.2 ? Math.max(Math.min(state.speedKph, 24), scrubbed) : scrubbed;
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
        triggerBanner(state, state.lap === 3 ? "FINAL LAP!" : isNewBest ? "BEST LAP!" : `LAP ${state.lap}`, 1.4);
      } else state.status = "finished";
    }
  }

  const pArc = state.maxCheckpoint === 0 && state.arcDist > len * 0.75 ? state.arcDist - len : state.arcDist;
  const playerProg = (state.lap - 1) * len + pArc;
  let ahead = 0;
  let draftFound = false;
  const fwdX = Math.sin(state.yaw); const fwdZ = Math.cos(state.yaw);
  const pro = state.difficulty === "pro";

  for (let i = 0; i < state.rivals.length; i += 1) {
    const rv = state.rivals[i]!;
    stepRival(rv, loop, playerProg, pro, dt, state.totalRaceSec);
    const dx = state.x - rv.x; const dz = state.z - rv.z;
    const dSq = dx * dx + dz * dz; const minSep = KART_RADIUS * 2;
    if (dSq > 1e-5 && dSq < minSep * minSep) {
      const d = Math.sqrt(dSq); const push = (minSep - d) * 0.65;
      state.x += (dx / d) * push; state.z += (dz / d) * push; state.speedKph *= 0.94;
    }
    const relX = rv.x - state.x; const relZ = rv.z - state.z;
    const aheadDist = relX * fwdX + relZ * fwdZ;
    const sideDist = Math.abs(relX * fwdZ - relZ * fwdX);
    if (aheadDist > 2.4 && aheadDist < 11.0 && sideDist < 1.55 && state.speedKph > 48) draftFound = true;
    const rArc = !rv.passedMid && rv.arcDist > len * 0.75 ? rv.arcDist - len : rv.arcDist;
    const rProg = (rv.lap - 1) * len + rArc;
    if (rv.finished && (state.status !== "finished" || rv.finishSec < state.totalRaceSec)) ahead += 1;
    else if (!rv.finished && state.status !== "finished" && rProg > playerProg) ahead += 1;
  }
  state.drafting = draftFound;
  state.position = (ahead + 1) as 1 | 2 | 3 | 4;
}

function writePose(
  dst: KartPoseFrame, x: number, z: number, yaw: number, visYaw: number, steer: number,
  spin: number, hopY: number, roll: number, pitch: number, kph: number, boost: boolean,
) {
  dst.x = x; dst.z = z; dst.wx = from3dX(x); dst.wy = from3dZ(z);
  dst.yaw = yaw; dst.visualYaw = visYaw; dst.steerAngle = steer;
  dst.wheelSpin = spin; dst.hopY = hopY; dst.bodyRoll = roll; dst.bodyPitch = pitch;
  dst.speedKph = kph; dst.boostActive = boost;
}

/** Captures a live render/HUD frame from `state` (reuses `out` when supplied for zero-GC rAF loops). */
export function snapshotKartRaceFrame(state: KartRaceState, out?: KartRaceLiveFrame): KartRaceLiveFrame {
  const mk = (): KartPoseFrame => ({ x: 0, z: 0, wx: 0, wy: 0, yaw: 0, visualYaw: 0, steerAngle: 0, wheelSpin: 0, hopY: 0, bodyRoll: 0, bodyPitch: 0, speedKph: 0, boostActive: false });
  const t: KartRaceLiveFrame = out ?? {
    mode: state.mode, difficulty: state.difficulty, totalRacers: state.mode === "time-trial" ? 1 : 4,
    status: state.status, countdownSec: 3, lap: 1, totalLaps: 3, lapSec: 0, totalRaceSec: 0, bestLapSec: null,
    position: state.position, wrongWay: false, speedKph: 0, isDrifting: false, driftCharge: 0, turboStage: 0,
    boostActive: false, boostTimer: 0, drafting: false, eventBanner: null, offTrack: false, inGravel: false,
    player: mk(), rivals: state.rivals.map(() => mk()),
  };
  t.mode = state.mode; t.difficulty = state.difficulty;
  t.totalRacers = state.mode === "time-trial" ? 1 : 4;
  t.status = state.status; t.countdownSec = state.countdownSec; t.lap = state.lap; t.totalLaps = 3;
  t.lapSec = state.lapSec; t.totalRaceSec = state.totalRaceSec; t.bestLapSec = state.bestLapSec;
  t.position = state.position; t.wrongWay = state.wrongWay; t.speedKph = Math.round(Math.abs(state.speedKph));
  t.isDrifting = state.isDrifting; t.driftCharge = state.driftCharge; t.turboStage = state.turboStage;
  t.boostActive = state.boostTimer > 0; t.boostTimer = state.boostTimer; t.drafting = state.drafting;
  t.eventBanner = state.eventBanner; t.offTrack = state.offTrack; t.inGravel = state.inGravel;
  writePose(t.player, state.x, state.z, state.yaw, state.yaw + state.visualSlip, state.smoothedSteer * 0.44, state.wheelSpin, state.hopY, state.bodyRoll, state.bodyPitch, state.speedKph, state.boostTimer > 0);
  while (t.rivals.length < state.rivals.length) t.rivals.push(mk());
  if (t.rivals.length > state.rivals.length) t.rivals.length = state.rivals.length;
  for (let i = 0; i < state.rivals.length; i += 1) {
    const rv = state.rivals[i]!;
    writePose(t.rivals[i]!, rv.x, rv.z, rv.yaw, rv.yaw, rv.steerAngle, rv.wheelSpin, 0, rv.bodyRoll, rv.boostTimer > 0 ? -0.04 : 0, rv.speedKph, rv.boostTimer > 0);
  }
  return t;
}
