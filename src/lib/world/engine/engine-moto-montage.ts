import {
  setMotoMontageAudioMuted,
  startMotoMontageAudio,
  stopMotoMontageAudio,
  triggerMotoMontageCutWhoosh,
} from "@/lib/world/audio/moto-montage-audio";
import { spawnDust } from "@/lib/world/engine/engine-path-trail";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { emitVehicleHudState, syncActiveMotorcycleAudio } from "@/lib/world/engine/engine-vehicle-hud";
import {
  buildRoadLoopPath,
  EXPRESS_OUTER_CCW_LOOP,
  findLoopDistanceForWorldPoint,
  sampleRoadLoop,
  type PrecomputedRoadLoop,
  type RoadSample,
} from "@/lib/world/outdoors/road-loops";
import { setWorldSoundtrackDuck } from "@/lib/world/sfx";
import { from3dX, from3dZ, SCALE_3D, to3dX, to3dZ } from "@/lib/world/three-room";
import type { WorldMotoMontageState } from "@/lib/world/types";
import {
  createMotoMontageState,
  MOTO_MONTAGE_SHOTS,
  skipMotoMontageShot,
  stepMotoMontage,
  type MotoMontagePoseSample,
} from "@/lib/world/vehicles/moto-montage";
import {
  MOTO_DRIVETRAIN_SPECS,
  stepMotoDrivetrain,
} from "@/lib/world/vehicles/motorcycle-physics";
import { stepVehicleHumpSuspension } from "@/lib/world/vehicles/speed-hump-physics";

let cachedExpressLoop: PrecomputedRoadLoop | null = null;
const loopSampleScratch: RoadSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };
const poseScratch: MotoMontagePoseSample = {
  x3d: 0, y3d: 0, z3d: 0, yaw: 0, lean: 0, speedKph: 0, maxKph: 120, isSport: false,
};

function getMontageCruiseLoop(): PrecomputedRoadLoop {
  if (!cachedExpressLoop) cachedExpressLoop = buildRoadLoopPath(EXPRESS_OUTER_CCW_LOOP);
  return cachedExpressLoop;
}

function buildPoseSample(ctx: EngineContext): MotoMontagePoseSample {
  const v = ctx.activeVehicle;
  if (v?.kind === "motorcycle") {
    poseScratch.x3d = to3dX(ctx.selfAvatar.x);
    poseScratch.y3d = v.humpState.elevationY;
    poseScratch.z3d = to3dZ(ctx.selfAvatar.y);
    poseScratch.yaw = ctx.selfAvatar.yaw + v.drivetrain.driftAngle * 0.45;
    poseScratch.lean = v.drivetrain.leanAngle;
    poseScratch.speedKph = v.drivetrain.speedKph;
    poseScratch.maxKph = MOTO_DRIVETRAIN_SPECS[v.model].maxKph;
    poseScratch.isSport = v.model === "sportsbike";
  }
  return poseScratch;
}

function emitMontageState(ctx: EngineContext, force = false): void {
  const cb = ctx.state.onMotoMontageChange;
  if (!cb) return;
  const m = ctx.motoMontage;
  if (!m) {
    cb(null);
    return;
  }
  const nowMs = performance.now();
  if (!force && nowMs - m.lastHudEmitMs < 65) return;
  m.lastHudEmitMs = nowMs;
  const shot = MOTO_MONTAGE_SHOTS[m.shotIndex]!;
  const snap: WorldMotoMontageState = {
    active: true,
    bikeLabel: m.bikeLabel,
    shotCode: shot.code,
    shotLabel: shot.label,
    shotIndex: m.shotIndex,
    shotCount: MOTO_MONTAGE_SHOTS.length,
    timeScale: Math.round(m.timeScale * 100) / 100,
    cutFlash: m.cutFlash,
    beatPulse: m.beatPulse,
    autoCruise: m.autoCruise,
    muted: m.muted,
    speedKph: ctx.activeVehicle?.kind === "motorcycle" ? Math.round(Math.abs(ctx.activeVehicle.drivetrain.speedKph)) : 0,
    cutSeq: m.cutSeq,
  };
  cb(snap);
}

export function startMotoMontage(ctx: EngineContext): boolean {
  const v = ctx.activeVehicle;
  if (!v || v.kind !== "motorcycle" || ctx.activeInterior) return false;
  if (ctx.motoMontage) return true;

  const autoCruise = Math.abs(v.drivetrain.speedKph) < 18;
  const savedPose = autoCruise
    ? { wx: ctx.selfAvatar.x, wy: ctx.selfAvatar.y, yaw: ctx.selfAvatar.yaw, speedKph: v.drivetrain.speedKph }
    : null;

  const loop = getMontageCruiseLoop();
  const startDist = autoCruise
    ? findLoopDistanceForWorldPoint(loop, 1600, 3690) // Scenic South Baywalk Coastal Expressway!
    : findLoopDistanceForWorldPoint(loop, ctx.selfAvatar.x, ctx.selfAvatar.y);
  const spec = MOTO_DRIVETRAIN_SPECS[v.model];
  const cruiseTargetKph = Math.min(spec.maxKph * 0.78, v.model === "tricycle" ? 56 : 96);

  if (autoCruise) {
    sampleRoadLoop(loop, startDist, loopSampleScratch);
    ctx.selfAvatar.x = from3dX(loopSampleScratch.x);
    ctx.selfAvatar.y = from3dZ(loopSampleScratch.z);
    ctx.selfAvatar.yaw = loopSampleScratch.yaw;
    v.drivetrain.speedKph = cruiseTargetKph * 0.82;
    v.drivetrain.driveMode = "D";
    v.drivetrain.issStandby = false;
  }

  const pose = buildPoseSample(ctx);
  ctx.motoMontage = createMotoMontageState(
    v.entry.displayName,
    autoCruise,
    savedPose,
    pose,
    startDist,
    cruiseTargetKph,
  );
  setWorldSoundtrackDuck(true);
  startMotoMontageAudio(false);
  triggerMotoMontageCutWhoosh();
  emitMontageState(ctx, true);
  return true;
}

export function stopMotoMontage(ctx: EngineContext, restorePose = true): void {
  const m = ctx.motoMontage;
  if (!m) return;
  ctx.motoMontage = null;
  stopMotoMontageAudio();
  setWorldSoundtrackDuck(ctx.activeVehicle !== null);
  ctx.camera.up.set(0, 1, 0);

  if (restorePose && m.autoCruise && m.savedPose && ctx.activeVehicle?.kind === "motorcycle") {
    const v = ctx.activeVehicle;
    ctx.selfAvatar.x = m.savedPose.wx;
    ctx.selfAvatar.y = m.savedPose.wy;
    ctx.selfAvatar.yaw = m.savedPose.yaw;
    v.drivetrain.speedKph = m.savedPose.speedKph;
    v.drivetrain.leanAngle = 0;
    v.drivetrain.driftAngle = 0;
    v.entry.wx = m.savedPose.wx;
    v.entry.wy = m.savedPose.wy;
    v.entry.yaw = m.savedPose.yaw;
    v.entry.rig.group.position.set(to3dX(m.savedPose.wx), 0, to3dZ(m.savedPose.wy));
    v.entry.rig.group.rotation.y = m.savedPose.yaw;
    v.entry.rig.bodyPivot.rotation.set(0, 0, 0);
  }
  emitMontageState(ctx, true);
}

export function toggleMotoMontage(ctx: EngineContext): void {
  if (ctx.motoMontage) stopMotoMontage(ctx, true);
  else startMotoMontage(ctx);
}

export function nextMotoMontageShot(ctx: EngineContext): void {
  if (!ctx.motoMontage || ctx.activeVehicle?.kind !== "motorcycle") return;
  skipMotoMontageShot(ctx.motoMontage, buildPoseSample(ctx), ctx.reducedMotion);
  triggerMotoMontageCutWhoosh();
  emitMontageState(ctx, true);
}

export function toggleMotoMontageMute(ctx: EngineContext): void {
  if (!ctx.motoMontage) return;
  ctx.motoMontage.muted = !ctx.motoMontage.muted;
  setMotoMontageAudioMuted(ctx.motoMontage.muted);
  emitMontageState(ctx, true);
}

/**
 * Steps the active motorcycle montage:
 * - Advances 128 BPM beat clock & velocity speed ramp at real `rawDt`
 * - If auto-cruise showcase is active, smoothly rides the scenic Coastal Expressway loop
 *   at velocity-ramped `simDt` so slow-mo & whip-speed bursts look razor-authentic!
 */
export function stepMotoMontageSim(
  ctx: EngineContext,
  rawDt: number,
  nowMs: number,
): { simDt: number; handledAutoCruise: boolean } {
  const m = ctx.motoMontage;
  const v = ctx.activeVehicle;
  if (!m || !v || v.kind !== "motorcycle" || ctx.activeInterior) {
    if (m) stopMotoMontage(ctx, false);
    return { simDt: rawDt, handledAutoCruise: false };
  }

  const res = stepMotoMontage(m, rawDt, buildPoseSample(ctx), ctx.reducedMotion);
  if (res.didCut) triggerMotoMontageCutWhoosh();
  const simDt = Math.max(0.001, Math.min(0.075, rawDt * m.timeScale));

  if (!m.autoCruise) {
    emitMontageState(ctx, res.didCut);
    return { simDt, handledAutoCruise: false };
  }

  // Auto-Cruise Scenic Showcase along the open Coastal Expressway
  const loop = getMontageCruiseLoop();
  const d = v.drivetrain;
  const spec = MOTO_DRIVETRAIN_SPECS[v.model];
  const speedMs = Math.max(8, (m.cruiseTargetKph / 3.6) * 0.42);
  m.loopDist = (m.loopDist + speedMs * simDt) % loop.totalLength;
  sampleRoadLoop(loop, m.loopDist, loopSampleScratch);

  // Subtle rhythmic weaving lean for motorcycle beauty shots!
  const weave = v.model === "tricycle" ? 0 : Math.sin(m.elapsedSec * 1.35) * 0.42;
  const targetLean = Math.max(-0.46, Math.min(0.46, -loopSampleScratch.turnRate * 0.9 + weave * 0.55));
  const stepRes = stepMotoDrivetrain(d, {
    throttle: 0.72,
    brake: 0,
    driftBrake: 0,
    steer: weave * 0.35,
    dt: simDt,
    nowMs,
    yawDeltaRad: 0,
  });
  d.speedKph = Math.min(spec.maxKph, Math.max(m.cruiseTargetKph * 0.85, m.cruiseTargetKph + Math.sin(m.elapsedSec * 0.9) * 8));
  d.leanAngle += (targetLean - d.leanAngle) * Math.min(1, rawDt * 6);
  d.steerAngle = Math.max(-0.22, Math.min(0.22, -d.leanAngle * 0.32));

  const wx = from3dX(loopSampleScratch.x);
  const wy = from3dZ(loopSampleScratch.z);
  ctx.selfAvatar.x = wx;
  ctx.selfAvatar.y = wy;
  ctx.selfAvatar.yaw = loopSampleScratch.yaw;
  ctx.selfAvatar.isMoving = true;

  const humpRes = stepVehicleHumpSuspension(v.humpState, wx, wy, loopSampleScratch.yaw, d.speedKph, simDt, nowMs, v.model === "tricycle" ? 26 : 22);
  const rig = v.entry.rig;
  v.entry.wx = wx; v.entry.wy = wy; v.entry.yaw = loopSampleScratch.yaw;
  rig.group.position.set(loopSampleScratch.x, humpRes.elevationY, loopSampleScratch.z);
  rig.group.rotation.y = loopSampleScratch.yaw;
  rig.frontForkPivot.rotation.y = d.steerAngle;
  rig.bodyPivot.rotation.z = v.model === "tricycle" ? d.leanAngle * 0.12 : d.leanAngle;
  rig.bodyPivot.rotation.x = -d.pitchAngle - humpRes.pitchRad;
  const wheelSpin = simDt * speedMs * 4.4;
  rig.frontWheel.rotation.x += wheelSpin;
  rig.rearWheel.rotation.x += wheelSpin;
  rig.headlightMat.emissiveIntensity = ctx.currentSky.isNight ? 3.2 : 1.8;
  rig.taillightMat.emissiveIntensity = 1.4;
  rig.headlightBeamMesh.visible = ctx.currentSky.isNight || ctx.currentSky.phase === "uwian";

  ctx.sprintDustAcc += simDt;
  if (ctx.sprintDustAcc > 0.11) {
    ctx.sprintDustAcc = 0;
    spawnDust(ctx, wx, wy, 1);
  }
  syncActiveMotorcycleAudio(ctx, stepRes);
  emitVehicleHudState(ctx);
  emitMontageState(ctx, res.didCut);
  void SCALE_3D;
  return { simDt, handledAutoCruise: true };
}
