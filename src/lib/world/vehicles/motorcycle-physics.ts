import type { MotorcycleModelId } from "@/lib/world/outdoors/motorcycle-specs";

export type MotoTurnSignal = "off" | "left" | "right" | "hazard";
export type MotoRideMode = "T-MODE" | "S-MODE" | "STREET" | "TRACK" | "ECO";

export interface MotoDrivetrainSpec {
  readonly model: MotorcycleModelId;
  readonly transmission: "cvt" | "yecvt" | "manual-6";
  readonly displacementCc: number;
  readonly maxKph: number;
  readonly idleRpm: number;
  readonly engageRpm: number;
  readonly vvaRpm: number | null;
  readonly shiftLightRpm: number | null;
  readonly redlineRpm: number;
  /** Peak acceleration in KPH/sec in optimal powerband. */
  readonly accelKphPerSec: number;
  readonly brakeKphPerSec: number;
  /** Gear max speeds in KPH for 6-speed manual (`[N, 1, 2, 3, 4, 5, 6]`). */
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
    displacementCc: 157,
    maxKph: 118,
    idleRpm: 1650,
    engageRpm: 2900,
    vvaRpm: null,
    shiftLightRpm: null,
    redlineRpm: 9000,
    accelKphPerSec: 26,
    brakeKphPerSec: 64,
    gearMaxKph: [],
    hasIss: true,
    hasTcs: true,
    hasAbs: true,
    defaultMode: "ECO",
  },
  aerox: {
    model: "aerox",
    transmission: "cvt",
    displacementCc: 155,
    maxKph: 124,
    idleRpm: 1700,
    engageRpm: 3200,
    vvaRpm: 6000,
    shiftLightRpm: null,
    redlineRpm: 9500,
    accelKphPerSec: 30,
    brakeKphPerSec: 68,
    gearMaxKph: [],
    hasIss: true,
    hasTcs: true,
    hasAbs: true,
    defaultMode: "S-MODE",
  },
  click160: {
    model: "click160",
    transmission: "cvt",
    displacementCc: 157,
    maxKph: 115,
    idleRpm: 1650,
    engageRpm: 3000,
    vvaRpm: null,
    shiftLightRpm: null,
    redlineRpm: 9000,
    accelKphPerSec: 28,
    brakeKphPerSec: 62,
    gearMaxKph: [],
    hasIss: true,
    hasTcs: false,
    hasAbs: true,
    defaultMode: "ECO",
  },
  nmax: {
    model: "nmax",
    transmission: "yecvt",
    displacementCc: 155,
    maxKph: 122,
    idleRpm: 1650,
    engageRpm: 2950,
    vvaRpm: 6000,
    shiftLightRpm: null,
    redlineRpm: 9500,
    accelKphPerSec: 28,
    brakeKphPerSec: 66,
    gearMaxKph: [],
    hasIss: true,
    hasTcs: true,
    hasAbs: true,
    defaultMode: "T-MODE",
  },
  sportsbike: {
    model: "sportsbike",
    transmission: "manual-6",
    displacementCc: 155,
    maxKph: 145,
    idleRpm: 1500,
    engageRpm: 2600,
    vvaRpm: 7400,
    shiftLightRpm: 10200,
    redlineRpm: 11500,
    accelKphPerSec: 36,
    brakeKphPerSec: 78,
    gearMaxKph: [0, 44, 70, 94, 116, 132, 145],
    hasIss: false,
    hasTcs: true,
    hasAbs: true,
    defaultMode: "STREET",
  },
};

export interface MotorcycleDrivetrainState {
  readonly model: MotorcycleModelId;
  /** Signed speed in KPH (negative only when foot-walking reverse at <= 6 KPH). */
  speedKph: number;
  rpm: number;
  /** 0 = Neutral, 1..6 for manual R15; always 1 for CVT scooters. */
  gear: number;
  /** Manual shifting enabled by default on R15; toggleable to Auto Assist anytime. */
  autoShift: boolean;
  /** Yamaha NMAX YECVT Y-Shift level (0 = Off, 1 = Low, 2 = Med, 3 = High). */
  yShiftLevel: 0 | 1 | 2 | 3;
  rideMode: MotoRideMode;
  issEnabled: boolean;
  issStandby: boolean;
  stoppedSec: number;
  tcsEnabled: boolean;
  highBeam: boolean;
  turnSignal: MotoTurnSignal;
  signalBlinkOn: boolean;
  signalTurnAccum: number;
  leanAngle: number;
  steerAngle: number;
  /** Positive = acceleration squat/lift; negative = braking front-fork nose-dive. */
  pitchAngle: number;
  braking: boolean;
  throttle: number;
  vvaActive: boolean;
  shiftLight: boolean;
  fuelPct: number;
  tripKm: number;
  kmPerL: number;
  batteryV: number;
  lastShiftMs: number;
}

export function createInitialMotoDrivetrain(
  model: MotorcycleModelId,
): MotorcycleDrivetrainState {
  const spec = MOTO_DRIVETRAIN_SPECS[model];
  return {
    model,
    speedKph: 0,
    rpm: spec.idleRpm,
    gear: spec.transmission === "manual-6" ? 1 : 1,
    autoShift: spec.transmission !== "manual-6",
    yShiftLevel: 0,
    rideMode: spec.defaultMode,
    issEnabled: spec.hasIss,
    issStandby: false,
    stoppedSec: 0,
    tcsEnabled: spec.hasTcs,
    highBeam: false,
    turnSignal: "off",
    signalBlinkOn: false,
    signalTurnAccum: 0,
    leanAngle: 0,
    steerAngle: 0,
    pitchAngle: 0,
    braking: false,
    throttle: 0,
    vvaActive: false,
    shiftLight: false,
    fuelPct: 86,
    tripKm: 1.4,
    kmPerL: 44.5,
    batteryV: 14.1,
    lastShiftMs: 0,
  };
}

/** Converts real-life KPH to logical world px/sec scaled comfortably for our 3200x2200 town. */
export function kphToWorldPxPerSec(kph: number): number {
  return kph * 6.4;
}

/** Shifts manual 6-speed gearbox (R15) or Yamaha NMAX YECVT Y-Shift kick (0..3). */
export function shiftMotoGear(
  state: MotorcycleDrivetrainState,
  delta: 1 | -1,
  nowMs = Date.now(),
): { shifted: boolean; pop: boolean; callout: string | null } {
  const spec = MOTO_DRIVETRAIN_SPECS[state.model];
  if (spec.transmission === "manual-6") {
    const minGear = state.speedKph < 4 ? 0 : 1;
    const next = Math.max(minGear, Math.min(6, state.gear + delta));
    if (next === state.gear) return { shifted: false, pop: false, callout: null };
    state.gear = next;
    state.lastShiftMs = nowMs;
    if (next > 0) {
      const cap = spec.gearMaxKph[next] ?? spec.maxKph;
      const ratio = Math.min(1, Math.max(0, state.speedKph) / cap);
      state.rpm = Math.max(spec.idleRpm, spec.engageRpm + ratio * (spec.redlineRpm - spec.engageRpm));
      // Quick-Shifter upshift pop or slipper-clutch downshift rev-match blip!
      if (delta === -1) state.rpm = Math.min(spec.redlineRpm - 300, state.rpm + 1350);
    } else {
      state.rpm = spec.idleRpm;
    }
    const label = next === 0 ? "Neutral (N)" : `Gear ${next}`;
    return { shifted: true, pop: state.speedKph > 16, callout: delta > 0 ? `QS ↑ ${label}` : `Blip ↓ ${label}` };
  }

  if (spec.transmission === "yecvt") {
    // Yamaha NMAX Turbo Y-Shift: Q kicks downshift boost (1->2->3), E relaxes back to smooth CVT
    const nextLevel = Math.max(0, Math.min(3, state.yShiftLevel - delta)) as 0 | 1 | 2 | 3;
    if (nextLevel === state.yShiftLevel) return { shifted: false, pop: false, callout: null };
    state.yShiftLevel = nextLevel;
    state.lastShiftMs = nowMs;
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

export interface MotoStepResult {
  readonly worldSpeedPx: number;
  readonly steerRateRad: number;
  readonly autoShifted: boolean;
  readonly issWokeUp: boolean;
  readonly hardBraking: boolean;
}

/**
 * Advances realistic motorcycle speed, RPM, CVT/6-speed torque curves, VVA surge,
 * ISS idling stop, counter-lean banking, and suspension pitch for one simulation frame.
 */
export function stepMotoDrivetrain(
  state: MotorcycleDrivetrainState,
  input: {
    throttle: number; // 0..1
    brake: number; // 0..1
    steer: number; // -1 (right) .. +1 (left)
    dt: number;
    nowMs: number;
    yawDeltaRad?: number;
  },
): MotoStepResult {
  const spec = MOTO_DRIVETRAIN_SPECS[state.model];
  const dt = Math.min(0.05, Math.max(0.001, input.dt));
  const throttle = Math.max(0, Math.min(1, input.throttle));
  const brake = Math.max(0, Math.min(1, input.brake));
  state.throttle = throttle;

  let issWokeUp = false;
  let autoShifted = false;

  // Idling Stop System (ISS / SSS): cleanly shuts off engine when stopped > 2.6s, wakes instantly on twist!
  if (spec.hasIss && state.issEnabled && Math.abs(state.speedKph) < 0.6 && throttle < 0.05) {
    state.stoppedSec += dt;
    if (state.stoppedSec >= 2.6) state.issStandby = true;
  } else {
    if (state.issStandby && throttle >= 0.05) issWokeUp = true;
    state.stoppedSec = 0;
    state.issStandby = false;
  }

  // Wake R15 out of Neutral automatically if player twists throttle while in Auto Shift Assist
  if (spec.transmission === "manual-6" && state.gear === 0 && throttle > 0.1 && state.autoShift) {
    state.gear = 1;
    autoShifted = true;
  }

  let accelKph = 0;
  const speedRatio = Math.min(1, Math.max(0, state.speedKph) / spec.maxKph);
  const aeroDrag = 3.2 + speedRatio * speedRatio * 18.5;

  if (throttle > 0.02) {
    if (spec.transmission === "manual-6") {
      if (state.gear === 0) {
        // Free-revving in Neutral!
        const targetN = spec.idleRpm + throttle * (spec.redlineRpm - spec.idleRpm - 600);
        state.rpm += (targetN - state.rpm) * Math.min(1, dt * 11);
      } else {
        const gearTop = spec.gearMaxKph[state.gear] ?? spec.maxKph;
        const prevTop = state.gear > 1 ? (spec.gearMaxKph[state.gear - 1] ?? 0) * 0.68 : 0;
        const gearSpan = Math.max(18, gearTop - prevTop);
        const gearNorm = Math.max(0, Math.min(1.06, (state.speedKph - prevTop) / gearSpan));
        const powerBand = 0.72 + Math.sin(Math.min(1, gearNorm) * Math.PI) * 0.42;
        const vvaBoost = state.vvaActive ? 1.14 : 1.0;
        const gearLeverage = 1.48 - state.gear * 0.11;
        const hitLimiter = state.speedKph >= gearTop - 0.5;
        accelKph = hitLimiter
          ? -2
          : throttle * spec.accelKphPerSec * gearLeverage * powerBand * vvaBoost - aeroDrag;
      }
    } else {
      // CVT / Yamaha YECVT acceleration curve
      const modeMult =
        state.rideMode === "S-MODE" ? 1.12 : state.rideMode === "T-MODE" ? 0.94 : 1.0;
      const yShiftBoost = spec.transmission === "yecvt" ? 1 + state.yShiftLevel * 0.08 : 1.0;
      const vvaBoost = state.vvaActive ? 1.1 : 1.0;
      const lowEndTorque = 1.18 - speedRatio * 0.56;
      accelKph =
        throttle * spec.accelKphPerSec * lowEndTorque * modeMult * yShiftBoost * vvaBoost -
        aeroDrag;
    }
  } else {
    // Engine braking + aerodynamic rolling resistance
    const engineBrake =
      spec.transmission === "manual-6" && state.gear > 0
        ? 8 + (7 - state.gear) * 2.1
        : spec.transmission === "yecvt"
          ? 7.5 + state.yShiftLevel * 4.5
          : 6.5;
    accelKph = state.speedKph > 0.2 ? -(engineBrake + aeroDrag * 0.6) : 0;
  }

  // Braking & gentle foot-walk reverse when holding brake at a complete stop
  const hardBraking = brake > 0.4 && state.speedKph > 26;
  state.braking = brake > 0.08 && state.speedKph > 0.5;
  if (brake > 0.05) {
    if (state.speedKph > 0.4) {
      accelKph -= brake * spec.brakeKphPerSec;
    } else if (throttle < 0.05) {
      // Gentle foot-push back-up (-7 KPH max) for easy parking!
      state.speedKph = Math.max(-7, state.speedKph - brake * 18 * dt);
      accelKph = 0;
    }
  } else if (state.speedKph < 0) {
    state.speedKph = Math.min(0, state.speedKph + 26 * dt);
  }

  if (state.speedKph >= 0) {
    const prevKph = state.speedKph;
    state.speedKph = Math.max(0, Math.min(spec.maxKph, state.speedKph + accelKph * dt));
    if (prevKph > 0 && state.speedKph < 0.15 && throttle < 0.05) state.speedKph = 0;
  }

  // Compute authentic live Engine RPM + VVA + Shift Light + Optional Auto Quick-Shift
  if (state.issStandby) {
    state.rpm += (0 - state.rpm) * Math.min(1, dt * 12);
  } else if (spec.transmission === "manual-6") {
    if (state.gear > 0) {
      const cap = spec.gearMaxKph[state.gear] ?? spec.maxKph;
      const gRatio = Math.max(0, Math.min(1.02, state.speedKph / cap));
      const baseRpm = spec.idleRpm + gRatio * (spec.redlineRpm - spec.idleRpm);
      const loadRpm = throttle * (1 - gRatio) * 1100;
      const limiterJitter = gRatio >= 0.99 && throttle > 0.2 ? Math.sin(input.nowMs * 0.09) * 320 : 0;
      const targetRpm = Math.min(spec.redlineRpm, baseRpm + loadRpm + limiterJitter);
      state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 13);

      // Optional Auto Shift Assist on R15
      if (state.autoShift && input.nowMs - state.lastShiftMs > 280) {
        if (state.rpm >= (spec.shiftLightRpm ?? 10200) && state.gear < 6 && throttle > 0.35) {
          shiftMotoGear(state, 1, input.nowMs);
          autoShifted = true;
        } else if (state.gear > 1 && state.speedKph < (spec.gearMaxKph[state.gear - 1] ?? 40) * 0.62) {
          shiftMotoGear(state, -1, input.nowMs);
          autoShifted = true;
        }
      }
    }
  } else {
    // CVT belt characteristic: climbs to engagement RPM on twist, holds sweet-spot powerband, climbs near top speed
    const cvtBase =
      throttle > 0.05
        ? spec.engageRpm +
          throttle * (spec.redlineRpm * 0.62 - spec.engageRpm) +
          speedRatio * (spec.redlineRpm * 0.36) +
          state.yShiftLevel * 620
        : spec.idleRpm + speedRatio * 2600;
    const clampedRpm = Math.min(spec.redlineRpm, Math.max(spec.idleRpm, cvtBase));
    state.rpm += (clampedRpm - state.rpm) * Math.min(1, dt * 8.5);
  }

  state.vvaActive = spec.vvaRpm !== null && state.rpm >= spec.vvaRpm && !state.issStandby;
  state.shiftLight =
    spec.shiftLightRpm !== null &&
    state.rpm >= spec.shiftLightRpm &&
    Math.floor(input.nowMs / 85) % 2 === 0;

  // Steering rate, handlebar turn angle, counter-lean banking & suspension squat/nose-dive!
  const absKph = Math.abs(state.speedKph);
  const speedNorm = Math.min(1, absKph / spec.maxKph);
  const steerGain = absKph < 1.5 ? 0 : (2.75 - speedNorm * 1.15) * (state.speedKph < 0 ? -0.65 : 1);
  const steerRateRad = input.steer * steerGain;

  const targetBar = input.steer * (0.44 - speedNorm * 0.28);
  state.steerAngle += (targetBar - state.steerAngle) * Math.min(1, dt * 11);

  const targetLean =
    absKph < 3 ? 0 : Math.max(-0.46, Math.min(0.46, -input.steer * (0.18 + speedNorm * 0.3)));
  state.leanAngle += (targetLean - state.leanAngle) * Math.min(1, dt * 9);

  const targetPitch = state.braking
    ? -0.095 * Math.min(1, absKph / 45 + 0.35)
    : throttle > 0.25 && state.gear > 0 && absKph < spec.maxKph * 0.85
      ? (spec.transmission === "manual-6" && state.gear <= 2 ? 0.095 : 0.048) * throttle
      : 0;
  state.pitchAngle += (targetPitch - state.pitchAngle) * Math.min(1, dt * 9.5);

  // Turn signals blink @ ~1.5Hz & auto-cancel after completing a ~75° turn!
  state.signalBlinkOn =
    state.turnSignal !== "off" && Math.floor(input.nowMs / 340) % 2 === 0;
  if (
    (state.turnSignal === "left" || state.turnSignal === "right") &&
    input.yawDeltaRad !== undefined
  ) {
    state.signalTurnAccum += Math.abs(input.yawDeltaRad);
    if (state.signalTurnAccum > 1.35 && Math.abs(input.steer) < 0.15) {
      state.turnSignal = "off";
      state.signalTurnAccum = 0;
    }
  }

  // Odometer, realistic instant km/L economy & battery charging voltage
  state.tripKm += (absKph / 3600) * dt * 2.4;
  state.fuelPct = Math.max(8, state.fuelPct - (throttle * 0.012 + 0.001) * dt);
  const targetKmL = state.issStandby
    ? 60
    : Math.max(24, Math.min(58, 52 - throttle * 16 - (state.vvaActive ? 5 : 0) + speedNorm * 8));
  state.kmPerL += (targetKmL - state.kmPerL) * Math.min(1, dt * 3);
  state.batteryV = state.issStandby ? 12.6 : 13.8 + Math.min(0.6, state.rpm / 14000);

  return {
    worldSpeedPx: kphToWorldPxPerSec(state.speedKph),
    steerRateRad,
    autoShifted,
    issWokeUp,
    hardBraking,
  };
}
