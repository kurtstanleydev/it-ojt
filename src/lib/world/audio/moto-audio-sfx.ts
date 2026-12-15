import {
  ACOUSTIC_PROFILES,
  clearExhaustCanisterIrCache,
  type ModelAcousticProfile,
} from "@/lib/world/audio/moto-audio-profiles";
import type { MotorcycleModelId } from "@/lib/world/outdoors/motorcycle-specs";
import type { MotoStarterType } from "@/lib/world/vehicles/motorcycle-drivetrain-specs";

export { ACOUSTIC_PROFILES, type ModelAcousticProfile };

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
  clearExhaustCanisterIrCache();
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

/**
 * Plays model-aware shift acoustics:
 * - R15M manual-6: mechanical shift-drum clunk + quickshifter ignition-cut exhaust crack (up) or rev-blip bark (down)
 * - NMAX YECVT: brushless electric actuator servo chirp + subtle exhaust bark
 */
export function playMotoShiftPopSfx(
  isUpshift: boolean,
  model: MotorcycleModelId = "sportsbike",
): void {
  const ctx = ensureMotoAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (model === "nmax") {
    // Authentic YECVT electric actuator servo chirp during Y-Shift ratio steps
    const servo = ctx.createOscillator();
    const sGain = ctx.createGain();
    servo.type = "triangle";
    servo.frequency.setValueAtTime(isUpshift ? 1820 : 1240, now);
    servo.frequency.exponentialRampToValueAtTime(isUpshift ? 1280 : 1960, now + 0.095);
    sGain.gain.setValueAtTime(0.038, now);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    servo.connect(sGain);
    sGain.connect(ctx.destination);
    servo.start(now);
    servo.stop(now + 0.12);
  } else {
    // Crisp mechanical gearbox shift-drum metallic clunk
    const clunk = ctx.createOscillator();
    const cGain = ctx.createGain();
    clunk.type = "triangle";
    clunk.frequency.setValueAtTime(isUpshift ? 860 : 720, now);
    clunk.frequency.exponentialRampToValueAtTime(210, now + 0.028);
    cGain.gain.setValueAtTime(0.042, now);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    clunk.connect(cGain);
    cGain.connect(ctx.destination);
    clunk.start(now);
    clunk.stop(now + 0.04);
  }

  // Exhaust pressure crack / bark timed right at re-ignition (60ms after quickshift cut on R15M upshift)
  const popOffset = model === "sportsbike" && isUpshift ? 0.055 : 0.005;
  const noise = ctx.createBufferSource();
  noise.buffer = getMotoNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(
    model === "sportsbike" ? (isUpshift ? 680 : 540) : 440,
    now + popOffset,
  );
  bp.Q.value = model === "sportsbike" ? 2.2 : 1.7;
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(model === "nmax" ? 0.055 : 0.105, now + popOffset);
  nGain.gain.exponentialRampToValueAtTime(0.0001, now + popOffset + 0.085);
  noise.connect(bp);
  bp.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(now + popOffset);
  noise.stop(now + popOffset + 0.095);

  const thump = ctx.createOscillator();
  const tGain = ctx.createGain();
  thump.type = "triangle";
  thump.frequency.setValueAtTime(isUpshift ? 148 : 196, now + popOffset);
  thump.frequency.exponentialRampToValueAtTime(48, now + popOffset + 0.085);
  tGain.gain.setValueAtTime(model === "nmax" ? 0.052 : 0.088, now + popOffset);
  tGain.gain.exponentialRampToValueAtTime(0.0001, now + popOffset + 0.095);
  thump.connect(tGain);
  tGain.connect(ctx.destination);
  thump.start(now + popOffset);
  thump.stop(now + popOffset + 0.105);
}

/** Plays realistic closed-throttle exhaust overrun crackles/pops tuned per motorcycle. */
export function playMotoDecelPopSfx(model: MotorcycleModelId = "sportsbike"): void {
  const ctx = ensureMotoAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const isR15 = model === "sportsbike";
  const isNmax = model === "nmax";
  const offsets = isNmax ? [0, 0.095] : isR15 ? [0, 0.062, 0.14, 0.23] : [0, 0.082, 0.185];
  const baseGain = isNmax ? 0.032 : isR15 ? 0.062 : 0.052;

  for (const offset of offsets) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime((isR15 ? 168 : 118) - offset * 150, now + offset);
    osc.frequency.exponentialRampToValueAtTime(44, now + offset + 0.052);
    g.gain.setValueAtTime(baseGain, now + offset);
    g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.058);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.065);

    if (isR15 || model === "aerox") {
      const puff = ctx.createBufferSource();
      puff.buffer = getMotoNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(isR15 ? 920 : 620, now + offset);
      bp.Q.value = 2.4;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(baseGain * 0.85, now + offset);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.045);
      puff.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      puff.start(now + offset);
      puff.stop(now + offset + 0.055);
    }
  }
}

/**
 * Plays accurate motorcycle ignition starter hardware:
 * - "acg" (Honda PCX 160 / Click 160): Ultra-quiet magnetic ACG spin + soft single-cyl catch
 * - "smg" (Yamaha Aerox 155 / NMAX 155): Silent brushless SMG generator spin + crisp Blue Core catch
 * - "geared" (Yamaha R15M): Traditional 3-compression Bendix starter crank + sprag release + catch flare
 */
export function playMotoStarterSfx(starter: MotoStarterType | boolean): void {
  const ctx = ensureMotoAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const kind: MotoStarterType =
    typeof starter === "boolean" ? (starter ? "acg" : "geared") : starter;

  if (kind === "acg" || kind === "smg") {
    const spin = ctx.createOscillator();
    const sGain = ctx.createGain();
    spin.type = "sine";
    spin.frequency.setValueAtTime(kind === "smg" ? 172 : 124, now);
    spin.frequency.exponentialRampToValueAtTime(kind === "smg" ? 96 : 74, now + 0.15);
    sGain.gain.setValueAtTime(kind === "smg" ? 0.036 : 0.028, now);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
    spin.connect(sGain);
    sGain.connect(ctx.destination);
    spin.start(now);
    spin.stop(now + 0.18);

    const catchThump = ctx.createOscillator();
    const cGain = ctx.createGain();
    catchThump.type = "triangle";
    catchThump.frequency.setValueAtTime(kind === "smg" ? 116 : 94, now + 0.11);
    catchThump.frequency.exponentialRampToValueAtTime(52, now + 0.28);
    cGain.gain.setValueAtTime(kind === "smg" ? 0.052 : 0.042, now + 0.11);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    catchThump.connect(cGain);
    cGain.connect(ctx.destination);
    catchThump.start(now + 0.11);
    catchThump.stop(now + 0.31);
    return;
  }

  for (const offset of [0, 0.095, 0.19]) {
    const osc = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(126, now + offset);
    osc.frequency.exponentialRampToValueAtTime(204, now + offset + 0.075);
    filt.type = "bandpass";
    filt.frequency.value = 390;
    filt.Q.value = 2.2;
    g.gain.setValueAtTime(0.054, now + offset);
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
  catchOsc.frequency.setValueAtTime(168, now + 0.27);
  catchOsc.frequency.exponentialRampToValueAtTime(84, now + 0.46);
  cGain.gain.setValueAtTime(0.072, now + 0.27);
  cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.49);
  catchOsc.connect(cGain);
  cGain.connect(ctx.destination);
  catchOsc.start(now + 0.27);
  catchOsc.stop(now + 0.5);
}

/** Subtle dry centrifugal clutch shoe engagement/disengagement tap for CVT scooters. */
export function playMotoClutchClackSfx(): void {
  const ctx = ensureMotoAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(640, now);
  osc.frequency.exponentialRampToValueAtTime(260, now + 0.024);
  g.gain.setValueAtTime(0.022, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.038);
}

/** Subtle oil-pressure solenoid pin click when Yamaha VVA switches to the high-lift cam in 1st-person POV. */
export function playMotoVvaClickSfx(): void {
  const ctx = ensureMotoAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(2280, now);
  osc.frequency.exponentialRampToValueAtTime(1420, now + 0.016);
  g.gain.setValueAtTime(0.018, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.028);
}

export function playMotoHornSfx(model: MotorcycleModelId): void {
  const ctx = ensureMotoAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const isTrike = model === "tricycle";
  const freqs = model === "sportsbike" ? [415, 520] : isTrike ? [490, 620] : [435];
  const bursts = isTrike ? [0, 0.16] : [0];
  for (const offset of bursts) {
    const t0 = now + offset;
    const dur = isTrike ? 0.11 : 0.22;
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      const bp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f, t0);
      bp.type = "bandpass";
      bp.frequency.value = f * 2.2;
      bp.Q.value = 1.6;
      g.gain.setValueAtTime(0.048, t0);
      g.gain.setValueAtTime(0.048, t0 + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.01);
    }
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

/** Realistic tire & suspension thump ("ba-dump") when front/rear axles roll over a speed hump. */
export function playMotoHumpThumpSfx(intensity = 0.6, isRearAxle = false): void {
  const ctx = ensureMotoAudioCtx();
  if (!ctx || ctx.state !== "running") return;
  const now = ctx.currentTime;
  const amp = Math.max(0.025, Math.min(0.11, 0.03 + intensity * 0.075));
  const baseHz = isRearAxle ? 92 : 114;

  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(baseHz + intensity * 26, now);
  osc.frequency.exponentialRampToValueAtTime(38, now + 0.085);
  g.gain.setValueAtTime(amp, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.105);

  const noise = ctx.createBufferSource();
  noise.buffer = getMotoNoiseBuffer(ctx);
  const lp = ctx.createBiquadFilter();
  lp.type = "bandpass";
  lp.frequency.setValueAtTime(isRearAxle ? 340 : 460, now);
  lp.Q.value = 1.4;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(amp * 0.55, now);
  ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
  noise.connect(lp);
  lp.connect(ng);
  ng.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.075);
}
