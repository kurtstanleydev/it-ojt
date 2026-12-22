import type { MotorcycleModelId } from "@/lib/world/outdoors/motorcycle-specs";

export type MotoTransmissionAudioKind = "cvt" | "yecvt" | "manual-6";

export interface ModelAcousticProfile {
  /** Fallback PeriodicWave harmonics used only on potato tier or while AudioWorklet boots. */
  readonly harmonics: readonly number[];
  readonly transmissionKind: MotoTransmissionAudioKind;
  /** Physical exhaust header acoustic round-trip delay (ms): longer = deeper, shorter = snappier. */
  readonly pipeDelayMs: number;
  readonly pipeFeedback: number;
  /** 1-pole lowpass damping inside the exhaust waveguide (lower = more muffled muffler packing). */
  readonly pipeDamping: number;
  /** Exhaust-valve pressure pulse sharpness (higher = raspier, crisper bark). */
  readonly pulseSharpness: number;
  /** Idle cycle-to-cycle combustion lope variance. */
  readonly idleJitter: number;
  /** Phase-locked hot exhaust gas turbulence blend. */
  readonly combNoiseMix: number;
  /** SOHC valvetrain & engine block mechanical tick presence. */
  readonly mechTickMix: number;
  /** Hollow exhaust resonance strength during closed-throttle engine braking. */
  readonly overrunHollow: number;
  readonly asymBias: number;
  /** Canister / body resonance peaking filters. */
  readonly formant1Hz: number;
  readonly formant1Q: number;
  readonly formant1GainDb: number;
  readonly formant2Hz: number;
  readonly formant2Q: number;
  readonly formant2GainDb: number;
  /** Dynamic lowpass envelope (opens with RPM, load & VVA). */
  readonly lowpassBase: number;
  readonly lowpassSpan: number;
  /** Procedural exhaust canister impulse response tuning. */
  readonly irDecayMs: number;
  readonly irBrightHz: number;
  readonly irWetMix: number;
  /** VVA high-cam acoustic shift boosts (0 on non-VVA Honda eSP+ models). */
  readonly vvaPulseBoost: number;
  readonly vvaCutoffBoost: number;
  readonly vvaIntakeBoost: number;
  /** Transmission & mechanical noise layers. */
  readonly gearWhineBaseHz: number;
  readonly gearWhineSpanHz: number;
  readonly gearWhineGain: number;
  readonly beltOrChainHz: number;
  readonly beltOrChainGain: number;
  readonly servoWhineGain: number;
  /** Airbox intake induction roar. */
  readonly intakeGain: number;
  readonly intakeHz: number;
  readonly baseVol: number;
  readonly driveAmount: number;
}

/**
 * Real-world physically calibrated acoustic profiles for all 5 Philippine 155-157cc motorcycles:
 * - PCX 160: Deep, muffled executive eSP+ maxi-scooter (large baffled canister + dense fairings)
 * - Click 160: Same eSP+ engine, shorter header + lighter underbone panels -> snappier bark & louder CVT
 * - Aerox 155: Raspy Blue Core VVA sport-scooter (6k VVA cam bark + aggressive intake + raw belt/gear whir)
 * - NMAX 155: Deeper Blue Core maxi-scooter + unmistakable YECVT brushless electric actuator servo whine
 * - R15M / R15 V4: Crisp 11.5k RPM 6-speed supersport (7.4k VVA airbox scream + primary gear & chain whir)
 */
export const ACOUSTIC_PROFILES: Record<MotorcycleModelId, ModelAcousticProfile> = {
  pcx: {
    harmonics: [1.0, 0.54, 0.3, 0.14, 0.06, 0.03],
    transmissionKind: "cvt",
    pipeDelayMs: 3.45,
    pipeFeedback: 0.42,
    pipeDamping: 0.24,
    pulseSharpness: 2.8,
    idleJitter: 0.028,
    combNoiseMix: 0.16,
    mechTickMix: 0.04,
    overrunHollow: 0.34,
    asymBias: 0.12,
    formant1Hz: 102,
    formant1Q: 2.5,
    formant1GainDb: 7.5,
    formant2Hz: 320,
    formant2Q: 1.4,
    formant2GainDb: 3.0,
    lowpassBase: 310,
    lowpassSpan: 760,
    irDecayMs: 30,
    irBrightHz: 940,
    irWetMix: 0.36,
    vvaPulseBoost: 0,
    vvaCutoffBoost: 0,
    vvaIntakeBoost: 1.0,
    gearWhineBaseHz: 510,
    gearWhineSpanHz: 920,
    gearWhineGain: 0.068,
    beltOrChainHz: 460,
    beltOrChainGain: 0.045,
    servoWhineGain: 0,
    intakeGain: 0.055,
    intakeHz: 720,
    baseVol: 0.145,
    driveAmount: 2.5,
  },
  click160: {
    harmonics: [1.0, 0.68, 0.44, 0.24, 0.12, 0.06],
    transmissionKind: "cvt",
    pipeDelayMs: 2.55,
    pipeFeedback: 0.5,
    pipeDamping: 0.38,
    pulseSharpness: 4.1,
    idleJitter: 0.036,
    combNoiseMix: 0.24,
    mechTickMix: 0.075,
    overrunHollow: 0.42,
    asymBias: 0.16,
    formant1Hz: 136,
    formant1Q: 2.3,
    formant1GainDb: 7.0,
    formant2Hz: 620,
    formant2Q: 1.9,
    formant2GainDb: 5.8,
    lowpassBase: 420,
    lowpassSpan: 1240,
    irDecayMs: 24,
    irBrightHz: 1520,
    irWetMix: 0.32,
    vvaPulseBoost: 0,
    vvaCutoffBoost: 0,
    vvaIntakeBoost: 1.0,
    gearWhineBaseHz: 590,
    gearWhineSpanHz: 1120,
    gearWhineGain: 0.105,
    beltOrChainHz: 590,
    beltOrChainGain: 0.075,
    servoWhineGain: 0,
    intakeGain: 0.075,
    intakeHz: 920,
    baseVol: 0.155,
    driveAmount: 3.1,
  },
  aerox: {
    harmonics: [1.0, 0.84, 0.64, 0.44, 0.27, 0.15, 0.08],
    transmissionKind: "cvt",
    pipeDelayMs: 2.25,
    pipeFeedback: 0.58,
    pipeDamping: 0.48,
    pulseSharpness: 5.4,
    idleJitter: 0.044,
    combNoiseMix: 0.32,
    mechTickMix: 0.095,
    overrunHollow: 0.58,
    asymBias: 0.22,
    formant1Hz: 108,
    formant1Q: 3.0,
    formant1GainDb: 8.5,
    formant2Hz: 720,
    formant2Q: 2.3,
    formant2GainDb: 6.4,
    lowpassBase: 460,
    lowpassSpan: 1480,
    irDecayMs: 26,
    irBrightHz: 2050,
    irWetMix: 0.34,
    vvaPulseBoost: 1.75,
    vvaCutoffBoost: 560,
    vvaIntakeBoost: 1.85,
    gearWhineBaseHz: 560,
    gearWhineSpanHz: 1080,
    gearWhineGain: 0.088,
    beltOrChainHz: 660,
    beltOrChainGain: 0.082,
    servoWhineGain: 0,
    intakeGain: 0.165,
    intakeHz: 1180,
    baseVol: 0.165,
    driveAmount: 4.2,
  },
  nmax: {
    harmonics: [1.0, 0.64, 0.44, 0.26, 0.14, 0.07],
    transmissionKind: "yecvt",
    pipeDelayMs: 3.1,
    pipeFeedback: 0.48,
    pipeDamping: 0.32,
    pulseSharpness: 3.6,
    idleJitter: 0.032,
    combNoiseMix: 0.22,
    mechTickMix: 0.06,
    overrunHollow: 0.55,
    asymBias: 0.15,
    formant1Hz: 114,
    formant1Q: 2.7,
    formant1GainDb: 8.0,
    formant2Hz: 490,
    formant2Q: 1.85,
    formant2GainDb: 4.8,
    lowpassBase: 285,
    lowpassSpan: 940,
    irDecayMs: 32,
    irBrightHz: 1180,
    irWetMix: 0.38,
    vvaPulseBoost: 1.25,
    vvaCutoffBoost: 380,
    vvaIntakeBoost: 1.55,
    gearWhineBaseHz: 650,
    gearWhineSpanHz: 1180,
    gearWhineGain: 0.09,
    beltOrChainHz: 520,
    beltOrChainGain: 0.048,
    servoWhineGain: 0.165,
    intakeGain: 0.115,
    intakeHz: 1020,
    baseVol: 0.155,
    driveAmount: 3.3,
  },
  sportsbike: {
    harmonics: [1.0, 0.92, 0.78, 0.62, 0.48, 0.35, 0.24, 0.15, 0.09],
    transmissionKind: "manual-6",
    pipeDelayMs: 1.92,
    pipeFeedback: 0.66,
    pipeDamping: 0.62,
    pulseSharpness: 6.8,
    idleJitter: 0.042,
    combNoiseMix: 0.36,
    mechTickMix: 0.135,
    overrunHollow: 0.78,
    asymBias: 0.26,
    formant1Hz: 158,
    formant1Q: 2.8,
    formant1GainDb: 7.5,
    formant2Hz: 1080,
    formant2Q: 2.5,
    formant2GainDb: 6.8,
    lowpassBase: 480,
    lowpassSpan: 2450,
    irDecayMs: 28,
    irBrightHz: 2950,
    irWetMix: 0.35,
    vvaPulseBoost: 2.1,
    vvaCutoffBoost: 720,
    vvaIntakeBoost: 2.05,
    gearWhineBaseHz: 420,
    gearWhineSpanHz: 1780,
    gearWhineGain: 0.068,
    beltOrChainHz: 1480,
    beltOrChainGain: 0.062,
    servoWhineGain: 0,
    intakeGain: 0.22,
    intakeHz: 1580,
    baseVol: 0.175,
    driveAmount: 5.1,
  },
  tricycle: {
    harmonics: [1.0, 0.72, 0.44, 0.24, 0.14, 0.08],
    transmissionKind: "cvt",
    pipeDelayMs: 2.35,
    pipeFeedback: 0.56,
    pipeDamping: 0.42,
    pulseSharpness: 4.2,
    idleJitter: 0.048,
    combNoiseMix: 0.24,
    mechTickMix: 0.11,
    overrunHollow: 0.52,
    asymBias: 0.22,
    formant1Hz: 118,
    formant1Q: 2.3,
    formant1GainDb: 8.2,
    formant2Hz: 520,
    formant2Q: 1.9,
    formant2GainDb: 4.6,
    lowpassBase: 310,
    lowpassSpan: 1180,
    irDecayMs: 25,
    irBrightHz: 1450,
    irWetMix: 0.34,
    vvaPulseBoost: 0,
    vvaCutoffBoost: 0,
    vvaIntakeBoost: 1.0,
    gearWhineBaseHz: 390,
    gearWhineSpanHz: 780,
    gearWhineGain: 0.06,
    beltOrChainHz: 940,
    beltOrChainGain: 0.055,
    servoWhineGain: 0,
    intakeGain: 0.135,
    intakeHz: 780,
    baseVol: 0.17,
    driveAmount: 4.2,
  },
};

/**
 * Deterministically synthesizes a short (36ms) exhaust canister & baffle impulse response
 * for each motorcycle so ConvolverNode adds realistic metallic pipe/canister body with 0 KB assets.
 */
export function createExhaustCanisterIrSamples(
  model: MotorcycleModelId,
  sampleRate: number,
): Float32Array {
  const prof = ACOUSTIC_PROFILES[model];
  const len = Math.max(256, Math.round(sampleRate * 0.036));
  const out = new Float32Array(len);

  // Direct impulse + early baffle reflections inside the muffler chamber
  out[0] = 0.82;
  const tapMs =
    model === "pcx"
      ? [2.1, 4.8, 8.9, 14.2]
      : model === "nmax"
        ? [1.9, 4.3, 8.1, 13.0]
        : model === "click160"
          ? [1.4, 3.2, 6.4, 10.6]
          : model === "aerox"
            ? [1.25, 2.85, 5.7, 9.8]
            : [1.05, 2.35, 4.9, 8.4];

  const tapGains = [0.46, -0.32, 0.22, -0.14];
  for (let t = 0; t < tapMs.length; t += 1) {
    const idx = Math.min(len - 1, Math.round((tapMs[t]! / 1000) * sampleRate));
    out[idx] = (out[idx] ?? 0) + tapGains[t]!;
  }

  // Deterministic PRNG diffuse metallic chamber tail + 1-pole lowpass matching canister brightness
  let seed = 0x51a7c3 ^ (model.charCodeAt(0) * 197 + model.charCodeAt(model.length - 1) * 73);
  const decaySamples = Math.max(64, (prof.irDecayMs / 1000) * sampleRate);
  const alpha = Math.min(0.95, Math.max(0.08, (2 * Math.PI * prof.irBrightHz) / (sampleRate + 2 * Math.PI * prof.irBrightHz)));
  let lp = 0;
  let mean = 0;

  for (let i = 1; i < len; i += 1) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const white = ((seed >>> 0) / 4294967295) * 2 - 1;
    const env = Math.exp(-i / (decaySamples * 0.34));
    const cavityRes =
      Math.sin((2 * Math.PI * prof.formant1Hz * i) / sampleRate) * 0.14 * env +
      Math.sin((2 * Math.PI * prof.formant2Hz * i) / sampleRate) * 0.1 * env;
    const raw = (out[i] ?? 0) + (white * 0.24 * env + cavityRes);
    lp += alpha * (raw - lp);
    out[i] = lp;
    mean += lp;
  }

  // Remove DC bias and normalize to unit L2 energy (~0 dB convolver gain) so
  // rich/balanced tiers match eco/potato loudness cleanly with zero clipping.
  mean /= len;
  let energy = 0;
  for (let i = 0; i < len; i += 1) {
    const centered = out[i]! - mean;
    out[i] = centered;
    energy += centered * centered;
  }
  const energyNorm = 0.85 / Math.max(0.01, Math.sqrt(energy));
  for (let i = 0; i < len; i += 1) {
    out[i] = out[i]! * energyNorm;
  }
  return out;
}

const cachedIrMap = new Map<string, AudioBuffer>();

export function getExhaustCanisterIrBuffer(
  ctx: AudioContext,
  model: MotorcycleModelId,
): AudioBuffer {
  const key = `${ctx.sampleRate}:${model}`;
  const existing = cachedIrMap.get(key);
  if (existing) return existing;
  const samples = createExhaustCanisterIrSamples(model, ctx.sampleRate);
  const buf = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  buf.getChannelData(0).set(samples);
  cachedIrMap.set(key, buf);
  return buf;
}

export function clearExhaustCanisterIrCache(): void {
  cachedIrMap.clear();
}
