import {
  createInitialMotoDrivetrain,
  kphToWorldPxPerSec,
  MOTO_DRIVETRAIN_SPECS,
  setMotoDriveMode,
  shiftMotoGear,
  toggleMotoFeature,
  toggleMotoHighBeam,
  toggleMotoShiftAssist,
  toggleMotoSignal,
  type MotoDriveMode,
  type MotoDrivetrainSpec,
  type MotorcycleDrivetrainState,
  type MotoRideMode,
  type MotoStarterType,
  type MotoTurnSignal,
} from "@/lib/world/vehicles/motorcycle-drivetrain-specs";

export {
  createInitialMotoDrivetrain,
  kphToWorldPxPerSec,
  MOTO_DRIVETRAIN_SPECS,
  setMotoDriveMode,
  shiftMotoGear,
  toggleMotoFeature,
  toggleMotoHighBeam,
  toggleMotoShiftAssist,
  toggleMotoSignal,
  type MotoDriveMode,
  type MotoDrivetrainSpec,
  type MotorcycleDrivetrainState,
  type MotoRideMode,
  type MotoStarterType,
  type MotoTurnSignal,
};

export interface MotoStepResult {
  readonly worldSpeedPx: number;
  readonly steerRateRad: number;
  readonly autoShifted: boolean;
  readonly issWokeUp: boolean;
  readonly hardBraking: boolean;
  readonly decelPop: boolean;
  readonly vvaJustEngaged: boolean;
  readonly clutchClack: boolean;
}

/**
 * Advances realistic motorcycle speed, progressive steering, SPACEBAR handbrake drifting,
 * 6-speed/CVT/YECVT torque curves, VVA surge, ISS idling stop, counter-lean & suspension pitch.
 */
export function stepMotoDrivetrain(
  state: MotorcycleDrivetrainState,
  input: {
    throttle: number;
    brake: number;
    driftBrake?: number;
    bomba?: number;
    steer: number;
    dt: number;
    nowMs: number;
    yawDeltaRad?: number;
  },
): MotoStepResult {
  const spec = MOTO_DRIVETRAIN_SPECS[state.model];
  const dt = Math.min(0.05, Math.max(0.001, input.dt));
  const bomba = Math.max(0, Math.min(1, input.bomba ?? 0));
  const isBomba = bomba > 0.1;
  const throttle = isBomba ? 0 : Math.max(0, Math.min(1, input.throttle));
  const brake = Math.max(0, Math.min(1, input.brake));
  const driftBrake = Math.max(0, Math.min(1, input.driftBrake ?? 0));
  const rawSteer = Math.max(-1, Math.min(1, input.steer));

  const steerLerp = Math.abs(rawSteer) > Math.abs(state.smoothedSteer) ? 7.5 : 11.5;
  state.smoothedSteer += (rawSteer - state.smoothedSteer) * Math.min(1, dt * steerLerp);
  if (Math.abs(state.smoothedSteer) < 0.01 && rawSteer === 0) state.smoothedSteer = 0;

  const prevThrottle = state.throttle;
  state.prevThrottle = prevThrottle;
  state.throttle = isBomba ? 1 : throttle;

  let issWokeUp = false;
  let autoShifted = false;
  const decelPop =
    prevThrottle > 0.52 &&
    state.throttle < 0.08 &&
    state.rpm > spec.redlineRpm * 0.56 &&
    (state.model === "sportsbike" ||
      state.model === "aerox" ||
      (state.model === "nmax" && (state.rideMode === "S-MODE" || state.yShiftLevel > 0)));

  if (state.ignitionCutSec > 0) {
    state.ignitionCutSec = Math.max(0, state.ignitionCutSec - dt);
  }
  if (state.starterFlareSec > 0) {
    state.starterFlareSec = Math.max(0, state.starterFlareSec - dt);
  }

  if (spec.hasIss && state.issEnabled && Math.abs(state.speedKph) < 0.6 && state.throttle < 0.05) {
    state.stoppedSec += dt;
    if (state.stoppedSec >= 2.6) state.issStandby = true;
  } else {
    if (state.issStandby && state.throttle >= 0.05) {
      issWokeUp = true;
      state.starterFlareSec = 0.24;
    }
    state.stoppedSec = 0;
    state.issStandby = false;
  }

  const isNeutral =
    isBomba ||
    state.driveMode === "N" ||
    (spec.transmission === "manual-6" && state.gear === 0 && state.driveMode !== "R");
  const isReverse = state.driveMode === "R";

  const absBefore = Math.abs(state.speedKph);
  const canDrift =
    !isNeutral &&
    !isReverse &&
    driftBrake > 0.15 &&
    state.speedKph > 18 &&
    (Math.abs(state.smoothedSteer) > 0.14 || Math.abs(state.driftAngle) > 0.12);
  const wasDrifting = state.isDrifting;
  state.isDrifting = canDrift;

  if (canDrift) {
    const steerSign =
      Math.abs(state.smoothedSteer) > 0.12
        ? Math.sign(state.smoothedSteer)
        : Math.sign(state.driftAngle) || 1;
    const speedFactor = Math.min(1, (state.speedKph - 16) / 65);
    const targetSlip = steerSign * (0.3 + speedFactor * 0.2);
    state.driftAngle += (targetSlip - state.driftAngle) * Math.min(1, dt * 7.2);
    state.driftIntensity = Math.min(1, Math.abs(state.driftAngle) / 0.36);
  } else {
    if (wasDrifting && throttle > 0.3 && state.driftIntensity > 0.35) {
      state.driftExitBoostSec = 0.52;
    }
    state.driftAngle += (0 - state.driftAngle) * Math.min(1, dt * 9.5);
    if (Math.abs(state.driftAngle) < 0.01) state.driftAngle = 0;
    state.driftIntensity = Math.min(1, Math.abs(state.driftAngle) / 0.4);
  }

  if (state.driftExitBoostSec > 0) {
    state.driftExitBoostSec = Math.max(0, state.driftExitBoostSec - dt);
  }
  state.tcsIntervening =
    state.tcsEnabled &&
    (state.driftIntensity > 0.25 || (throttle > 0.85 && state.driftExitBoostSec > 0.15));

  let accelKph = 0;
  const speedRatio = Math.min(1, Math.max(0, state.speedKph) / spec.maxKph);
  const aeroDrag = 2.4 + speedRatio * speedRatio * 13.5;
  const driftExitMult = state.driftExitBoostSec > 0 ? 1.18 : 1.0;

  if (isNeutral) {
    // Neutral (N) or Clutch-In BOMBA: snappy free-rev straight to redline with rhythmic exhaust bark!
    const revInput = isBomba ? 1 : throttle;
    const bombaWave = isBomba ? Math.sin(input.nowMs * 0.024) * 320 : 0;
    const targetN = spec.idleRpm + revInput * (spec.redlineRpm - spec.idleRpm - (isBomba ? 80 : 380)) + bombaWave;
    const revRate = isBomba ? 24 : revInput > 0.08 ? 16 : 9;
    state.rpm += (Math.min(spec.redlineRpm, targetN) - state.rpm) * Math.min(1, dt * revRate);
    accelKph = state.speedKph > 0.2 ? -(3.2 + aeroDrag * 0.45) : 0;
  } else if (isReverse) {
    // Reverse (R): smooth reverse-assist walk-back using Gas pedal (up to -9.5 km/h)
    if (throttle > 0.05 && brake < 0.1) {
      state.speedKph = Math.max(-9.5, state.speedKph - throttle * 20 * dt);
    } else if (state.speedKph < 0) {
      const stopRate = brake > 0.05 ? 46 * brake : 24;
      state.speedKph = Math.min(0, state.speedKph + stopRate * dt);
    } else if (state.speedKph > 0) {
      state.speedKph = Math.max(0, state.speedKph - 42 * dt);
    }
    accelKph = 0;
  } else if (throttle > 0.02) {
    if (spec.transmission === "manual-6") {
      const gearTop = spec.gearMaxKph[state.gear] ?? spec.maxKph;
      const prevTop = state.gear > 1 ? (spec.gearMaxKph[state.gear - 1] ?? 0) * 0.68 : 0;
      const gearSpan = Math.max(18, gearTop - prevTop);
      const gearNorm = Math.max(0, Math.min(1.06, (state.speedKph - prevTop) / gearSpan));
      const powerBand = 0.8 + Math.sin(Math.min(1, gearNorm) * Math.PI) * 0.42;
      const vvaBoost = state.vvaActive ? 1.16 : 1.0;
      const gearLeverage = 1.52 - state.gear * 0.095;
      accelKph =
        state.speedKph >= gearTop - 0.5
          ? -1.2
          : throttle * spec.accelKphPerSec * gearLeverage * powerBand * vvaBoost * driftExitMult - aeroDrag;
    } else {
      const modeMult = state.rideMode === "S-MODE" ? 1.14 : state.rideMode === "T-MODE" ? 0.95 : 1.0;
      const yShiftBoost = spec.transmission === "yecvt" ? 1 + state.yShiftLevel * 0.09 : 1.0;
      const vvaBoost = state.vvaActive ? 1.12 : 1.0;
      const lowEndTorque = 1.24 - speedRatio * 0.44;
      accelKph =
        throttle * spec.accelKphPerSec * lowEndTorque * modeMult * yShiftBoost * vvaBoost * driftExitMult -
        aeroDrag;
    }
  } else {
    const engineBrake =
      spec.transmission === "manual-6" && state.gear > 0
        ? 8 + (7 - state.gear) * 2.1
        : spec.transmission === "yecvt"
          ? 7.5 + state.yShiftLevel * 4.5
          : 6.5;
    accelKph = state.speedKph > 0.2 ? -(engineBrake + aeroDrag * 0.6) : 0;
  }

  // Pure Brake (ABS stop) vs Pure Drift (rear slip scrub — lighter speed bleed while drifting!)
  const driftScrub = canDrift ? 0.22 : driftBrake * 0.85;
  const effectiveBrake = Math.max(brake, driftScrub);
  const hardBraking =
    (brake > 0.4 && absBefore > 24) || (driftBrake > 0.4 && !canDrift && absBefore > 22);
  state.braking = (brake > 0.08 || driftBrake > 0.08) && absBefore > 0.5;

  if (!isReverse) {
    // Intuitive auto-reverse: holding Brake (S) while stopped smoothly walks the bike backward!
    if (brake > 0.25 && throttle < 0.05 && state.speedKph <= 0.35 && !isNeutral) {
      state.speedKph = Math.max(-10.5, state.speedKph - brake * 22 * dt);
    } else if (state.speedKph < 0) {
      if (throttle > 0.05) {
        state.speedKph = Math.min(0, state.speedKph + 48 * dt);
      } else {
        state.speedKph = Math.min(0, state.speedKph + 26 * dt);
      }
    } else {
      if (effectiveBrake > 0.05 && state.speedKph > 0.2) {
        accelKph -= effectiveBrake * spec.brakeKphPerSec;
      }
      const prevKph = state.speedKph;
      const gearCap =
        spec.transmission === "manual-6" && state.gear > 0 && throttle > 0.02
          ? Math.min(spec.maxKph, spec.gearMaxKph[state.gear] ?? spec.maxKph)
          : spec.maxKph;
      state.speedKph = Math.max(0, Math.min(gearCap, state.speedKph + accelKph * dt));
      if (prevKph > 0 && state.speedKph < 0.15 && throttle < 0.05) state.speedKph = 0;
    }
  }

  const prevClutchEngaged = state.clutchEngaged;
  const prevVariatorRatio = state.variatorRatio;
  state.revLimiterCut = false;

  const flareRpm =
    state.starterFlareSec > 0 && !state.issStandby
      ? (spec.starterType === "geared" ? 950 : 480) * (state.starterFlareSec / 0.55)
      : 0;

  if (state.issStandby) {
    state.rpm += (0 - state.rpm) * Math.min(1, dt * 12);
    state.clutchEngaged = 0;
    state.engineLoad = 0;
    state.yecvtActuatorSpeed = 0;
  } else if (isNeutral) {
    // Neutral / Clutch-In BOMBA free-rev: crisp throttle load & rhythmic 16 Hz rev-bombing bark at redline
    const revInput = isBomba ? 1 : throttle;
    const neutralHitLimiter = state.rpm >= spec.redlineRpm - (isBomba ? 350 : 450) && revInput > 0.85;
    if (neutralHitLimiter) {
      state.revLimiterCut = Math.floor(input.nowMs / (isBomba ? 31 : 34)) % 2 === 0;
    }
    state.clutchEngaged = 0;
    state.engineLoad = revInput > 0.08 ? (isBomba ? 1.0 : revInput * 0.68) : state.rpm > spec.idleRpm + 700 ? -0.35 : 0;
    state.yecvtActuatorSpeed = Math.max(0, state.yecvtActuatorSpeed - dt * 3.5);
  } else if (isReverse) {
    const revTarget = spec.idleRpm + throttle * 1550;
    state.rpm += (revTarget - state.rpm) * Math.min(1, dt * 10);
    state.clutchEngaged = throttle > 0.05 ? 0.55 : 0;
    state.engineLoad = throttle * 0.35;
    state.yecvtActuatorSpeed = Math.max(0, state.yecvtActuatorSpeed - dt * 3.5);
  } else if (spec.transmission === "manual-6") {
    state.clutchEngaged = state.gear > 0 ? 1 : 0;
    state.yecvtActuatorSpeed = 0;
    if (state.gear > 0) {
      const cap = spec.gearMaxKph[state.gear] ?? spec.maxKph;
      const isTopGear = state.gear >= spec.gearMaxKph.length - 1;
      const gRatio = Math.max(0, Math.min(1.02, state.speedKph / cap));
      // Top gear cruises smoothly at ~95% redline (aero-limited) instead of machine-gunning the rev limiter
      const maxGearRpm = isTopGear ? spec.redlineRpm * 0.955 : spec.redlineRpm;
      const baseRpm = spec.idleRpm + gRatio * (maxGearRpm - spec.idleRpm);
      const loadRpm = throttle * (1 - gRatio) * 880 + (canDrift && throttle > 0.2 ? 950 : 0);
      const atLimiter = !isTopGear && gRatio >= 0.985 && throttle > 0.2;
      if (atLimiter) {
        // Authentic 15 Hz hard ECU fuel/ignition-cut bounce on gears 1-5 before upshifting
        state.revLimiterCut = Math.floor(input.nowMs / 33) % 2 === 0;
      }
      const limiterDrop = state.revLimiterCut ? -260 : 0;
      const targetRpm = Math.min(maxGearRpm, baseRpm + loadRpm + flareRpm + limiterDrop);
      state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 14);

      if (throttle > 0.08) {
        state.engineLoad = Math.min(1, 0.2 + throttle * 0.8);
      } else if (state.speedKph > 10 && state.rpm > spec.idleRpm + 850) {
        // Strong closed-throttle 6-speed overrun / slipper-clutch engine braking
        state.engineLoad = -Math.min(1, ((state.rpm - spec.idleRpm) / (spec.redlineRpm - spec.idleRpm)) * 1.15);
      } else {
        state.engineLoad = 0;
      }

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
    // True V-Belt CVT (PCX/Click/Aerox) & Electronic YECVT (NMAX Turbo):
    // 1. Centrifugal clutch locks above engageRpm under gas, decouples cleanly below clutchDisengageKph on coast
    const isYecvt = spec.transmission === "yecvt";
    const disengageKph = isYecvt && state.yShiftLevel > 0 ? spec.clutchDisengageKph * 0.6 : spec.clutchDisengageKph;
    const clutchTarget =
      throttle > 0.06
        ? Math.min(1, 0.35 + throttle * 0.65)
        : state.speedKph > disengageKph
          ? isYecvt
            ? Math.min(1, 0.72 + state.yShiftLevel * 0.09)
            : 0.62
          : 0;
    state.clutchEngaged += (clutchTarget - state.clutchEngaged) * Math.min(1, dt * 9);

    // 2. Variator pulley ratio shifts smoothly from low (2.45) to overdrive (0.84) as speed approaches cvtOverdriveKph
    const overdriveNorm = Math.min(1, Math.max(0, state.speedKph) / Math.max(40, spec.cvtOverdriveKph));
    const yShiftOffset = isYecvt ? state.yShiftLevel * 0.24 : 0;
    const sModeOffset = isYecvt && state.rideMode === "S-MODE" ? 0.16 : 0;
    const targetVariator = Math.max(
      0.84,
      Math.min(2.45, 2.45 - overdriveNorm * 1.61 + yShiftOffset + sModeOffset + (canDrift ? 0.18 : 0)),
    );
    const variatorRate = isYecvt ? 7.5 : 4.8;
    state.variatorRatio += (targetVariator - state.variatorRatio) * Math.min(1, dt * variatorRate);

    if (isYecvt) {
      const ratioVelocity = Math.abs(state.variatorRatio - prevVariatorRatio) / Math.max(0.005, dt);
      const instantActuator = Math.min(1, ratioVelocity * 0.9);
      state.yecvtActuatorSpeed = Math.max(
        instantActuator,
        state.yecvtActuatorSpeed - dt * 2.6,
      );
    } else {
      state.yecvtActuatorSpeed = 0;
    }

    // 3. Realistic CVT "rubber-band" RPM: jumps to stall plateau on gas, holds while variator shifts, climbs past overdrive
    let targetCvtRpm: number;
    if (throttle > 0.05) {
      const modeBias = isYecvt && state.rideMode === "S-MODE" ? 1050 : 0;
      const yShiftRpm = isYecvt ? state.yShiftLevel * 650 : 0;
      const stallTarget =
        spec.engageRpm +
        Math.pow(throttle, 0.78) * (spec.cvtStallRpm + modeBias - spec.engageRpm);
      const overdriveClimb =
        Math.max(0, state.speedKph - spec.cvtOverdriveKph * 0.75) /
        Math.max(15, spec.maxKph - spec.cvtOverdriveKph * 0.75);
      const topEndRpm = overdriveClimb * (spec.redlineRpm - spec.cvtStallRpm - 250);
      const driftSlipRpm = canDrift ? 550 : 0;
      targetCvtRpm = stallTarget + topEndRpm + yShiftRpm + driftSlipRpm + flareRpm;
    } else if (state.clutchEngaged > 0.25 && state.speedKph > disengageKph) {
      // Closed-throttle overrun while centrifugal clutch is still locked (stronger with NMAX Y-Shift!)
      const yBrakeRpm = isYecvt ? state.yShiftLevel * 850 + (state.rideMode === "S-MODE" ? 420 : 0) : 0;
      targetCvtRpm = spec.engageRpm * 0.82 + speedRatio * 2900 + yBrakeRpm;
    } else {
      // Centrifugal clutch disengaged -> engine drops cleanly to smooth idle!
      targetCvtRpm = spec.idleRpm + flareRpm;
    }

    const clampedRpm = Math.min(spec.redlineRpm, Math.max(spec.idleRpm, targetCvtRpm));
    if (clampedRpm >= spec.redlineRpm - 90 && throttle > 0.5) {
      state.revLimiterCut = Math.floor(input.nowMs / 42) % 2 === 0;
    }
    const rpmLerp = throttle > 0.08 ? 10.5 : 6.2;
    state.rpm += (clampedRpm - state.rpm) * Math.min(1, dt * rpmLerp);

    if (throttle > 0.08) {
      state.engineLoad = Math.min(1, 0.18 + throttle * 0.82);
    } else if (state.clutchEngaged > 0.25 && state.speedKph > disengageKph) {
      const yFactor = isYecvt ? 0.45 + state.yShiftLevel * 0.18 : 0.35;
      state.engineLoad = -Math.min(1, speedRatio * yFactor + (isYecvt ? state.yShiftLevel * 0.14 : 0));
    } else {
      state.engineLoad = 0;
    }
  }

  const prevVva = state.vvaActive;
  if (spec.vvaRpm !== null && !state.issStandby) {
    // 250 RPM hysteresis avoids VVA chattering right on the 6,000 / 7,400 RPM cam switch point
    state.vvaActive = prevVva ? state.rpm >= spec.vvaRpm - 250 : state.rpm >= spec.vvaRpm;
  } else {
    state.vvaActive = false;
  }
  const vvaJustEngaged = !prevVva && state.vvaActive;
  const clutchClack =
    spec.transmission !== "manual-6" &&
    !isNeutral &&
    ((prevClutchEngaged < 0.22 && state.clutchEngaged >= 0.22) ||
      (prevClutchEngaged >= 0.22 && state.clutchEngaged < 0.22 && state.speedKph > 4));
  state.shiftLight =
    spec.shiftLightRpm !== null &&
    state.rpm >= spec.shiftLightRpm &&
    Math.floor(input.nowMs / 85) % 2 === 0;

  const absKph = Math.abs(state.speedKph);
  const speedNorm = Math.min(1, absKph / spec.maxKph);
  const isTrike = state.model === "tricycle";
  const isSport = state.model === "sportsbike";

  // Realistic Motorcycle Cornering Physics:
  // 1. Lean builds with roll inertia first (speed-dependent max lean: 41° sport, 32° scooter, 12° trike)
  const maxLeanRad = isTrike ? 0.21 : isSport ? 0.72 : 0.56;
  const leanCurve = absKph < 2.2 ? 0 : Math.min(1, (absKph - 2.2) / 28);
  const targetLean =
    absKph < 2.2
      ? 0
      : Math.max(
          -maxLeanRad,
          Math.min(maxLeanRad, -state.smoothedSteer * maxLeanRad * (0.38 + leanCurve * 0.62) * (canDrift ? 1.12 : 1)),
        );
  const rollRate = isTrike ? 11 : Math.abs(targetLean) > Math.abs(state.leanAngle) ? 6.8 - speedNorm * 1.8 : 8.5;
  state.leanAngle += (targetLean - state.leanAngle) * Math.min(1, dt * rollRate);

  // 2. Turn rate blends low-speed handlebar steering (<18 km/h) into true lean-driven carving at speed!
  const lowSpeedBlend = Math.max(0, 1 - absKph / 24);
  const lowSpeedYaw =
    absKph < 0.4 ? 0 : state.smoothedSteer * Math.min(1, absKph / 7) * 2.15 * (state.speedKph < 0 ? -0.75 : 1);
  const trailBrakeWiden = state.braking && !canDrift ? 0.82 : 1.0;
  const leanCarveYaw =
    (-Math.tan(state.leanAngle) * (2.65 - speedNorm * 1.48) * (canDrift ? 1.32 : 1.0) * trailBrakeWiden) *
    (state.speedKph < 0 ? -0.6 : 1);
  const steerRateRad =
    absKph < 0.4 ? 0 : lowSpeedYaw * lowSpeedBlend + leanCarveYaw * (1 - lowSpeedBlend);

  // 3. Handlebar alignment: turns into corners at low speed, tracks lean angle smoothly at speed
  const counterSteerBar = canDrift
    ? -state.driftAngle * 0.85
    : absKph > 26 && !isTrike
      ? -state.leanAngle * 0.24
      : state.smoothedSteer * (0.42 - speedNorm * 0.28);
  state.steerAngle += (counterSteerBar - state.steerAngle) * Math.min(1, dt * 10);

  // 4. Realistic suspension pitch: front-fork braking dive & rear-shock launch squat
  const targetPitch =
    state.braking && !canDrift
      ? -0.115 * Math.min(1, absKph / 38 + 0.35)
      : throttle > 0.25 && !isNeutral && absKph < spec.maxKph * 0.85
        ? (isSport && state.gear <= 2 ? 0.105 : 0.052) * throttle
        : 0;
  state.pitchAngle += (targetPitch - state.pitchAngle) * Math.min(1, dt * 8.5);

  state.signalBlinkOn = state.turnSignal !== "off" && Math.floor(input.nowMs / 340) % 2 === 0;
  if (
    (state.turnSignal === "left" || state.turnSignal === "right") &&
    input.yawDeltaRad !== undefined
  ) {
    state.signalTurnAccum += Math.abs(input.yawDeltaRad);
    if (state.signalTurnAccum > 1.35 && Math.abs(rawSteer) < 0.15) {
      state.turnSignal = "off";
      state.signalTurnAccum = 0;
    }
  }

  const deltaKm = (absKph / 3600) * dt * 2.4;
  state.tripKm += deltaKm;
  state.odoKm += deltaKm;
  if (state.rideMode === "TRACK" && absKph > 4) state.lapSec += dt;
  state.fuelPct = Math.max(6, state.fuelPct - (throttle * 0.011 + 0.0008) * dt);
  const targetKmL = state.issStandby
    ? 60
    : Math.max(22, Math.min(58, 52 - throttle * 16 - (state.vvaActive ? 5 : 0) + speedNorm * 8));
  state.kmPerL += (targetKmL - state.kmPerL) * Math.min(1, dt * 3);
  state.batteryV = state.issStandby ? 12.6 : 13.8 + Math.min(0.6, state.rpm / 14000);

  return {
    worldSpeedPx: kphToWorldPxPerSec(state.speedKph),
    steerRateRad,
    autoShifted,
    issWokeUp,
    hardBraking,
    decelPop,
    vvaJustEngaged,
    clutchClack,
  };
}
