import {
  ACOUSTIC_PROFILES,
  closeMotoAudioCtx,
  ensureMotoAudioCtx,
  getMotoNoiseBuffer,
  playMotoDecelPopSfx,
  playMotoHornSfx,
  playMotoShiftPopSfx,
  playMotoStarterSfx,
  playSignalTickSfx,
  playTireSkidSfx,
} from "@/lib/world/audio/moto-audio-sfx";
import type { MotorcycleModelId } from "@/lib/world/outdoors/motorcycle-specs";

export {
  playMotoDecelPopSfx,
  playMotoHornSfx,
  playMotoShiftPopSfx,
  playMotoStarterSfx,
  playSignalTickSfx,
  playTireSkidSfx,
};

interface LiveMotoSynth {
  ctx: AudioContext;
  model: MotorcycleModelId;
  combustionOsc: OscillatorNode;
  subPulseOsc: OscillatorNode;
  thumpLfo: OscillatorNode;
  thumpDepth: GainNode;
  thumpGate: GainNode;
  cvtOsc: OscillatorNode;
  cvtGain: GainNode;
  intakeNoise: AudioBufferSourceNode;
  intakeFilter: BiquadFilterNode;
  intakeGain: GainNode;
  driftNoise: AudioBufferSourceNode;
  driftBp1: BiquadFilterNode;
  driftBp2: BiquadFilterNode;
  driftGain: GainNode;
  driveGain: GainNode;
  shaper: WaveShaperNode;
  formant1: BiquadFilterNode;
  formant2: BiquadFilterNode;
  lowpass: BiquadFilterNode;
  masterGain: GainNode;
}

let synth: LiveMotoSynth | null = null;

function makeAsymmetricExhaustCurve(drive: number): Float32Array<ArrayBuffer> {
  const n = 512;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i += 1) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh((x + 0.14 * x * x) * drive);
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

/** Starts or updates continuous physically-inspired 4-stroke single-cylinder motorcycle audio + drift screech. */
export function updateMotoAudio(params: {
  model: MotorcycleModelId;
  rpm: number;
  redlineRpm: number;
  speedKph: number;
  throttle: number;
  vvaActive: boolean;
  issStandby: boolean;
  yShiftLevel?: number;
  driftIntensity?: number;
  muted?: boolean;
}): void {
  if (params.muted) {
    stopMotoAudio();
    return;
  }
  const ctx = ensureMotoAudioCtx();
  if (!ctx) return;

  const prof = ACOUSTIC_PROFILES[params.model];

  if (!synth || synth.ctx !== ctx || synth.model !== params.model) {
    stopMotoAudio();
    const noiseBuf = getMotoNoiseBuffer(ctx);

    const combustionOsc = ctx.createOscillator();
    combustionOsc.setPeriodicWave(buildCombustionWave(ctx, prof.harmonics));

    const subPulseOsc = ctx.createOscillator();
    subPulseOsc.type = "triangle";

    const thumpLfo = ctx.createOscillator();
    thumpLfo.type = "sine";
    const thumpDepth = ctx.createGain();
    const thumpGate = ctx.createGain();
    thumpGate.gain.value = 0.78;
    thumpDepth.gain.value = 0.24;

    const driveGain = ctx.createGain();
    driveGain.gain.value = 0.65;
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeAsymmetricExhaustCurve(prof.driveAmount);
    shaper.oversample = "2x";

    const formant1 = ctx.createBiquadFilter();
    formant1.type = "peaking";
    formant1.frequency.value = prof.formant1Hz;
    formant1.Q.value = prof.formant1Q;
    formant1.gain.value = 8.5;

    const formant2 = ctx.createBiquadFilter();
    formant2.type = "peaking";
    formant2.frequency.value = prof.formant2Hz;
    formant2.Q.value = prof.formant2Q;
    formant2.gain.value = 5.5;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.Q.value = 1.1;

    const cvtOsc = ctx.createOscillator();
    cvtOsc.type = "sine";
    const cvtGain = ctx.createGain();
    cvtGain.gain.value = 0.0001;

    const intakeNoise = ctx.createBufferSource();
    intakeNoise.buffer = noiseBuf;
    intakeNoise.loop = true;
    const intakeFilter = ctx.createBiquadFilter();
    intakeFilter.type = "bandpass";
    intakeFilter.frequency.value = prof.intakeHz;
    intakeFilter.Q.value = 1.6;
    const intakeGain = ctx.createGain();
    intakeGain.gain.value = 0.0001;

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

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;

    combustionOsc.connect(thumpGate);
    subPulseOsc.connect(thumpGate);
    thumpLfo.connect(thumpDepth);
    thumpDepth.connect(thumpGate.gain);

    thumpGate.connect(driveGain);
    driveGain.connect(shaper);
    shaper.connect(formant1);
    formant1.connect(formant2);
    formant2.connect(lowpass);
    lowpass.connect(masterGain);

    cvtOsc.connect(cvtGain);
    cvtGain.connect(masterGain);

    intakeNoise.connect(intakeFilter);
    intakeFilter.connect(intakeGain);
    intakeGain.connect(masterGain);

    masterGain.connect(ctx.destination);

    driftNoise.connect(driftBp1);
    driftNoise.connect(driftBp2);
    driftBp1.connect(driftGain);
    driftBp2.connect(driftGain);
    driftGain.connect(ctx.destination);

    combustionOsc.start();
    subPulseOsc.start();
    thumpLfo.start();
    cvtOsc.start();
    intakeNoise.start();
    driftNoise.start();

    synth = {
      ctx,
      model: params.model,
      combustionOsc,
      subPulseOsc,
      thumpLfo,
      thumpDepth,
      thumpGate,
      cvtOsc,
      cvtGain,
      intakeNoise,
      intakeFilter,
      intakeGain,
      driftNoise,
      driftBp1,
      driftBp2,
      driftGain,
      driveGain,
      shaper,
      formant1,
      formant2,
      lowpass,
      masterGain,
    };
  }

  const now = ctx.currentTime;
  const drift = Math.max(0, Math.min(1, params.driftIntensity ?? 0));

  const screechVol = drift > 0.14 && params.speedKph > 16 ? drift * 0.085 : 0.0001;
  synth.driftBp1.frequency.setTargetAtTime(940 + params.speedKph * 3.4, now, 0.04);
  synth.driftBp2.frequency.setTargetAtTime(1740 + params.speedKph * 5.2, now, 0.04);
  synth.driftGain.gain.setTargetAtTime(screechVol, now, 0.035);

  if (params.issStandby || params.rpm < 350) {
    synth.masterGain.gain.setTargetAtTime(0.0001, now, 0.06);
    synth.cvtGain.gain.setTargetAtTime(0.0001, now, 0.05);
    synth.intakeGain.gain.setTargetAtTime(0.0001, now, 0.05);
    return;
  }

  const rpmNorm = Math.max(0, Math.min(1, params.rpm / Math.max(1000, params.redlineRpm)));
  const firingHz = Math.max(11, params.rpm / 120);
  const coreHz = firingHz * 2.0;

  synth.combustionOsc.frequency.setTargetAtTime(coreHz, now, 0.025);
  synth.subPulseOsc.frequency.setTargetAtTime(Math.max(26, firingHz), now, 0.025);
  synth.thumpLfo.frequency.setTargetAtTime(firingHz, now, 0.025);
  synth.thumpDepth.gain.setTargetAtTime(0.36 - rpmNorm * 0.24, now, 0.04);

  synth.driveGain.gain.setTargetAtTime(
    0.55 + params.throttle * 0.95 + (params.vvaActive ? 0.35 : 0),
    now,
    0.03,
  );
  const cutoff =
    prof.lowpassBase +
    rpmNorm * prof.lowpassSpan +
    params.throttle * (prof.lowpassSpan * 0.45) +
    (params.vvaActive ? 460 : 0);
  synth.lowpass.frequency.setTargetAtTime(cutoff, now, 0.035);

  const yShift = params.yShiftLevel ?? 0;
  const speedNorm = Math.min(1, Math.abs(params.speedKph) / 130);
  synth.cvtOsc.frequency.setTargetAtTime(
    prof.cvtBaseHz + speedNorm * 1150 + yShift * 260,
    now,
    0.04,
  );
  synth.cvtGain.gain.setTargetAtTime(
    speedNorm > 0.03 ? prof.cvtWhineGain * (0.25 + speedNorm * 0.75 + yShift * 0.2) : 0.0001,
    now,
    0.05,
  );

  synth.intakeFilter.frequency.setTargetAtTime(
    prof.intakeHz + rpmNorm * 950 + (params.vvaActive ? 420 : 0),
    now,
    0.04,
  );
  const intakeVol =
    prof.intakeGain *
    (0.15 + params.throttle * 0.85) *
    (params.vvaActive ? 1.85 : 0.45 + rpmNorm * 0.5);
  synth.intakeGain.gain.setTargetAtTime(Math.max(0.0001, intakeVol), now, 0.04);

  const vol = prof.baseVol * (0.62 + params.throttle * 0.65 + rpmNorm * 0.48);
  synth.masterGain.gain.setTargetAtTime(vol, now, 0.04);
}

export function stopMotoAudio(): void {
  if (!synth) return;
  try {
    synth.combustionOsc.stop();
    synth.subPulseOsc.stop();
    synth.thumpLfo.stop();
    synth.cvtOsc.stop();
    synth.intakeNoise.stop();
    synth.driftNoise.stop();
    synth.masterGain.disconnect();
    synth.driftGain.disconnect();
  } catch {
    // Ignore already-stopped nodes.
  }
  synth = null;
}

export function releaseMotoAudioContext(): void {
  stopMotoAudio();
  closeMotoAudioCtx();
}
