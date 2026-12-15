export const MOTO_WORKLET_PROCESSOR_NAME = "it-ojt-moto-synth";

/**
 * Pure reference model of a 4-stroke single-cylinder exhaust-valve pressure pulse
 * over one 720-degree crank cycle (phase in [0, 1)).
 * Matches the DSP math inside the AudioWorkletProcessor so Vitest can verify waveforms deterministically.
 */
export function sampleCombustionPulse(
  phase: number,
  sharpness: number,
  scavengingDepth = 0.24,
): number {
  const p = phase - Math.floor(phase);
  const attack = 1 - Math.exp(-p * (18 + sharpness * 4.5));
  const decay = Math.exp(-p * (4.2 + sharpness * 0.72));
  const blowdown = attack * decay * 2.6;
  const scavArg = (p - 0.48) / 0.14;
  const scavenging = -scavengingDepth * Math.exp(-scavArg * scavArg);
  const crankBody =
    Math.sin(p * Math.PI * 2) * 0.24 + Math.sin(p * Math.PI * 4) * 0.14;
  return blowdown + scavenging + crankBody;
}

export interface MotoWorkletDebugStep {
  readonly sample: number;
  readonly firingHz: number;
  readonly effectiveFeedback: number;
}

/**
 * Pure single-step DSP verifier mirroring the AudioWorklet's load/overrun & ignition-cut math.
 */
export function evaluateCombustionExcitation(params: {
  phase: number;
  rpm: number;
  engineLoad: number;
  pulseSharpness: number;
  ignitionCut: boolean;
  pipeFeedback: number;
  overrunHollow: number;
}): MotoWorkletDebugStep {
  const firingHz = Math.max(8, params.rpm / 120);
  const posLoad = Math.max(0, params.engineLoad);
  const overrun = Math.max(0, -params.engineLoad);
  const effectiveFeedback = Math.min(
    0.85,
    params.pipeFeedback + overrun * params.overrunHollow * 0.24,
  );
  if (params.ignitionCut) {
    // Combustion muted during quickshifter / ECU limiter cut; faint air pumping remains
    const airPump = Math.sin(params.phase * Math.PI * 2) * 0.04;
    return { sample: airPump, firingHz, effectiveFeedback };
  }
  const pulse = sampleCombustionPulse(params.phase, params.pulseSharpness);
  const gain =
    params.engineLoad >= 0
      ? 0.42 + posLoad * 0.68
      : 0.22 + (1 - overrun) * 0.14;
  return { sample: pulse * gain, firingHz, effectiveFeedback };
}

/**
 * Builds the inline ES-module source for the sample-accurate 4-stroke combustion +
 * fractional-delay digital waveguide exhaust AudioWorkletProcessor.
 * Zero per-frame allocations; modulated exclusively via native AudioParams.
 */
export function buildMotoWorkletSource(): string {
  return `
class ItOjtMotoSynthProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: "rpm", defaultValue: 1650, minValue: 0, maxValue: 13000, automationRate: "k-rate" },
      { name: "throttle", defaultValue: 0, minValue: 0, maxValue: 1, automationRate: "k-rate" },
      { name: "engineLoad", defaultValue: 0, minValue: -1, maxValue: 1, automationRate: "k-rate" },
      { name: "vvaBlend", defaultValue: 0, minValue: 0, maxValue: 1, automationRate: "k-rate" },
      { name: "ignitionCut", defaultValue: 0, minValue: 0, maxValue: 1, automationRate: "k-rate" },
      { name: "pipeDelayMs", defaultValue: 2.6, minValue: 0.6, maxValue: 8.5, automationRate: "k-rate" },
      { name: "pipeFeedback", defaultValue: 0.48, minValue: 0, maxValue: 0.86, automationRate: "k-rate" },
      { name: "pipeDamping", defaultValue: 0.36, minValue: 0.05, maxValue: 0.95, automationRate: "k-rate" },
      { name: "pulseSharpness", defaultValue: 3.8, minValue: 1.5, maxValue: 10.5, automationRate: "k-rate" },
      { name: "jitterAmount", defaultValue: 0.035, minValue: 0, maxValue: 0.12, automationRate: "k-rate" },
      { name: "overrunHollow", defaultValue: 0.45, minValue: 0, maxValue: 1, automationRate: "k-rate" },
      { name: "driveAmount", defaultValue: 2.6, minValue: 1, maxValue: 7.5, automationRate: "k-rate" },
      { name: "combNoiseMix", defaultValue: 0.24, minValue: 0, maxValue: 0.8, automationRate: "k-rate" },
      { name: "mechTickMix", defaultValue: 0.07, minValue: 0, maxValue: 0.4, automationRate: "k-rate" },
      { name: "asymBias", defaultValue: 0.16, minValue: 0, maxValue: 0.4, automationRate: "k-rate" }
    ];
  }

  constructor() {
    super();
    this.phase = 0;
    this.seed = 0x2f6e2b1;
    this.cycleAmp = 1.0;
    this.cycleRate = 1.0;
    this.delayLen = 1024;
    this.delayBuf = new Float32Array(this.delayLen);
    this.delayWrite = 0;
    this.pipeLp = 0;
    this.noiseLp = 0;
    this.dcPrevIn = 0;
    this.dcPrevOut = 0;
    this.wasCut = false;
    this.reignitePop = 0;
    this.stopped = false;
    this.port.onmessage = (ev) => {
      if (ev.data === "stop") this.stopped = true;
    };
  }

  nextRand() {
    let x = this.seed | 0;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.seed = x;
    return ((x >>> 0) / 4294967295) * 2 - 1;
  }

  process(_inputs, outputs, parameters) {
    if (this.stopped) return false;
    const outCh = outputs[0] && outputs[0][0];
    if (!outCh) return true;

    const rpm = parameters.rpm[0];
    if (rpm < 220) {
      outCh.fill(0);
      this.pipeLp *= 0.9;
      return true;
    }

    const throttle = parameters.throttle[0];
    const engineLoad = parameters.engineLoad[0];
    const vvaBlend = parameters.vvaBlend[0];
    const cutActive = parameters.ignitionCut[0] > 0.5;
    const pipeDelayMs = parameters.pipeDelayMs[0];
    const baseFb = parameters.pipeFeedback[0];
    const pipeDamp = parameters.pipeDamping[0];
    const sharpness = parameters.pulseSharpness[0];
    const jitter = parameters.jitterAmount[0];
    const overrunHollow = parameters.overrunHollow[0];
    const driveAmount = parameters.driveAmount[0];
    const combNoiseMix = parameters.combNoiseMix[0];
    const mechTickMix = parameters.mechTickMix[0];
    const asymBias = parameters.asymBias[0];

    const sr = sampleRate;
    const firingHz = Math.max(8, rpm / 120);
    const rpmNorm = Math.min(1, Math.max(0, (rpm - 1400) / 9500));
    const idleWeight = 1.0 - rpmNorm * 0.82;

    const posLoad = Math.max(0, engineLoad);
    const overrun = Math.max(0, -engineLoad);

    // Hotter exhaust gas at high RPM/load increases speed of sound -> slightly shorter effective pipe delay
    const thermalScale = 1.0 - rpmNorm * 0.08 - posLoad * 0.05;
    const delaySamples = Math.max(12, Math.min(this.delayLen - 4, (pipeDelayMs * thermalScale * 0.001) * sr));
    const effectiveFb = Math.min(0.85, baseFb + overrun * overrunHollow * 0.24 + vvaBlend * 0.04);
    const effectiveDrive = driveAmount * (0.62 + posLoad * 0.56 + vvaBlend * 0.24 - overrun * 0.24);

    if (this.wasCut && !cutActive) {
      // Unburnt fuel crackle/pop inside the header right as quickshifter/limiter restores spark
      this.reignitePop = 0.88;
    }
    this.wasCut = cutActive;

    const buf = this.delayBuf;
    const bufLen = this.delayLen;
    const mask = bufLen - 1;
    const invSr = 1 / sr;
    const twoPi = Math.PI * 2;
    const fourPi = Math.PI * 4;
    const popDecay = Math.exp(-invSr / 0.014);

    for (let i = 0; i < outCh.length; i += 1) {
      const pInc = firingHz * this.cycleRate * invSr;
      this.phase += pInc;
      if (this.phase >= 1.0) {
        this.phase -= 1.0;
        const r1 = this.nextRand();
        const r2 = this.nextRand();
        this.cycleAmp = 1.0 + r1 * jitter * idleWeight * 3.2;
        this.cycleRate = 1.0 + r2 * jitter * idleWeight * 0.65;
      }

      const p = this.phase;
      const white = this.nextRand();
      this.noiseLp += 0.22 * (white - this.noiseLp);

      let excitation = 0;
      if (cutActive) {
        // Muted spark: faint piston air-pumping + residual scavenging rush
        excitation = Math.sin(p * twoPi) * 0.045 + this.noiseLp * 0.04;
      } else {
        const attack = 1.0 - Math.exp(-p * (18.0 + sharpness * 4.5));
        const decay = Math.exp(-p * (4.2 + sharpness * 0.72));
        const blowdown = attack * decay * 2.6;
        const scavArg = (p - 0.48) / 0.14;
        const scavenging = -0.24 * Math.exp(-scavArg * scavArg);
        const crankBody = Math.sin(p * twoPi) * 0.24 + Math.sin(p * fourPi) * 0.14;

        const gasEnv = Math.exp(-p * 9.5);
        const gasTurb = this.noiseLp * gasEnv * combNoiseMix * (0.45 + posLoad * 0.95 + vvaBlend * 0.35);

        const loadGain = engineLoad >= 0
          ? 0.42 + posLoad * 0.68
          : 0.22 + (1.0 - overrun) * 0.14;

        // Overrun vacuum rumble (low-mid hollow scavenging noise when engine braking)
        const vacuumRumble = overrun > 0.05
          ? this.noiseLp * overrun * overrunHollow * 0.22
          : 0;

        excitation = ((blowdown + scavenging + crankBody) * loadGain + gasTurb) * this.cycleAmp + vacuumRumble;
      }

      // SOHC valvetrain mechanical click (2 valve events per 720 deg cycle)
      const vA = (p - 0.03) / 0.014;
      const vB = (p - 0.53) / 0.016;
      const valveA = Math.exp(-(vA * vA));
      const valveB = Math.exp(-(vB * vB));
      const mechTick = (valveA + valveB * 0.75) * white * mechTickMix * (0.35 + rpmNorm * 0.65 + vvaBlend * 0.35);

      // Re-ignition exhaust pop impulse injected directly into the header pipe
      let popExc = 0;
      if (this.reignitePop > 0.005) {
        popExc = (white * 0.65 + 0.35) * this.reignitePop * 1.15;
        this.reignitePop *= popDecay;
      }

      // Fractional-delay digital waveguide exhaust header resonator (linear interpolation)
      let readPos = this.delayWrite - delaySamples;
      if (readPos < 0) readPos += bufLen;
      const idx0 = (readPos | 0) & mask;
      const idx1 = (idx0 + 1) & mask;
      const frac = readPos - Math.floor(readPos);
      const delayed = buf[idx0] + (buf[idx1] - buf[idx0]) * frac;

      // 1-pole lowpass damping simulates muffler packing absorption
      this.pipeLp += pipeDamp * (delayed - this.pipeLp);
      const pipeInput = excitation + popExc + this.pipeLp * effectiveFb;
      // Softly bound feedback line to guarantee stability under high-Q bursts
      buf[this.delayWrite] = Math.tanh(pipeInput * 0.92);
      this.delayWrite = (this.delayWrite + 1) & mask;

      const combined = (excitation + popExc) * 0.5 + this.pipeLp * 0.68 + mechTick;
      const shaped = Math.tanh((combined + asymBias * combined * combined) * effectiveDrive);

      // 1-pole DC blocker prevents speaker thump from asymmetric saturation
      const dcOut = shaped - this.dcPrevIn + 0.995 * this.dcPrevOut;
      this.dcPrevIn = shaped;
      this.dcPrevOut = dcOut;

      // Keep headroom clean across all throttle/VVA states
      outCh[i] = dcOut * (0.58 + throttle * 0.14);
    }

    return true;
  }
}

registerProcessor("${MOTO_WORKLET_PROCESSOR_NAME}", ItOjtMotoSynthProcessor);
`;
}

const loadedContexts = new WeakSet<AudioContext>();
const failedContexts = new WeakSet<AudioContext>();
const loadingContexts = new WeakMap<AudioContext, Promise<boolean>>();

/**
 * Loads the inline AudioWorkletProcessor once per AudioContext using a revoked Blob URL.
 * Returns false cleanly if AudioWorklet is unavailable in the host environment.
 */
export function ensureMotoWorkletLoaded(ctx: AudioContext): Promise<boolean> {
  if (loadedContexts.has(ctx)) return Promise.resolve(true);
  if (failedContexts.has(ctx)) return Promise.resolve(false);
  if (typeof AudioWorkletNode === "undefined" || !ctx.audioWorklet) {
    failedContexts.add(ctx);
    return Promise.resolve(false);
  }
  const pending = loadingContexts.get(ctx);
  if (pending) return pending;

  const task = (async (): Promise<boolean> => {
    let url: string | null = null;
    try {
      const blob = new Blob([buildMotoWorkletSource()], {
        type: "application/javascript",
      });
      url = URL.createObjectURL(blob);
      await ctx.audioWorklet.addModule(url);
      loadedContexts.add(ctx);
      return true;
    } catch {
      failedContexts.add(ctx);
      return false;
    } finally {
      if (url) URL.revokeObjectURL(url);
      loadingContexts.delete(ctx);
    }
  })();

  loadingContexts.set(ctx, task);
  return task;
}

export function isMotoWorkletReady(ctx: AudioContext): boolean {
  return loadedContexts.has(ctx);
}
