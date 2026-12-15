import { KARTING_SPLINE_WAYPOINTS, KARTING_TRACK_HALF_WIDTH } from "@/lib/world/outdoors/karting-track";
import { buildRoadLoopPath, sampleRoadLoop, type PrecomputedRoadLoop, type RoadSample } from "@/lib/world/outdoors/road-loops";
import { from3dX, from3dZ, SCALE_3D } from "@/lib/world/three-room";

export type KartRaceStatus = "countdown" | "racing" | "finished";

export interface KartRaceInput {
  throttle: number;
  brake: number;
  drift: number;
  steer: number;
}

export interface KartPoseFrame {
  x: number; z: number; wx: number; wy: number;
  yaw: number; visualYaw: number; steerAngle: number; wheelSpin: number;
  speedKph: number; boostActive: boolean;
}

export interface KartRaceLiveFrame {
  status: KartRaceStatus;
  countdownSec: number;
  lap: number;
  totalLaps: 3;
  lapSec: number;
  totalRaceSec: number;
  bestLapSec: number | null;
  position: 1 | 2 | 3;
  wrongWay: boolean;
  speedKph: number;
  isDrifting: boolean;
  driftCharge: number;
  turboStage: 0 | 1 | 2;
  boostActive: boolean;
  boostTimer: number;
  offTrack: boolean;
  player: KartPoseFrame;
  rivals: [KartPoseFrame, KartPoseFrame];
}

interface AiRivalInternal {
  id: string; arcDist: number; laneOffset: number; baseLane: number; lanePhase: number;
  baseKph: number; speedKph: number; lap: number; passedMid: boolean; finished: boolean;
  finishSec: number; x: number; z: number; yaw: number; steerAngle: number; wheelSpin: number; boostTimer: number;
}

export interface KartRaceState {
  status: KartRaceStatus; countdownSec: number; lap: number; totalLaps: 3;
  lapSec: number; totalRaceSec: number; bestLapSec: number | null;
  position: 1 | 2 | 3; wrongWay: boolean; offTrack: boolean;
  x: number; z: number; yaw: number; visualSlip: number; speedKph: number;
  smoothedSteer: number; wheelSpin: number; isDrifting: boolean; driftDir: -1 | 0 | 1;
  driftCharge: number; turboStage: 0 | 1 | 2; boostTimer: number; boostPeakKph: number;
  prevDriftHeld: boolean; arcDist: number; maxCheckpoint: 0 | 1 | 2; lastStepMs: number;
  rivals: [AiRivalInternal, AiRivalInternal];
}

const TRACK_HALF_M = KARTING_TRACK_HALF_WIDTH * SCALE_3D;
const OUTER_WALL_M = TRACK_HALF_M + 1.15;
const KPH_TO_MPS = 0.0785;
const BASE_MAX_KPH = 84;
const GRASS_MAX_KPH = 44;
const STAGE1_CHARGE = 0.55;
const KART_RADIUS = 0.72;

let cachedLoop: PrecomputedRoadLoop | null = null;
const _sample: RoadSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };
const _proj = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cz: 0 };

function getTrackLoop(): PrecomputedRoadLoop {
  if (!cachedLoop) cachedLoop = buildRoadLoopPath(KARTING_SPLINE_WAYPOINTS);
  return cachedLoop;
}

function projectOntoLoopInto(loop: PrecomputedRoadLoop, px: number, pz: number): void {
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

function gridSlot(loop: PrecomputedRoadLoop, arcDist: number, lane: number) {
  sampleRoadLoop(loop, arcDist, _sample);
  return { x: _sample.x - Math.cos(_sample.yaw) * lane, z: _sample.z + Math.sin(_sample.yaw) * lane, yaw: _sample.yaw };
}

/** Creates a fresh 3-lap Go-Kart race state on the East straight starting grid. */
export function createKartRaceState(): KartRaceState {
  const loop = getTrackLoop();
  const len = loop.totalLength;
  const p = gridSlot(loop, len - 4.8, -0.55);
  const r1 = gridSlot(loop, len - 1.9, -1.05);
  const r2 = gridSlot(loop, len - 3.35, 1.05);
  return {
    status: "countdown", countdownSec: 3.0, lap: 1, totalLaps: 3, lapSec: 0, totalRaceSec: 0,
    bestLapSec: null, position: 3, wrongWay: false, offTrack: false,
    x: p.x, z: p.z, yaw: p.yaw, visualSlip: 0, speedKph: 0, smoothedSteer: 0, wheelSpin: 0,
    isDrifting: false, driftDir: 0, driftCharge: 0, turboStage: 0, boostTimer: 0,
    boostPeakKph: BASE_MAX_KPH, prevDriftHeld: false, arcDist: len - 4.8, maxCheckpoint: 0, lastStepMs: 0,
    rivals: [
      { id: "rival-cobalt", arcDist: len - 1.9, laneOffset: -1.05, baseLane: -0.95, lanePhase: 0.4, baseKph: 76.5, speedKph: 0, lap: 1, passedMid: false, finished: false, finishSec: 0, x: r1.x, z: r1.z, yaw: r1.yaw, steerAngle: 0, wheelSpin: 0, boostTimer: 0 },
      { id: "rival-amber", arcDist: len - 3.35, laneOffset: 1.05, baseLane: 0.95, lanePhase: 2.3, baseKph: 72.5, speedKph: 0, lap: 1, passedMid: false, finished: false, finishSec: 0, x: r2.x, z: r2.z, yaw: r2.yaw, steerAngle: 0, wheelSpin: 0, boostTimer: 0 },
    ],
  };
}

function stepRival(rv: AiRivalInternal, loop: PrecomputedRoadLoop, playerProg: number, dt: number, raceSec: number): void {
  const len = loop.totalLength;
  sampleRoadLoop(loop, rv.arcDist, _sample);
  const cornerSlow = Math.min(14, Math.abs(_sample.turnRate) * 24);
  const rvArc = !rv.passedMid && rv.arcDist > len * 0.75 ? rv.arcDist - len : rv.arcDist;
  const rubber = Math.max(-4.5, Math.min(6.5, (playerProg - ((rv.lap - 1) * len + rvArc)) * 0.28));
  const targetKph = rv.finished ? 36 : Math.max(48, rv.baseKph - cornerSlow + rubber);
  const accel = targetKph > rv.speedKph ? 34 : 42;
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

  sampleRoadLoop(loop, rv.arcDist, _sample);
  const desiredLane = rv.baseLane + Math.sin(raceSec * 0.55 + rv.lanePhase) * 0.55;
  rv.laneOffset += (desiredLane - rv.laneOffset) * Math.min(1, dt * 2.2);
  rv.x = _sample.x - Math.cos(_sample.yaw) * rv.laneOffset;
  rv.z = _sample.z + Math.sin(_sample.yaw) * rv.laneOffset;
  rv.yaw = _sample.yaw;
  rv.steerAngle = Math.max(-0.42, Math.min(0.42, _sample.turnRate * 0.7));
  rv.wheelSpin += stepM / 0.175;
}

/** Zero-GC arcade Go-Kart physics & 3-lap race step. Mutates `state` in place. */
export function stepKartRace(state: KartRaceState, input: KartRaceInput, rawDt: number, nowMs: number): void {
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  state.lastStepMs = nowMs;
  const loop = getTrackLoop();
  const len = loop.totalLength;

  if (state.status === "countdown") {
    state.countdownSec = Math.max(0, state.countdownSec - dt);
    if (state.countdownSec <= 0) state.status = "racing";
    return;
  }

  const throttle = state.status === "finished" ? 0 : Math.max(0, Math.min(1, input.throttle));
  const brake = state.status === "finished" ? 0.65 : Math.max(0, Math.min(1, input.brake));
  const driftHeld = state.status === "racing" && input.drift > 0.25;
  const rawSteer = state.status === "finished" ? 0 : Math.max(-1, Math.min(1, input.steer));
  if (state.status === "racing") { state.lapSec += dt; state.totalRaceSec += dt; }

  const steerLerp = Math.abs(rawSteer) > Math.abs(state.smoothedSteer) ? 11 : 15;
  state.smoothedSteer += (rawSteer - state.smoothedSteer) * Math.min(1, dt * steerLerp);
  if (Math.abs(state.smoothedSteer) < 0.01 && rawSteer === 0) state.smoothedSteer = 0;
  if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);

  // Charged Drift-Boost Mini-Turbo (0.55 = Stage 1 Blue 1.1s, 1.0 = Stage 2 Orange 1.6s -> 108 kph)
  if (driftHeld && (state.speedKph > 26 || (state.isDrifting && state.speedKph > 16))) {
    if (!state.isDrifting && Math.abs(rawSteer) > 0.16) { state.isDrifting = true; state.driftDir = rawSteer > 0 ? 1 : -1; }
    if (state.isDrifting) {
      const sameDir = rawSteer * state.driftDir > 0.15 ? 1.2 : 0.75;
      state.driftCharge = Math.min(1, state.driftCharge + dt * 0.82 * sameDir);
      state.turboStage = state.driftCharge >= 0.99 ? 2 : state.driftCharge >= STAGE1_CHARGE ? 1 : 0;
    }
  } else {
    if (!driftHeld && state.prevDriftHeld && state.isDrifting && state.turboStage > 0) {
      const superBoost = state.turboStage === 2;
      state.boostTimer = superBoost ? 1.6 : 1.1;
      state.boostPeakKph = superBoost ? 108 : 98;
      state.speedKph = Math.min(state.boostPeakKph, Math.max(state.speedKph + (superBoost ? 18 : 12), superBoost ? 98 : 88));
    }
    state.isDrifting = false; state.driftDir = 0; state.driftCharge = 0; state.turboStage = 0;
  }
  state.prevDriftHeld = driftHeld;

  const boostActive = state.boostTimer > 0;
  const maxKph = boostActive ? state.boostPeakKph : state.offTrack ? GRASS_MAX_KPH : state.isDrifting ? BASE_MAX_KPH - 4 : BASE_MAX_KPH;
  if (boostActive) {
    state.speedKph += (state.boostPeakKph - state.speedKph) * Math.min(1, dt * 6.5);
  } else if (throttle > 0.05) {
    const accel = state.offTrack ? 22 : 44;
    state.speedKph = state.speedKph < maxKph ? Math.min(maxKph, state.speedKph + accel * throttle * dt) : Math.max(maxKph, state.speedKph - 36 * dt);
  } else if (brake > 0.05) {
    state.speedKph = state.speedKph > 1 ? Math.max(0, state.speedKph - 68 * brake * dt) : Math.max(-22, state.speedKph - 26 * brake * dt);
  } else {
    const drag = state.offTrack ? 32 : 16;
    if (state.speedKph > 0) state.speedKph = Math.max(0, state.speedKph - drag * dt);
    else if (state.speedKph < 0) state.speedKph = Math.min(0, state.speedKph + drag * dt);
  }

  const speedNorm = Math.min(1, Math.abs(state.speedKph) / 36);
  if (state.isDrifting && state.driftDir !== 0) {
    const mod = Math.max(0.28, 0.85 + 0.55 * (state.smoothedSteer * state.driftDir));
    state.yaw += state.driftDir * 2.15 * mod * dt;
    state.visualSlip += (state.driftDir * 0.36 - state.visualSlip) * Math.min(1, dt * 10);
  } else {
    state.yaw += state.smoothedSteer * 2.55 * speedNorm * (state.speedKph >= -0.1 ? 1 : -1) * dt;
    state.visualSlip += (0 - state.visualSlip) * Math.min(1, dt * 11);
  }

  const moveM = state.speedKph * KPH_TO_MPS * dt;
  state.x += Math.sin(state.yaw) * moveM;
  state.z += Math.cos(state.yaw) * moveM;
  state.wheelSpin += moveM / 0.175;

  projectOntoLoopInto(loop, state.x, state.z);
  const absLat = Math.abs(_proj.lateral);
  state.offTrack = absLat > TRACK_HALF_M;
  if (absLat > OUTER_WALL_M) {
    const sign = _proj.lateral >= 0 ? 1 : -1;
    state.x = _proj.cx - Math.cos(_proj.segYaw) * OUTER_WALL_M * sign;
    state.z = _proj.cz + Math.sin(_proj.segYaw) * OUTER_WALL_M * sign;
    state.speedKph *= 0.88;
  }

  const dotFwd = Math.sin(state.yaw) * Math.sin(_proj.segYaw) + Math.cos(state.yaw) * Math.cos(_proj.segYaw);
  state.wrongWay = state.status === "racing" && state.speedKph > 8 && dotFwd < -0.35;

  const prevArc = state.arcDist;
  state.arcDist = _proj.dist;
  if (state.status === "racing") {
    if (state.maxCheckpoint === 0 && state.arcDist > len * 0.3 && state.arcDist < len * 0.65) state.maxCheckpoint = 1;
    else if (state.maxCheckpoint === 1 && state.arcDist > len * 0.65) state.maxCheckpoint = 2;
    else if (state.maxCheckpoint === 2 && prevArc > len * 0.8 && state.arcDist < len * 0.2) {
      if (state.bestLapSec === null || state.lapSec < state.bestLapSec) state.bestLapSec = state.lapSec;
      state.lapSec = 0; state.maxCheckpoint = 0;
      if (state.lap < state.totalLaps) state.lap += 1;
      else state.status = "finished";
    }
  }

  const pArc = state.maxCheckpoint === 0 && state.arcDist > len * 0.75 ? state.arcDist - len : state.arcDist;
  const playerProg = (state.lap - 1) * len + pArc;
  let ahead = 0;
  for (let i = 0; i < 2; i += 1) {
    const rv = state.rivals[i]!;
    stepRival(rv, loop, playerProg, dt, state.totalRaceSec);
    const dx = state.x - rv.x; const dz = state.z - rv.z;
    const dSq = dx * dx + dz * dz; const minSep = KART_RADIUS * 2;
    if (dSq > 1e-5 && dSq < minSep * minSep) {
      const d = Math.sqrt(dSq); const push = (minSep - d) * 0.65;
      state.x += (dx / d) * push; state.z += (dz / d) * push; state.speedKph *= 0.96;
    }
    const rArc = !rv.passedMid && rv.arcDist > len * 0.75 ? rv.arcDist - len : rv.arcDist;
    const rProg = (rv.lap - 1) * len + rArc;
    if (rv.finished && (state.status !== "finished" || rv.finishSec < state.totalRaceSec)) ahead += 1;
    else if (!rv.finished && state.status !== "finished" && rProg > playerProg) ahead += 1;
  }
  state.position = (ahead + 1) as 1 | 2 | 3;
}

function writePose(dst: KartPoseFrame, x: number, z: number, yaw: number, visYaw: number, steer: number, spin: number, kph: number, boost: boolean) {
  dst.x = x; dst.z = z; dst.wx = from3dX(x); dst.wy = from3dZ(z);
  dst.yaw = yaw; dst.visualYaw = visYaw; dst.steerAngle = steer;
  dst.wheelSpin = spin; dst.speedKph = kph; dst.boostActive = boost;
}

/** Captures a live render/HUD frame from `state` (reuses `out` when supplied for zero-GC rAF loops). */
export function snapshotKartRaceFrame(state: KartRaceState, out?: KartRaceLiveFrame): KartRaceLiveFrame {
  const mk = (): KartPoseFrame => ({ x: 0, z: 0, wx: 0, wy: 0, yaw: 0, visualYaw: 0, steerAngle: 0, wheelSpin: 0, speedKph: 0, boostActive: false });
  const t: KartRaceLiveFrame = out ?? {
    status: state.status, countdownSec: 3, lap: 1, totalLaps: 3, lapSec: 0, totalRaceSec: 0, bestLapSec: null,
    position: 3, wrongWay: false, speedKph: 0, isDrifting: false, driftCharge: 0, turboStage: 0,
    boostActive: false, boostTimer: 0, offTrack: false, player: mk(), rivals: [mk(), mk()],
  };
  t.status = state.status; t.countdownSec = state.countdownSec; t.lap = state.lap; t.totalLaps = 3;
  t.lapSec = state.lapSec; t.totalRaceSec = state.totalRaceSec; t.bestLapSec = state.bestLapSec;
  t.position = state.position; t.wrongWay = state.wrongWay; t.speedKph = Math.round(Math.abs(state.speedKph));
  t.isDrifting = state.isDrifting; t.driftCharge = state.driftCharge; t.turboStage = state.turboStage;
  t.boostActive = state.boostTimer > 0; t.boostTimer = state.boostTimer; t.offTrack = state.offTrack;
  writePose(t.player, state.x, state.z, state.yaw, state.yaw + state.visualSlip, state.smoothedSteer * 0.42, state.wheelSpin, state.speedKph, state.boostTimer > 0);
  const [r0, r1] = state.rivals;
  writePose(t.rivals[0], r0.x, r0.z, r0.yaw, r0.yaw, r0.steerAngle, r0.wheelSpin, r0.speedKph, r0.boostTimer > 0);
  writePose(t.rivals[1], r1.x, r1.z, r1.yaw, r1.yaw, r1.steerAngle, r1.wheelSpin, r1.speedKph, r1.boostTimer > 0);
  return t;
}
