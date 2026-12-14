import type { MotorcycleModelId } from "@/lib/world/outdoors/motorcycle-specs";

export interface ModelAcousticProfile {
  readonly harmonics: readonly number[];
  readonly formant1Hz: number;
  readonly formant1Q: number;
  readonly formant2Hz: number;
  readonly formant2Q: number;
  readonly lowpassBase: number;
  readonly lowpassSpan: number;
  readonly cvtWhineGain: number;
  readonly cvtBaseHz: number;
  readonly intakeGain: number;
  readonly intakeHz: number;
  readonly baseVol: number;
  readonly driveAmount: number;
}

export const ACOUSTIC_PROFILES: Record<MotorcycleModelId, ModelAcousticProfile> = {
  pcx: {
    harmonics: [1.0, 0.58, 0.34, 0.16, 0.08, 0.04],
    formant1Hz: 112,
    formant1Q: 2.6,
    formant2Hz: 390,
    formant2Q: 1.5,
    lowpassBase: 260,
    lowpassSpan: 680,
    cvtWhineGain: 0.09,
    cvtBaseHz: 520,
    intakeGain: 0.04,
    intakeHz: 740,
    baseVol: 0.055,
    driveAmount: 2.2,
  },
  click160: {
    harmonics: [1.0, 0.68, 0.44, 0.24, 0.12, 0.06],
    formant1Hz: 138,
    formant1Q: 2.4,
    formant2Hz: 540,
    formant2Q: 1.8,
    lowpassBase: 310,
    lowpassSpan: 820,
    cvtWhineGain: 0.12,
    cvtBaseHz: 610,
    intakeGain: 0.05,
    intakeHz: 860,
    baseVol: 0.058,
    driveAmount: 2.8,
  },
  aerox: {
    harmonics: [1.0, 0.82, 0.62, 0.42, 0.25, 0.14, 0.08],
    formant1Hz: 106,
    formant1Q: 3.1,
    formant2Hz: 690,
    formant2Q: 2.2,
    lowpassBase: 340,
    lowpassSpan: 1180,
    cvtWhineGain: 0.08,
    cvtBaseHz: 580,
    intakeGain: 0.14,
    intakeHz: 1180,
    baseVol: 0.066,
    driveAmount: 4.1,
  },
  nmax: {
    harmonics: [1.0, 0.66, 0.46, 0.28, 0.15, 0.08],
    formant1Hz: 116,
    formant1Q: 2.8,
    formant2Hz: 510,
    formant2Q: 1.9,
    lowpassBase: 290,
    lowpassSpan: 940,
    cvtWhineGain: 0.16,
    cvtBaseHz: 680,
    intakeGain: 0.09,
    intakeHz: 1020,
    baseVol: 0.06,
    driveAmount: 3.1,
  },
  sportsbike: {
    harmonics: [1.0, 0.92, 0.78, 0.62, 0.46, 0.34, 0.22, 0.14, 0.09],
    formant1Hz: 152,
    formant1Q: 2.9,
    formant2Hz: 1020,
    formant2Q: 2.5,
    lowpassBase: 460,
    lowpassSpan: 2250,
    cvtWhineGain: 0.04,
    cvtBaseHz: 940,
    intakeGain: 0.22,
    intakeHz: 1560,
    baseVol: 0.072,
    driveAmount: 5.4,
  },
};

let sharedAudioCtx: AudioContext | null = null;
let cachedNoiseBuf: AudioBuffer | null = null;

export function ensureMotoAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new Ctor();
    cachedNoiseBuf = null;
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function closeMotoAudioCtx(): void {
  if (sharedAudioCtx && sharedAudioCtx.state !== "closed") {
    void sharedAudioCtx.close().catch(() => {});
  }
  sharedAudioCtx = null;
  cachedNoiseBuf = null;
}

export function getMotoNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuf && cachedNoiseBuf.sampleRate === ctx.sampleRate) return cachedNoiseBuf;
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < len; i += 1) {
    const w = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + w * 0.029;
    b1 = 0.985 * b1 + w * 0.032;
    b2 = 0.95 * b2 + w * 0.048;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.18) * 1.4));
  }
  cachedNoiseBuf = buf;
  return buf;
}

export function playMotoShiftPopSfx(isUpshift: boolean): void {
  const ctx = ensureMotoAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const noise = ctx.createBufferSource();
  noise.buffer = getMotoNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(isUpshift ? 420 : 620, now);
  bp.Q.value = 1.8;
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.11, now);
  nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
  noise.connect(bp);
  bp.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.095);

  const thump = ctx.createOscillator();
  const tGain = ctx.createGain();
  thump.type = "triangle";
  thump.frequency.setValueAtTime(isUpshift ? 128 : 185, now);
  thump.frequency.exponentialRampToValueAtTime(48, now + 0.09);
  tGain.gain.setValueAtTime(0.09, now);
  tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
  thump.connect(tGain);
  tGain.connect(ctx.destination);
  thump.start(now);
  thump.stop(now + 0.11);
}

export function playMotoDecelPopSfx(): void {
  const ctx = ensureMotoAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const offset of [0, 0.075, 0.17]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(110 - offset * 120, now + offset);
    osc.frequency.exponentialRampToValueAtTime(44, now + offset + 0.055);
    g.gain.setValueAtTime(0.055, now + offset);
    g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.06);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.065);
  }
}

export function playMotoStarterSfx(isSilentAcg: boolean): void {
  const ctx = ensureMotoAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (isSilentAcg) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(78, now + 0.16);
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
    return;
  }
  for (const offset of [0, 0.095, 0.19]) {
    const osc = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(118, now + offset);
    osc.frequency.exponentialRampToValueAtTime(190, now + offset + 0.075);
    filt.type = "bandpass";
    filt.frequency.value = 340;
    filt.Q.value = 2.0;
    g.gain.setValueAtTime(0.052, now + offset);
    g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.088);
    osc.connect(filt);
    filt.connect(g);
    g.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.092);
  }
  const catchOsc = ctx.createOscillator();
  const cGain = ctx.createGain();
  catchOsc.type = "triangle";
  catchOsc.frequency.setValueAtTime(145, now + 0.27);
  catchOsc.frequency.exponentialRampToValueAtTime(76, now + 0.45);
  cGain.gain.setValueAtTime(0.068, now + 0.27);
  cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
  catchOsc.connect(cGain);
  cGain.connect(ctx.destination);
  catchOsc.start(now + 0.27);
  catchOsc.stop(now + 0.49);
}

export function playMotoHornSfx(model: MotorcycleModelId): void {
  const ctx = ensureMotoAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const freqs = model === "sportsbike" ? [415, 520] : [435];
  for (const f of freqs) {
    const osc = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(f, now);
    bp.type = "bandpass";
    bp.frequency.value = f * 2.2;
    bp.Q.value = 1.6;
    g.gain.setValueAtTime(0.048, now);
    g.gain.setValueAtTime(0.048, now + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  }
}

export function playSignalTickSfx(isTick: boolean): void {
  const ctx = ensureMotoAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(isTick ? 1180 : 880, now);
  g.gain.setValueAtTime(0.015, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.025);
}

export function playTireSkidSfx(): void {
  const ctx = ensureMotoAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const noise = ctx.createBufferSource();
  noise.buffer = getMotoNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(1420, now);
  bp.frequency.exponentialRampToValueAtTime(980, now + 0.16);
  bp.Q.value = 9.0;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.06, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
  noise.connect(bp);
  bp.connect(g);
  g.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.18);
}
