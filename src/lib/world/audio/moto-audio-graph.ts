import {
  getExhaustCanisterIrBuffer,
  type ModelAcousticProfile,
} from "@/lib/world/audio/moto-audio-profiles";
import { getMotoNoiseBuffer } from "@/lib/world/audio/moto-audio-sfx";
import {
  isMotoWorkletReady,
  MOTO_WORKLET_PROCESSOR_NAME,
} from "@/lib/world/audio/moto-audio-worklet";
import type { MotorcycleModelId } from "@/lib/world/outdoors/motorcycle-specs";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export type MotoAudioTier = "potato" | "eco" | "rich";

export interface FallbackCoreNodes {
  combustionOsc: OscillatorNode;
  subPulseOsc: OscillatorNode;
  thumpLfo: OscillatorNode;
  thumpDepth: GainNode;
  thumpGate: GainNode;
  driveGain: GainNode;
  shaper: WaveShaperNode;
}

export interface LiveMotoSynth {
  ctx: AudioContext;
  model: MotorcycleModelId;
  tierKey: MotoAudioTier;
  usingWorklet: boolean;
  workletNode: AudioWorkletNode | null;
  fallback: FallbackCoreNodes | null;
  formant1: BiquadFilterNode;
  formant2: BiquadFilterNode;
  lowpass: BiquadFilterNode;
  canisterDry: GainNode;
  canisterWet: GainNode | null;
  canisterIr: ConvolverNode | null;
  gearWhineOsc: OscillatorNode;
  gearWhineFilter: BiquadFilterNode;
  gearWhineGain: GainNode;
  servoOsc: OscillatorNode | null;
  servoHarmOsc: OscillatorNode | null;
  servoGain: GainNode | null;
  mechNoise: AudioBufferSourceNode;
  mechFilter: BiquadFilterNode;
  mechGain: GainNode;
  intakeNoise: AudioBufferSourceNode;
  intakeFilter: BiquadFilterNode;
  intakeGain: GainNode;
  windNoise: AudioBufferSourceNode | null;
  windFilter: BiquadFilterNode | null;
  windGain: GainNode | null;
  driftNoise: AudioBufferSourceNode;
  driftBp1: BiquadFilterNode;
  driftBp2: BiquadFilterNode;
  driftGain: GainNode;
  masterGain: GainNode;
  safetyLimiter: DynamicsCompressorNode;
}

export function resolveMotoAudioTier(quality?: WorldGraphicsQuality): MotoAudioTier {
  if (quality === "potato") return "potato";
  if (quality === "eco") return "eco";
  return "rich";
}

function makeAsymmetricExhaustCurve(drive: number, asym: number): Float32Array<ArrayBuffer> {
  const n = 512;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i += 1) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh((x + asym * x * x) * drive);
  }
  return curve;
}

function buildCombustionWave(ctx: AudioContext, harmonics: readonly number[]): PeriodicWave {
  const real = new Float32Array(harmonics.length + 1);
  const imag = new Float32Array(harmonics.length + 1);
  for (let i = 0; i < harmonics.length; i += 1) {
    real[i + 1] = harmonics[i]! * 0.65;
    imag[i + 1] = harmonics[i]! * 0.75;
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

export function setMotoWorkletParam(
  node: AudioWorkletNode,
  name: string,
  value: number,
  now: number,
  tau: number,
): void {
  const param = node.parameters.get(name);
  if (param) param.setTargetAtTime(value, now, tau);
}

/** Constructs the complete Web Audio synthesis & transmission graph for a mounted motorcycle. */
export function buildLiveMotoSynth(
  ctx: AudioContext,
  model: MotorcycleModelId,
  prof: ModelAcousticProfile,
  tierKey: MotoAudioTier,
): LiveMotoSynth {
  const noiseBuf = getMotoNoiseBuffer(ctx);
  const useWorklet = tierKey !== "potato" && isMotoWorkletReady(ctx);

  const formant1 = ctx.createBiquadFilter();
  formant1.type = "peaking";
  formant1.frequency.value = prof.formant1Hz;
  formant1.Q.value = prof.formant1Q;
  formant1.gain.value = prof.formant1GainDb;

  const formant2 = ctx.createBiquadFilter();
  formant2.type = "peaking";
  formant2.frequency.value = prof.formant2Hz;
  formant2.Q.value = prof.formant2Q;
  formant2.gain.value = prof.formant2GainDb;

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.Q.value = 1.05;

  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.0001;

  const canisterDry = ctx.createGain();
  canisterDry.gain.value = tierKey === "rich" ? 1 - prof.irWetMix * 0.5 : 1.0;

  let canisterIr: ConvolverNode | null = null;
  let canisterWet: GainNode | null = null;
  let workletNode: AudioWorkletNode | null = null;
  let fallback: FallbackCoreNodes | null = null;

  if (useWorklet) {
    workletNode = new AudioWorkletNode(ctx, MOTO_WORKLET_PROCESSOR_NAME, {
      numberOfInputs: 0,
      numberOfOutputs: 1,
      outputChannelCount: [1],
    });
    const now = ctx.currentTime;
    setMotoWorkletParam(workletNode, "pipeDelayMs", prof.pipeDelayMs, now, 0.01);
    setMotoWorkletParam(workletNode, "pipeFeedback", prof.pipeFeedback, now, 0.01);
    setMotoWorkletParam(workletNode, "pipeDamping", prof.pipeDamping, now, 0.01);
    setMotoWorkletParam(workletNode, "pulseSharpness", prof.pulseSharpness, now, 0.01);
    setMotoWorkletParam(workletNode, "jitterAmount", prof.idleJitter, now, 0.01);
    setMotoWorkletParam(workletNode, "overrunHollow", prof.overrunHollow, now, 0.01);
    setMotoWorkletParam(workletNode, "driveAmount", prof.driveAmount, now, 0.01);
    setMotoWorkletParam(workletNode, "combNoiseMix", prof.combNoiseMix, now, 0.01);
    setMotoWorkletParam(workletNode, "mechTickMix", prof.mechTickMix, now, 0.01);
    setMotoWorkletParam(workletNode, "asymBias", prof.asymBias, now, 0.01);
    workletNode.connect(formant1);
  } else {
    const combustionOsc = ctx.createOscillator();
    combustionOsc.setPeriodicWave(buildCombustionWave(ctx, prof.harmonics));
    const subPulseOsc = ctx.createOscillator();
    subPulseOsc.type = "triangle";
    const thumpLfo = ctx.createOscillator();
    thumpLfo.type = "sawtooth";
    const thumpDepth = ctx.createGain();
    const thumpGate = ctx.createGain();
    thumpGate.gain.value = 0.72;
    thumpDepth.gain.value = 0.28;
    const driveGain = ctx.createGain();
    driveGain.gain.value = 0.65;
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeAsymmetricExhaustCurve(prof.driveAmount, prof.asymBias);
    shaper.oversample = tierKey === "potato" ? "none" : "2x";

    combustionOsc.connect(thumpGate);
    subPulseOsc.connect(thumpGate);
    thumpLfo.connect(thumpDepth);
    thumpDepth.connect(thumpGate.gain);
    thumpGate.connect(driveGain);
    driveGain.connect(shaper);
    shaper.connect(formant1);

    combustionOsc.start();
    subPulseOsc.start();
    thumpLfo.start();
    fallback = {
      combustionOsc,
      subPulseOsc,
      thumpLfo,
      thumpDepth,
      thumpGate,
      driveGain,
      shaper,
    };
  }

  formant1.connect(formant2);
  formant2.connect(lowpass);
  lowpass.connect(canisterDry);
  canisterDry.connect(masterGain);

  if (tierKey === "rich") {
    canisterIr = ctx.createConvolver();
    canisterIr.normalize = false;
    canisterIr.buffer = getExhaustCanisterIrBuffer(ctx, model);
    canisterWet = ctx.createGain();
    canisterWet.gain.value = prof.irWetMix;
    lowpass.connect(canisterIr);
    canisterIr.connect(canisterWet);
    canisterWet.connect(masterGain);
  }

  // Transmission gear whine (CVT helical rear gear / YECVT gear train / R15M straight-cut primary gear)
  const gearWhineOsc = ctx.createOscillator();
  gearWhineOsc.type = prof.transmissionKind === "manual-6" ? "sawtooth" : "triangle";
  const gearWhineFilter = ctx.createBiquadFilter();
  gearWhineFilter.type = "bandpass";
  gearWhineFilter.frequency.value = prof.gearWhineBaseHz;
  gearWhineFilter.Q.value = prof.transmissionKind === "manual-6" ? 5.2 : 4.0;
  const gearWhineGain = ctx.createGain();
  gearWhineGain.gain.value = 0.0001;
  gearWhineOsc.connect(gearWhineFilter);
  gearWhineFilter.connect(gearWhineGain);
  gearWhineGain.connect(masterGain);
  gearWhineOsc.start();

  // YECVT brushless electric actuator servo whine (NMAX Tech MAX / Turbo only)
  let servoOsc: OscillatorNode | null = null;
  let servoHarmOsc: OscillatorNode | null = null;
  let servoGain: GainNode | null = null;
  if (prof.transmissionKind === "yecvt" && prof.servoWhineGain > 0) {
    servoOsc = ctx.createOscillator();
    servoOsc.type = "sine";
    servoHarmOsc = ctx.createOscillator();
    servoHarmOsc.type = "triangle";
    servoGain = ctx.createGain();
    servoGain.gain.value = 0.0001;
    const harmAtten = ctx.createGain();
    harmAtten.gain.value = 0.35;
    servoOsc.connect(servoGain);
    servoHarmOsc.connect(harmAtten);
    harmAtten.connect(servoGain);
    servoGain.connect(masterGain);
    servoOsc.start();
    servoHarmOsc.start();
  }

  // Belt / cooling fan whir (CVT/YECVT) OR roller chain & sprocket metallic whir (R15M)
  const mechNoise = ctx.createBufferSource();
  mechNoise.buffer = noiseBuf;
  mechNoise.loop = true;
  const mechFilter = ctx.createBiquadFilter();
  mechFilter.type = "bandpass";
  mechFilter.frequency.value = prof.beltOrChainHz;
  mechFilter.Q.value = prof.transmissionKind === "manual-6" ? 3.8 : 2.1;
  const mechGain = ctx.createGain();
  mechGain.gain.value = 0.0001;
  mechNoise.connect(mechFilter);
  mechFilter.connect(mechGain);
  mechGain.connect(masterGain);
  mechNoise.start();

  // Airbox intake induction howl (dramatic on VVA cam switch + 1st-person cockpit POV)
  const intakeNoise = ctx.createBufferSource();
  intakeNoise.buffer = noiseBuf;
  intakeNoise.loop = true;
  const intakeFilter = ctx.createBiquadFilter();
  intakeFilter.type = "bandpass";
  intakeFilter.frequency.value = prof.intakeHz;
  intakeFilter.Q.value = 1.85;
  const intakeGain = ctx.createGain();
  intakeGain.gain.value = 0.0001;
  intakeNoise.connect(intakeFilter);
  intakeFilter.connect(intakeGain);
  intakeGain.connect(masterGain);
  intakeNoise.start();

  // Aerodynamic helmet wind rush for 1st-person cockpit POV (rich tier only)
  let windNoise: AudioBufferSourceNode | null = null;
  let windFilter: BiquadFilterNode | null = null;
  let windGain: GainNode | null = null;
  if (tierKey === "rich") {
    windNoise = ctx.createBufferSource();
    windNoise.buffer = noiseBuf;
    windNoise.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 340;
    windFilter.Q.value = 0.75;
    windGain = ctx.createGain();
    windGain.gain.value = 0.0001;
    windNoise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ctx.destination);
    windNoise.start();
  }

  // Drift tire screech
  const driftNoise = ctx.createBufferSource();
  driftNoise.buffer = noiseBuf;
  driftNoise.loop = true;
  const driftBp1 = ctx.createBiquadFilter();
  driftBp1.type = "bandpass";
  driftBp1.frequency.value = 1040;
  driftBp1.Q.value = 9.5;
  const driftBp2 = ctx.createBiquadFilter();
  driftBp2.type = "bandpass";
  driftBp2.frequency.value = 1880;
  driftBp2.Q.value = 11.0;
  const driftGain = ctx.createGain();
  driftGain.gain.value = 0.0001;
  driftNoise.connect(driftBp1);
  driftNoise.connect(driftBp2);
  driftBp1.connect(driftGain);
  driftBp2.connect(driftGain);
  driftGain.connect(ctx.destination);
  driftNoise.start();

  const safetyLimiter = ctx.createDynamicsCompressor();
  safetyLimiter.threshold.value = -6;
  safetyLimiter.knee.value = 8;
  safetyLimiter.ratio.value = 8;
  safetyLimiter.attack.value = 0.003;
  safetyLimiter.release.value = 0.09;
  masterGain.connect(safetyLimiter);
  safetyLimiter.connect(ctx.destination);

  return {
    ctx,
    model,
    tierKey,
    usingWorklet: useWorklet,
    workletNode,
    fallback,
    formant1,
    formant2,
    lowpass,
    canisterDry,
    canisterWet,
    canisterIr,
    gearWhineOsc,
    gearWhineFilter,
    gearWhineGain,
    servoOsc,
    servoHarmOsc,
    servoGain,
    mechNoise,
    mechFilter,
    mechGain,
    intakeNoise,
    intakeFilter,
    intakeGain,
    windNoise,
    windFilter,
    windGain,
    driftNoise,
    driftBp1,
    driftBp2,
    driftGain,
    masterGain,
    safetyLimiter,
  };
}
