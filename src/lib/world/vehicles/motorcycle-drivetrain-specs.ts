import type { MotorcycleModelId } from "@/lib/world/outdoors/motorcycle-specs";

export type MotoTurnSignal = "off" | "left" | "right" | "hazard";
export type MotoRideMode = "T-MODE" | "S-MODE" | "STREET" | "TRACK" | "ECO";
export type MotoDriveMode = "D" | "N" | "R";
export type MotoStarterType = "acg" | "smg" | "geared";

export interface MotoDrivetrainSpec {
  readonly model: MotorcycleModelId;
  readonly transmission: "cvt" | "yecvt" | "manual-6";
  readonly starterType: MotoStarterType;
  readonly displacementCc: number;
  readonly maxKph: number;
  readonly idleRpm: number;
  readonly engageRpm: number;
  readonly cvtStallRpm: number;
  readonly cvtOverdriveKph: number;
  readonly clutchDisengageKph: number;
  readonly vvaRpm: number | null;
  readonly shiftLightRpm: number | null;
  readonly redlineRpm: number;
  readonly accelKphPerSec: number;
  readonly brakeKphPerSec: number;
  readonly gearMaxKph: readonly number[];
  readonly hasIss: boolean;
  readonly hasTcs: boolean;
  readonly hasAbs: boolean;
  readonly defaultMode: MotoRideMode;
}

export const MOTO_DRIVETRAIN_SPECS: Record<MotorcycleModelId, MotoDrivetrainSpec> = {
  pcx: {
    model: "pcx",
    transmission: "cvt",
    starterType: "acg",
    displacementCc: 157,
    maxKph: 118,
    idleRpm: 1650,
    engageRpm: 2900,
    cvtStallRpm: 5600,
    cvtOverdriveKph: 80,
    clutchDisengageKph: 18,
    vvaRpm: null,
    shiftLightRpm: null,
    redlineRpm: 9000,
    accelKphPerSec: 27,
    brakeKphPerSec: 68,
    gearMaxKph: [],
    hasIss: true,
    hasTcs: true,
    hasAbs: true,
    defaultMode: "ECO",
  },
  aerox: {
    model: "aerox",
    transmission: "cvt",
    starterType: "smg",
    displacementCc: 155,
    maxKph: 124,
    idleRpm: 1700,
    engageRpm: 3200,
    cvtStallRpm: 6650,
    cvtOverdriveKph: 84,
    clutchDisengageKph: 21,
    vvaRpm: 6000,
    shiftLightRpm: null,
    redlineRpm: 9500,
    accelKphPerSec: 31,
    brakeKphPerSec: 72,
    gearMaxKph: [],
    hasIss: true,
    hasTcs: true,
    hasAbs: true,
    defaultMode: "S-MODE",
  },
  click160: {
    model: "click160",
    transmission: "cvt",
    starterType: "acg",
    displacementCc: 157,
    maxKph: 115,
    idleRpm: 1650,
    engageRpm: 3000,
    cvtStallRpm: 5950,
    cvtOverdriveKph: 76,
    clutchDisengageKph: 19,
    vvaRpm: null,
    shiftLightRpm: null,
    redlineRpm: 9000,
    accelKphPerSec: 29,
    brakeKphPerSec: 66,
    gearMaxKph: [],
    hasIss: true,
    hasTcs: false,
    hasAbs: true,
    defaultMode: "ECO",
  },
  nmax: {
    model: "nmax",
    transmission: "yecvt",
    starterType: "smg",
    displacementCc: 155,
    maxKph: 122,
    idleRpm: 1650,
    engageRpm: 2950,
    cvtStallRpm: 5400,
    cvtOverdriveKph: 82,
    clutchDisengageKph: 17,
    vvaRpm: 6000,
    shiftLightRpm: null,
    redlineRpm: 9500,
    accelKphPerSec: 29,
    brakeKphPerSec: 70,
    gearMaxKph: [],
    hasIss: true,
    hasTcs: true,
    hasAbs: true,
    defaultMode: "T-MODE",
  },
  sportsbike: {
    model: "sportsbike",
    transmission: "manual-6",
    starterType: "geared",
    displacementCc: 155,
    maxKph: 145,
    idleRpm: 1500,
    engageRpm: 2600,
    cvtStallRpm: 0,
    cvtOverdriveKph: 0,
    clutchDisengageKph: 0,
    vvaRpm: 7400,
    shiftLightRpm: 10200,
    redlineRpm: 11500,
    accelKphPerSec: 38,
    brakeKphPerSec: 84,
    gearMaxKph: [0, 44, 70, 94, 116, 132, 145],
    hasIss: false,
    hasTcs: true,
    hasAbs: true,
    defaultMode: "STREET",
  },
  tricycle: {
    model: "tricycle",
    transmission: "cvt",
    starterType: "geared",
    displacementCc: 125,
    maxKph: 78,
    idleRpm: 1350,
    engageRpm: 2400,
    cvtStallRpm: 4600,
    cvtOverdriveKph: 58,
    clutchDisengageKph: 14,
    vvaRpm: null,
    shiftLightRpm: null,
    redlineRpm: 8500,
    accelKphPerSec: 21,
    brakeKphPerSec: 58,
    gearMaxKph: [],
    hasIss: false,
    hasTcs: false,
    hasAbs: false,
    defaultMode: "ECO",
  },
};

export interface MotorcycleDrivetrainState {
  readonly model: MotorcycleModelId;
  speedKph: number;
  rpm: number;
  gear: number;
  driveMode: MotoDriveMode;
  autoShift: boolean;
  yShiftLevel: 0 | 1 | 2 | 3;
  rideMode: MotoRideMode;
  issEnabled: boolean;
  issStandby: boolean;
  stoppedSec: number;
  tcsEnabled: boolean;
  tcsIntervening: boolean;
  highBeam: boolean;
  turnSignal: MotoTurnSignal;
  signalBlinkOn: boolean;
  signalTurnAccum: number;
  smoothedSteer: number;
  leanAngle: number;
  steerAngle: number;
  pitchAngle: number;
  driftAngle: number;
  driftIntensity: number;
  isDrifting: boolean;
  driftExitBoostSec: number;
  braking: boolean;
  throttle: number;
  prevThrottle: number;
  vvaActive: boolean;
  shiftLight: boolean;
  fuelPct: number;
  tripKm: number;
  odoKm: number;
  kmPerL: number;
  batteryV: number;
  lapSec: number;
  bestLapSec: number | null;
  lastShiftMs: number;
  /** Signed acoustic/mechanical engine load (-1 = overrun engine braking, 0 = idle/coast, +1 = WOT). */
  engineLoad: number;
  /** Centrifugal/manual clutch coupling (0 = open/free-rev, 1 = fully locked to rear wheel). */
  clutchEngaged: number;
  /** Continuous CVT/YECVT pulley ratio (2.45 low gear -> 0.84 overdrive). */
  variatorRatio: number;
  /** YECVT electric actuator motor activity (0..1) during ratio changes and Y-Shift steps. */
  yecvtActuatorSpeed: number;
  /** Remaining seconds of ECU quickshifter ignition cut on full-throttle manual upshifts. */
  ignitionCutSec: number;
  /** True during hard ECU fuel/ignition-cut pulses at redline. */
  revLimiterCut: boolean;
  /** Remaining seconds of realistic post-startup RPM flare settling down to idle. */
  starterFlareSec: number;
}

export function createInitialMotoDrivetrain(
  model: MotorcycleModelId,
): MotorcycleDrivetrainState {
  const spec = MOTO_DRIVETRAIN_SPECS[model];
  const baseOdo: Record<MotorcycleModelId, number> = {
    pcx: 4218,
    aerox: 3186,
    click160: 5642,
    nmax: 1482,
    sportsbike: 2394,
    tricycle: 18420,
  };
  return {
    model,
    speedKph: 0,
    rpm: spec.idleRpm,
    gear: 1,
    driveMode: "D",
    autoShift: spec.transmission !== "manual-6",
    yShiftLevel: 0,
    rideMode: spec.defaultMode,
    issEnabled: spec.hasIss,
    issStandby: false,
    stoppedSec: 0,
    tcsEnabled: spec.hasTcs,
    tcsIntervening: false,
    highBeam: false,
    turnSignal: "off",
    signalBlinkOn: false,
    signalTurnAccum: 0,
    smoothedSteer: 0,
    leanAngle: 0,
    steerAngle: 0,
    pitchAngle: 0,
    driftAngle: 0,
    driftIntensity: 0,
    isDrifting: false,
    driftExitBoostSec: 0,
    braking: false,
    throttle: 0,
    prevThrottle: 0,
    vvaActive: false,
    shiftLight: false,
    fuelPct: 86,
    tripKm: 1.4,
    odoKm: baseOdo[model],
    kmPerL: 44.5,
    batteryV: 14.1,
    lapSec: 0,
    bestLapSec: null,
    lastShiftMs: 0,
    engineLoad: 0,
    clutchEngaged: spec.transmission === "manual-6" ? 1 : 0,
    variatorRatio: 2.45,
    yecvtActuatorSpeed: 0,
    ignitionCutSec: 0,
    revLimiterCut: false,
    starterFlareSec: spec.starterType === "geared" ? 0.55 : 0.34,
  };
}

export function kphToWorldPxPerSec(kph: number): number {
  return kph * 6.8;
}

function monotonicNowMs(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

export function setMotoDriveMode(
  state: MotorcycleDrivetrainState,
  mode: MotoDriveMode,
  nowMs = monotonicNowMs(),
): { changed: boolean; callout: string | null } {
  if (state.driveMode === mode) return { changed: false, callout: null };
  const spec = MOTO_DRIVETRAIN_SPECS[state.model];
  if (mode === "R" && state.speedKph > 8) {
    return { changed: false, callout: "Slow down first for Reverse (R)" };
  }
  if (mode === "D" && state.speedKph < -8) {
    return { changed: false, callout: "Stop first before shifting Drive (D)" };
  }
  state.driveMode = mode;
  state.lastShiftMs = nowMs;
  if (mode === "N") {
    if (spec.transmission === "manual-6") state.gear = 0;
    state.isDrifting = false;
    return { changed: true, callout: "Neutral (N) · Free Rev" };
  }
  if (mode === "R") {
    if (spec.transmission === "manual-6") state.gear = 0;
    state.isDrifting = false;
    state.speedKph = Math.min(0, state.speedKph);
    return { changed: true, callout: "Reverse (R)" };
  }
  if (spec.transmission === "manual-6" && state.gear === 0) state.gear = 1;
  state.speedKph = Math.max(0, state.speedKph);
  return {
    changed: true,
    callout: spec.transmission === "manual-6" ? `Drive · Gear ${state.gear}` : "Drive (D)",
  };
}

export function shiftMotoGear(
  state: MotorcycleDrivetrainState,
  delta: 1 | -1,
  nowMs = monotonicNowMs(),
): { shifted: boolean; pop: boolean; callout: string | null } {
  const spec = MOTO_DRIVETRAIN_SPECS[state.model];
  if (spec.transmission === "manual-6") {
    if (state.driveMode === "R" && delta === 1) {
      const res = setMotoDriveMode(state, "N", nowMs);
      return { shifted: res.changed, pop: false, callout: res.callout };
    }
    if (state.driveMode === "N" && delta === -1 && Math.abs(state.speedKph) <= 8) {
      const res = setMotoDriveMode(state, "R", nowMs);
      return { shifted: res.changed, pop: false, callout: res.callout };
    }
    const minGear = state.speedKph < 4 ? 0 : 1;
    const next = Math.max(minGear, Math.min(6, state.gear + delta));
    if (next === state.gear) return { shifted: false, pop: false, callout: null };
    state.gear = next;
    state.driveMode = next === 0 ? "N" : "D";
    state.lastShiftMs = nowMs;
    if (next > 0) {
      const cap = spec.gearMaxKph[next] ?? spec.maxKph;
      const ratio = Math.min(1, Math.max(0, state.speedKph) / cap);
      state.rpm = Math.max(spec.idleRpm, spec.engageRpm + ratio * (spec.redlineRpm - spec.engageRpm));
      if (delta === -1) {
        state.rpm = Math.min(spec.redlineRpm - 250, state.rpm + 1450);
      } else if (state.speedKph > 16 && state.throttle > 0.22) {
        // Real R15M Quickshifter cuts ignition for ~68ms during full-throttle upshifts
        state.ignitionCutSec = 0.068;
      }
    } else {
      state.rpm = spec.idleRpm;
    }
    const label = next === 0 ? "Neutral (N)" : `Gear ${next}`;
    return { shifted: true, pop: state.speedKph > 16, callout: delta > 0 ? `QS ↑ ${label}` : `Blip ↓ ${label}` };
  }

  if (spec.transmission === "yecvt") {
    const nextLevel = Math.max(0, Math.min(3, state.yShiftLevel - delta)) as 0 | 1 | 2 | 3;
    if (nextLevel === state.yShiftLevel) return { shifted: false, pop: false, callout: null };
    state.yShiftLevel = nextLevel;
    state.lastShiftMs = nowMs;
    state.yecvtActuatorSpeed = Math.min(1, Math.max(state.yecvtActuatorSpeed, 0.92));
    return {
      shifted: true,
      pop: nextLevel > 0 && state.speedKph > 12,
      callout: nextLevel === 0 ? "Y-Shift Off" : `Y-Shift LV.${nextLevel}`,
    };
  }
  return { shifted: false, pop: false, callout: null };
}

export function toggleMotoShiftAssist(state: MotorcycleDrivetrainState): string {
  const spec = MOTO_DRIVETRAIN_SPECS[state.model];
  if (spec.transmission !== "manual-6") return "CVT Automatic";
  state.autoShift = !state.autoShift;
  return state.autoShift ? "Auto Quick-Shift ON" : "6-Speed Manual Mode";
}

export function toggleMotoFeature(state: MotorcycleDrivetrainState): string {
  const spec = MOTO_DRIVETRAIN_SPECS[state.model];
  if (state.model === "sportsbike") {
    state.rideMode = state.rideMode === "STREET" ? "TRACK" : "STREET";
    return `R15 ${state.rideMode} Mode`;
  }
  if (state.model === "nmax") {
    state.rideMode = state.rideMode === "T-MODE" ? "S-MODE" : "T-MODE";
    state.yecvtActuatorSpeed = 0.85;
    return `NMAX ${state.rideMode}`;
  }
  if (spec.hasIss) {
    state.issEnabled = !state.issEnabled;
    if (!state.issEnabled) state.issStandby = false;
    return state.issEnabled ? "Idling Stop (ISS) ON" : "Idling Stop OFF";
  }
  if (spec.hasTcs) {
    state.tcsEnabled = !state.tcsEnabled;
    return state.tcsEnabled ? "TCS Traction ON" : "TCS OFF";
  }
  return "Standard";
}

export function toggleMotoSignal(
  state: MotorcycleDrivetrainState,
  dir: Exclude<MotoTurnSignal, "off">,
): MotoTurnSignal {
  state.turnSignal = state.turnSignal === dir ? "off" : dir;
  state.signalTurnAccum = 0;
  return state.turnSignal;
}

export function toggleMotoHighBeam(state: MotorcycleDrivetrainState): boolean {
  state.highBeam = !state.highBeam;
  return state.highBeam;
}
