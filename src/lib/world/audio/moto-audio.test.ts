import { describe, expect, it } from "vitest";
import {
  ACOUSTIC_PROFILES,
  createExhaustCanisterIrSamples,
} from "@/lib/world/audio/moto-audio-profiles";
import {
  buildMotoWorkletSource,
  evaluateCombustionExcitation,
  MOTO_WORKLET_PROCESSOR_NAME,
  sampleCombustionPulse,
} from "@/lib/world/audio/moto-audio-worklet";
import type { MotorcycleModelId } from "@/lib/world/outdoors/motorcycle-specs";
import {
  createInitialMotoDrivetrain,
  MOTO_DRIVETRAIN_SPECS,
  setMotoDriveMode,
  shiftMotoGear,
  stepMotoDrivetrain,
  toggleMotoFeature,
} from "@/lib/world/vehicles/motorcycle-physics";

const ALL_MODELS: readonly MotorcycleModelId[] = [
  "pcx",
  "click160",
  "aerox",
  "nmax",
  "sportsbike",
  "tricycle",
];

describe("Realistic Motorcycle Drivetrain & Acoustic DSP", () => {
  it("maps accurate starter hardware across all Philippine motorcycles & TODA tricycle (ACG, SMG, Geared)", () => {
    expect(MOTO_DRIVETRAIN_SPECS.pcx.starterType).toBe("acg");
    expect(MOTO_DRIVETRAIN_SPECS.click160.starterType).toBe("acg");
    expect(MOTO_DRIVETRAIN_SPECS.aerox.starterType).toBe("smg");
    expect(MOTO_DRIVETRAIN_SPECS.nmax.starterType).toBe("smg");
    expect(MOTO_DRIVETRAIN_SPECS.sportsbike.starterType).toBe("geared");
    expect(MOTO_DRIVETRAIN_SPECS.tricycle.starterType).toBe("geared");
  });

  it("models CVT variator stall plateau and centrifugal clutch decouple on coast-down", () => {
    const pcx = createInitialMotoDrivetrain("pcx");
    const aerox = createInitialMotoDrivetrain("aerox");

    // Full throttle launch: RPM jumps to variator stall plateau while variator ratio shifts down
    for (let i = 0; i < 45; i += 1) {
      stepMotoDrivetrain(pcx, { throttle: 1, brake: 0, steer: 0, dt: 0.04, nowMs: i * 40 });
      stepMotoDrivetrain(aerox, { throttle: 1, brake: 0, steer: 0, dt: 0.04, nowMs: i * 40 });
    }
    expect(pcx.clutchEngaged).toBeGreaterThan(0.8);
    expect(pcx.variatorRatio).toBeLessThan(2.0);
    expect(pcx.rpm).toBeGreaterThan(5000);
    expect(pcx.rpm).toBeLessThan(7000);
    expect(aerox.rpm).toBeGreaterThan(pcx.rpm + 500);
    expect(aerox.vvaActive).toBe(true);
    expect(pcx.engineLoad).toBeGreaterThan(0.7);

    // Closed throttle at speed -> clutch stays locked with negative overrun engineLoad
    const overrunStep = stepMotoDrivetrain(pcx, {
      throttle: 0,
      brake: 0,
      steer: 0,
      dt: 0.04,
      nowMs: 2000,
    });
    expect(overrunStep.hardBraking).toBe(false);
    expect(pcx.engineLoad).toBeLessThan(0);

    // Slow below clutchDisengageKph -> centrifugal clutch opens & RPM settles cleanly to idle
    pcx.speedKph = 8;
    for (let i = 0; i < 40; i += 1) {
      stepMotoDrivetrain(pcx, {
        throttle: 0,
        brake: 0,
        steer: 0,
        dt: 0.04,
        nowMs: 3000 + i * 40,
      });
    }
    expect(pcx.clutchEngaged).toBeLessThan(0.15);
    expect(pcx.rpm).toBeLessThan(MOTO_DRIVETRAIN_SPECS.pcx.idleRpm + 250);
    expect(pcx.engineLoad).toBe(0);
  });

  it("models Yamaha NMAX YECVT actuator velocity, S-MODE RPM lift, and Y-Shift stepped engine braking", () => {
    const nmax = createInitialMotoDrivetrain("nmax");
    for (let i = 0; i < 50; i += 1) {
      stepMotoDrivetrain(nmax, { throttle: 1, brake: 0, steer: 0, dt: 0.04, nowMs: i * 40 });
    }
    const tModeRpm = nmax.rpm;

    // Switching to S-MODE spikes YECVT actuator speed and raises variator RPM plateau into VVA
    expect(toggleMotoFeature(nmax)).toBe("NMAX S-MODE");
    expect(nmax.yecvtActuatorSpeed).toBeGreaterThan(0.5);
    for (let i = 0; i < 25; i += 1) {
      stepMotoDrivetrain(nmax, { throttle: 1, brake: 0, steer: 0, dt: 0.04, nowMs: 2500 + i * 40 });
    }
    expect(nmax.rpm).toBeGreaterThan(tModeRpm + 400);
    expect(nmax.vvaActive).toBe(true);

    // Y-Shift LV.2 on closed throttle drives strong electronic engine braking (negative engineLoad)
    shiftMotoGear(nmax, -1, 4000);
    shiftMotoGear(nmax, -1, 4200);
    expect(nmax.yShiftLevel).toBe(2);
    expect(nmax.yecvtActuatorSpeed).toBeGreaterThan(0.8);
    stepMotoDrivetrain(nmax, { throttle: 0, brake: 0, steer: 0, dt: 0.04, nowMs: 4300 });
    expect(nmax.engineLoad).toBeLessThan(-0.4);
  });

  it("models Yamaha R15M 68ms quickshifter ignition cut, 15Hz hard ECU rev limiter, and VVA hysteresis", () => {
    const r15 = createInitialMotoDrivetrain("sportsbike");
    r15.speedKph = 44;
    r15.throttle = 1;
    r15.rpm = 10800;

    // Full-throttle upshift triggers 68ms quickshifter ignition cut
    const up = shiftMotoGear(r15, 1, 1000);
    expect(up.shifted).toBe(true);
    expect(up.pop).toBe(true);
    expect(r15.ignitionCutSec).toBeCloseTo(0.068, 3);

    // After 80ms of stepping, ignition cut completes cleanly
    stepMotoDrivetrain(r15, { throttle: 1, brake: 0, steer: 0, dt: 0.04, nowMs: 1040 });
    expect(r15.ignitionCutSec).toBeGreaterThan(0);
    stepMotoDrivetrain(r15, { throttle: 1, brake: 0, steer: 0, dt: 0.04, nowMs: 1080 });
    expect(r15.ignitionCutSec).toBe(0);

    // Holding Gear 1 at cap triggers crisp alternating ECU rev-limiter ignition cut
    r15.gear = 1;
    r15.speedKph = 44;
    const cuts = new Set<boolean>();
    for (let i = 0; i < 6; i += 1) {
      stepMotoDrivetrain(r15, { throttle: 1, brake: 0, steer: 0, dt: 0.017, nowMs: 2000 + i * 33 });
      cuts.add(r15.revLimiterCut);
    }
    expect(cuts.has(true)).toBe(true);
    expect(cuts.has(false)).toBe(true);

    // VVA hysteresis holds VVA active at 7,250 RPM (250 RPM band below 7,400) before releasing
    r15.vvaActive = true;
    r15.gear = 3;
    r15.speedKph = 58;
    r15.rpm = 7250;
    stepMotoDrivetrain(r15, { throttle: 0.4, brake: 0, steer: 0, dt: 0.01, nowMs: 3000 });
    expect(r15.vvaActive).toBe(true);
  });

  it("synthesizes distinct per-bike acoustic profiles, canister IRs, and 4-stroke combustion waveforms", () => {
    // Physical ordering: PCX has longest muffled header; Click is shorter/brighter; R15M is sharpest/highest-revving
    expect(ACOUSTIC_PROFILES.pcx.pipeDelayMs).toBeGreaterThan(ACOUSTIC_PROFILES.click160.pipeDelayMs);
    expect(ACOUSTIC_PROFILES.click160.pipeDelayMs).toBeGreaterThan(ACOUSTIC_PROFILES.sportsbike.pipeDelayMs);
    expect(ACOUSTIC_PROFILES.click160.gearWhineGain).toBeGreaterThan(ACOUSTIC_PROFILES.pcx.gearWhineGain);
    expect(ACOUSTIC_PROFILES.nmax.servoWhineGain).toBeGreaterThan(0.1);
    expect(ACOUSTIC_PROFILES.aerox.vvaPulseBoost).toBeGreaterThan(0);
    expect(ACOUSTIC_PROFILES.pcx.vvaPulseBoost).toBe(0);

    // Exhaust canister impulse responses are finite, DC-centered, unit-energy normalized (~0 dB), and distinct per bike
    const irFingerprints = new Set<string>();
    for (const model of ALL_MODELS) {
      const ir = createExhaustCanisterIrSamples(model, 48000);
      expect(ir.length).toBeGreaterThan(1000);
      let allFinite = true;
      let energy = 0;
      let sum = 0;
      let maxAbs = 0;
      for (let i = 0; i < ir.length; i += 1) {
        const s = ir[i]!;
        if (!Number.isFinite(s)) allFinite = false;
        sum += s;
        energy += s * s;
        if (Math.abs(s) > maxAbs) maxAbs = Math.abs(s);
      }
      expect(allFinite).toBe(true);
      expect(energy).toBeGreaterThan(0.5);
      expect(energy).toBeLessThanOrEqual(0.8);
      expect(Math.abs(sum / ir.length)).toBeLessThan(0.001);
      expect(maxAbs).toBeLessThanOrEqual(0.95);
      irFingerprints.add(`${ir[0]!.toFixed(4)}:${ir[60]!.toFixed(4)}:${ir[240]!.toFixed(4)}`);
    }
    expect(irFingerprints.size).toBe(ALL_MODELS.length);

    // 4-stroke combustion pulse peaks during exhaust valve blowdown and dips during scavenging
    const blowdown = sampleCombustionPulse(0.08, 4.5);
    const scav = sampleCombustionPulse(0.48, 4.5);
    expect(blowdown).toBeGreaterThan(0.6);
    expect(scav).toBeLessThan(0);

    // Ignition cut mutes combustion excitation cleanly; overrun boosts hollow waveguide feedback
    const loaded = evaluateCombustionExcitation({
      phase: 0.08,
      rpm: 8400,
      engineLoad: 0.9,
      pulseSharpness: 6.8,
      ignitionCut: false,
      pipeFeedback: 0.62,
      overrunHollow: 0.78,
    });
    const cut = evaluateCombustionExcitation({
      phase: 0.08,
      rpm: 8400,
      engineLoad: 0.9,
      pulseSharpness: 6.8,
      ignitionCut: true,
      pipeFeedback: 0.62,
      overrunHollow: 0.78,
    });
    const overrun = evaluateCombustionExcitation({
      phase: 0.08,
      rpm: 8400,
      engineLoad: -0.85,
      pulseSharpness: 6.8,
      ignitionCut: false,
      pipeFeedback: 0.62,
      overrunHollow: 0.78,
    });
    expect(loaded.firingHz).toBeCloseTo(70, 2);
    expect(Math.abs(cut.sample)).toBeLessThan(Math.abs(loaded.sample) * 0.1);
    expect(overrun.effectiveFeedback).toBeGreaterThan(loaded.effectiveFeedback);

    // AudioWorklet source is syntactically valid JS, supports clean "stop" teardown, and avoids bitwise truncation
    const src = buildMotoWorkletSource();
    expect(src).toContain(MOTO_WORKLET_PROCESSOR_NAME);
    expect(src).toContain("Math.floor(readPos)");
    expect(src).toContain('"stop"');
    expect(() => new Function("AudioWorkletProcessor", "registerProcessor", "sampleRate", src)).not.toThrow();

    // Monotonic performance.now() timestamps keep R15M auto-shift alive after manual shift & D/N/R switches
    const autoR15 = createInitialMotoDrivetrain("sportsbike");
    autoR15.autoShift = true;
    setMotoDriveMode(autoR15, "N", 500);
    setMotoDriveMode(autoR15, "D", 900);
    shiftMotoGear(autoR15, 1, 1000);
    autoR15.gear = 1;
    autoR15.speedKph = 42;
    autoR15.rpm = 10900;
    const res = stepMotoDrivetrain(autoR15, { throttle: 1, brake: 0, steer: 0, dt: 0.04, nowMs: 4200 });
    expect(res.autoShifted).toBe(true);
    expect(autoR15.gear).toBe(2);
  });
});
