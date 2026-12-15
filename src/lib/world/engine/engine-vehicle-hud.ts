import {
  playMotoClutchClackSfx,
  playMotoDecelPopSfx,
  playMotoShiftPopSfx,
  playMotoStarterSfx,
  playMotoVvaClickSfx,
  playSignalTickSfx,
  updateMotoAudio,
} from "@/lib/world/audio/moto-audio-engine";
import { spawnDust } from "@/lib/world/engine/engine-path-trail";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { triggerWorldHaptic } from "@/lib/world/game-feel";
import { getWorldDistrictName } from "@/lib/world/layout";
import { MOTORCYCLE_MODEL_SPECS } from "@/lib/world/outdoors/street-motorcycles";
import { playWorldChime } from "@/lib/world/sfx";
import type { WorldVehicleHudState } from "@/lib/world/types";
import {
  MOTO_DRIVETRAIN_SPECS,
  setMotoDriveMode,
  shiftMotoGear,
  toggleMotoFeature,
  toggleMotoHighBeam,
  toggleMotoShiftAssist,
  toggleMotoSignal,
  type MotoDriveMode,
  type MotoStepResult,
  type MotoTurnSignal,
} from "@/lib/world/vehicles/motorcycle-physics";

export function buildVehicleHudState(ctx: EngineContext): WorldVehicleHudState | null {
  const v = ctx.activeVehicle;
  if (!v) return null;
  if (v.kind === "motorcycle") {
    const spec = MOTORCYCLE_MODEL_SPECS[v.model];
    const dtSpec = MOTO_DRIVETRAIN_SPECS[v.model];
    const d = v.drivetrain;
    return {
      kind: "motorcycle",
      label: spec.displayName,
      sublabel: spec.category,
      speedKph: Math.round(d.speedKph),
      modelId: v.model,
      rpm: Math.round(d.rpm),
      redlineRpm: dtSpec.redlineRpm,
      maxKph: dtSpec.maxKph,
      gear: d.gear,
      driveMode: d.driveMode,
      transmission: dtSpec.transmission,
      autoShift: d.autoShift,
      vvaActive: d.vvaActive,
      shiftLight: d.shiftLight,
      turnSignal: d.turnSignal,
      signalBlinkOn: d.signalBlinkOn,
      highBeam: d.highBeam,
      issEnabled: d.issEnabled,
      issStandby: d.issStandby,
      tcsEnabled: d.tcsEnabled,
      tcsIntervening: d.tcsIntervening,
      rideMode: d.rideMode,
      yShiftLevel: d.yShiftLevel,
      fuelPct: d.fuelPct,
      tripKm: d.tripKm,
      odoKm: d.odoKm,
      kmPerL: d.kmPerL,
      batteryV: d.batteryV,
      throttlePct: Math.round(d.throttle * 100),
      leanDeg: Math.round(Math.abs((d.leanAngle * 180) / Math.PI)),
      braking: d.braking,
      isDrifting: d.isDrifting,
      lapSec: d.lapSec,
      bestLapSec: d.bestLapSec,
      districtName: getWorldDistrictName(ctx.selfAvatar.x, ctx.selfAvatar.y),
    };
  }
  const j = ctx.outdoors.getJeepneyState();
  return {
    kind: "jeepney",
    label: "BAYAN Jeepney",
    sublabel: j.destinationLabel ? `To ${j.destinationLabel}` : "Island Ring Loop",
    speedKph: j.moving ? 28 : 0,
    jeepDestinationId: j.destinationId,
    jeepDestinationLabel: j.destinationLabel,
    jeepDistanceRemainingM: j.distanceRemainingM,
    jeepLiveryLabel: j.liveryLabel,
  };
}

const lastVehicleHudSig = new WeakMap<EngineContext, string>();

function vehicleHudSignature(state: ReturnType<typeof buildVehicleHudState>): string {
  if (!state) return "none";
  if (state.kind === "jeepney") {
    return `j|${state.speedKph}|${state.jeepDestinationId ?? ""}|${state.jeepDistanceRemainingM ?? 0}|${state.jeepLiveryLabel ?? ""}`;
  }
  return `m|${state.modelId}|${state.speedKph}|${state.rpm}|${state.gear}|${state.driveMode}|${state.autoShift ? 1 : 0}|${state.rideMode ?? ""}|${state.yShiftLevel ?? 0}|${state.vvaActive ? 1 : 0}|${state.shiftLight ? 1 : 0}|${state.turnSignal ?? ""}|${state.signalBlinkOn ? 1 : 0}|${state.issStandby ? 1 : 0}|${state.tcsIntervening ? 1 : 0}|${state.isDrifting ? 1 : 0}|${state.highBeam ? 1 : 0}|${state.braking ? 1 : 0}|${state.districtName ?? ""}`;
}

export function emitVehicleHudState(ctx: EngineContext, force = false): void {
  const now = performance.now();
  if (!force && now - ctx.lastVehicleHudMs < 75) return;
  const next = buildVehicleHudState(ctx);
  const sig = vehicleHudSignature(next);
  if (!force && lastVehicleHudSig.get(ctx) === sig) return;
  lastVehicleHudSig.set(ctx, sig);
  ctx.lastVehicleHudMs = now;
  ctx.state.onVehicleChange?.(next);
}

export function setActiveMotorcycleDriveMode(
  ctx: EngineContext,
  mode: MotoDriveMode,
): void {
  const v = ctx.activeVehicle;
  if (v?.kind !== "motorcycle") return;
  const res = setMotoDriveMode(v.drivetrain, mode, performance.now());
  if (res.callout) {
    ctx.selfAvatar.chatText = res.callout;
    ctx.selfAvatar.chatExpiresAt = Date.now() + 2000;
  }
  if (!res.changed) return;
  playWorldChime(mode === "D" ? 760 : mode === "N" ? 640 : 520);
  emitVehicleHudState(ctx, true);
}

export function shiftActiveMotorcycleGear(ctx: EngineContext, delta: 1 | -1): void {
  const v = ctx.activeVehicle;
  if (v?.kind !== "motorcycle") return;
  const res = shiftMotoGear(v.drivetrain, delta, performance.now());
  if (!res.shifted) return;
  if (res.pop || v.model === "nmax") {
    playMotoShiftPopSfx(delta > 0, v.model);
    if (res.pop) spawnDust(ctx, ctx.selfAvatar.x, ctx.selfAvatar.y, 2);
  } else {
    playMotoShiftPopSfx(delta > 0, v.model);
  }
  emitVehicleHudState(ctx, true);
}

/** Feeds drivetrain physics telemetry & one-shot mechanical events into the Web Audio motorcycle engine. */
export function syncActiveMotorcycleAudio(
  ctx: EngineContext,
  stepRes: MotoStepResult,
): void {
  const v = ctx.activeVehicle;
  if (v?.kind !== "motorcycle") return;
  const d = v.drivetrain;
  const dtSpec = MOTO_DRIVETRAIN_SPECS[v.model];
  const isFirstPerson = ctx.state.cameraMode === "first-person";

  if (stepRes.issWokeUp) playMotoStarterSfx(dtSpec.starterType);
  if (stepRes.autoShifted && d.speedKph > 15) {
    playMotoShiftPopSfx(true, v.model);
    triggerWorldHaptic("shift", ctx.reducedMotion);
    spawnDust(ctx, ctx.selfAvatar.x, ctx.selfAvatar.y, 1);
  }
  if (stepRes.decelPop) playMotoDecelPopSfx(v.model);
  if (stepRes.vvaJustEngaged && isFirstPerson) playMotoVvaClickSfx();
  if (stepRes.clutchClack) playMotoClutchClackSfx();

  updateMotoAudio({
    model: v.model,
    rpm: d.rpm,
    redlineRpm: dtSpec.redlineRpm,
    speedKph: d.speedKph,
    throttle: d.throttle,
    vvaActive: d.vvaActive,
    issStandby: d.issStandby,
    yShiftLevel: d.yShiftLevel,
    driftIntensity: d.driftIntensity,
    engineLoad: d.engineLoad,
    clutchEngaged: d.clutchEngaged,
    yecvtActuatorSpeed: d.yecvtActuatorSpeed,
    ignitionCut: d.ignitionCutSec > 0 || d.revLimiterCut,
    isFirstPerson,
    quality: ctx.activeQuality,
  });
}

export function toggleActiveMotorcycleShiftAssist(ctx: EngineContext): void {
  const v = ctx.activeVehicle;
  if (v?.kind !== "motorcycle") return;
  const label = toggleMotoShiftAssist(v.drivetrain);
  ctx.selfAvatar.chatText = label;
  ctx.selfAvatar.chatExpiresAt = Date.now() + 2200;
  playWorldChime(700);
  emitVehicleHudState(ctx, true);
}

export function toggleActiveMotorcycleFeature(ctx: EngineContext): void {
  const v = ctx.activeVehicle;
  if (v?.kind !== "motorcycle") return;
  const label = toggleMotoFeature(v.drivetrain);
  ctx.selfAvatar.chatText = label;
  ctx.selfAvatar.chatExpiresAt = Date.now() + 2200;
  playWorldChime(680);
  emitVehicleHudState(ctx, true);
}

export function toggleActiveMotorcycleSignal(
  ctx: EngineContext,
  dir: Exclude<MotoTurnSignal, "off">,
): void {
  const v = ctx.activeVehicle;
  if (v?.kind !== "motorcycle") return;
  toggleMotoSignal(v.drivetrain, dir);
  playSignalTickSfx(true);
  emitVehicleHudState(ctx, true);
}

export function toggleActiveMotorcycleHighBeam(ctx: EngineContext): void {
  const v = ctx.activeVehicle;
  if (v?.kind !== "motorcycle") return;
  toggleMotoHighBeam(v.drivetrain);
  playWorldChime(v.drivetrain.highBeam ? 860 : 620);
  emitVehicleHudState(ctx, true);
}

export function cycleActiveJeepneyLivery(ctx: EngineContext): void {
  const next = ctx.outdoors.cycleJeepneyLivery();
  ctx.selfAvatar.chatText = `Bagong jeep skin: ${next.liveryLabel}!`;
  ctx.selfAvatar.chatExpiresAt = Date.now() + 2600;
  playWorldChime(780);
  emitVehicleHudState(ctx, true);
}
