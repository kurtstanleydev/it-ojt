import { getAudioBus } from "@/lib/world/audio/audio-mixer";

export interface PandesalSpatialAudioOpts {
  readonly listenerX3d: number;
  readonly listenerZ3d: number;
  readonly listenerYaw: number;
  readonly vendorX3d: number;
  readonly vendorZ3d: number;
  readonly active: boolean;
  readonly isInterior: boolean;
  readonly isMuted: boolean;
}

export interface PandesalAudioMix {
  readonly gain: number;
  readonly pan: number;
  readonly cutoffHz: number;
}

const MAX_AUDIBLE_DIST = 34;
const EDGE_FADE_START = 26;
const MAX_GAIN = 0.16;
const STEP_SEC = 0.195;

// 32-step bouncy Filipino street-vendor Malunggay Pandesal megaphone jingle (cha-cha/budots cadence + pot-pot hook)
const MELODY_HZ: readonly number[] = [
  523.25, 659.25, 783.99, 0, 783.99, 880.0, 783.99, 659.25,
  587.33, 659.25, 783.99, 659.25, 587.33, 0, 523.25, 0,
  659.25, 783.99, 880.0, 1046.5, 880.0, 783.99, 659.25, 587.33,
  659.25, 587.33, 523.25, 0, 0, 0, 0, 0,
];
const BASS_HZ: readonly number[] = [
  130.81, 0, 196.0, 0, 130.81, 0, 196.0, 0,
  146.83, 0, 196.0, 0, 196.0, 0, 130.81, 0,
  174.61, 0, 130.81, 0, 174.61, 0, 130.81, 0,
  196.0, 0, 130.81, 0, 0, 0, 0, 0,
];

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Pure distance-attenuation, air-absorption lowpass & stereo-pan mix calculator
 * for the roaming Malunggay Pandesal megaphone (100% deterministic for unit testing).
 */
export function computePandesalAudioMix(
  listenerX3d: number,
  listenerZ3d: number,
  listenerYaw: number,
  vendorX3d: number,
  vendorZ3d: number,
  isInterior: boolean,
): PandesalAudioMix {
  if (isInterior) return { gain: 0, pan: 0, cutoffHz: 900 };
  const dx = vendorX3d - listenerX3d;
  const dz = vendorZ3d - listenerZ3d;
  const dist = Math.hypot(dx, dz);
  if (dist >= MAX_AUDIBLE_DIST) return { gain: 0, pan: 0, cutoffHz: 900 };
  const invCurve = 1 / (1 + Math.pow(Math.max(0, dist - 2.0) / 6.8, 1.55));
  const edgeFade =
    dist > EDGE_FADE_START ? clamp((MAX_AUDIBLE_DIST - dist) / (MAX_AUDIBLE_DIST - EDGE_FADE_START), 0, 1) : 1;
  const gain = clamp(invCurve * edgeFade * MAX_GAIN, 0, MAX_GAIN);
  const pan =
    dist < 0.25 ? 0 : clamp(((dx * Math.cos(listenerYaw) - dz * Math.sin(listenerYaw)) / dist) * 0.85, -0.85, 0.85);
  // Natural outdoor air absorption: crisp megaphone up close (~3200Hz), softer muffled distant sound (~1050Hz)
  const distNorm = clamp(dist / MAX_AUDIBLE_DIST, 0, 1);
  const cutoffHz = Math.round(3200 - distNorm * 2150);
  return { gain, pan, cutoffHz };
}

interface PandesalEngine {
  readonly ctx: AudioContext;
  readonly busIn: GainNode;
  readonly lowpass: BiquadFilterNode;
  readonly masterGain: GainNode;
  readonly panner: StereoPannerNode | null;
  readonly nodes: readonly AudioNode[];
  timerId: number | null;
  nextStepTime: number;
  stepIdx: number;
  targetGain: number;
}

let engine: PandesalEngine | null = null;
let userGestureUnlocked = false;
let gestureListenerAttached = false;

function ensureGestureUnlockListener(): void {
  if (userGestureUnlocked || gestureListenerAttached || typeof window === "undefined") return;
  gestureListenerAttached = true;
  const unlock = () => {
    userGestureUnlocked = true;
    window.removeEventListener("pointerdown", unlock, true);
    window.removeEventListener("keydown", unlock, true);
    if (engine && engine.ctx.state === "suspended") {
      void engine.ctx.resume().catch(() => {});
    }
  };
  window.addEventListener("pointerdown", unlock, { capture: true, passive: true });
  window.addEventListener("keydown", unlock, { capture: true, passive: true });
}

function playLeadTone(ctx: AudioContext, dest: AudioNode, freq: number, at: number): void {
  const carrier = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const overGain = ctx.createGain();
  const env = ctx.createGain();
  carrier.type = "square";
  carrier.frequency.setValueAtTime(freq, at);
  overtone.type = "triangle";
  overtone.frequency.setValueAtTime(freq * 2.004, at);
  overGain.gain.setValueAtTime(0.32, at);
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(0.24, at + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, at + STEP_SEC * 0.86);
  carrier.connect(env);
  overtone.connect(overGain).connect(env);
  env.connect(dest);
  carrier.start(at);
  overtone.start(at);
  carrier.stop(at + STEP_SEC * 0.9);
  overtone.stop(at + STEP_SEC * 0.9);
}

function playBassTone(ctx: AudioContext, dest: AudioNode, freq: number, at: number): void {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, at);
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(0.26, at + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, at + STEP_SEC * 1.45);
  osc.connect(env).connect(dest);
  osc.start(at);
  osc.stop(at + STEP_SEC * 1.5);
}

/** Iconic double-honk Filipino rubber squeeze horn ("pot-pot!") every 2 bars. */
function playPotPotHorn(ctx: AudioContext, dest: AudioNode, at: number): void {
  for (let h = 0; h < 2; h += 1) {
    const t0 = at + h * 0.165;
    const baseHz = h === 0 ? 430 : 455;
    const dur = h === 0 ? 0.115 : 0.14;
    const saw = ctx.createOscillator();
    const nasal = ctx.createOscillator();
    const nasalGain = ctx.createGain();
    const env = ctx.createGain();
    saw.type = "sawtooth";
    saw.frequency.setValueAtTime(baseHz * 0.96, t0);
    saw.frequency.linearRampToValueAtTime(baseHz * 1.15, t0 + 0.032);
    saw.frequency.exponentialRampToValueAtTime(baseHz * 0.92, t0 + dur);
    nasal.type = "triangle";
    nasal.frequency.setValueAtTime(baseHz * 1.5, t0);
    nasal.frequency.linearRampToValueAtTime(baseHz * 1.7, t0 + 0.032);
    nasalGain.gain.setValueAtTime(0.45, t0);
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(0.34, t0 + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    saw.connect(env);
    nasal.connect(nasalGain).connect(env);
    env.connect(dest);
    saw.start(t0);
    nasal.start(t0);
    saw.stop(t0 + dur + 0.02);
    nasal.stop(t0 + dur + 0.02);
  }
}

function tickScheduler(eng: PandesalEngine): void {
  if (eng.ctx.state !== "running" || eng.targetGain <= 0.0005) {
    pauseScheduler(eng);
    return;
  }
  const horizon = eng.ctx.currentTime + 0.2;
  if (eng.nextStepTime < eng.ctx.currentTime - 0.15) {
    eng.nextStepTime = eng.ctx.currentTime + 0.03;
  }
  while (eng.nextStepTime < horizon) {
    const idx = eng.stepIdx;
    const lead = MELODY_HZ[idx] ?? 0;
    const bass = BASS_HZ[idx] ?? 0;
    if (lead > 0) playLeadTone(eng.ctx, eng.busIn, lead, eng.nextStepTime);
    if (bass > 0) playBassTone(eng.ctx, eng.busIn, bass, eng.nextStepTime);
    if (idx === 28) playPotPotHorn(eng.ctx, eng.busIn, eng.nextStepTime);
    eng.stepIdx = (idx + 1) % MELODY_HZ.length;
    eng.nextStepTime += STEP_SEC;
  }
}

function pauseScheduler(eng: PandesalEngine): void {
  if (eng.timerId !== null) {
    window.clearInterval(eng.timerId);
    eng.timerId = null;
  }
}

function ensureSchedulerRunning(eng: PandesalEngine): void {
  if (eng.timerId !== null || typeof window === "undefined") return;
  eng.nextStepTime = eng.ctx.currentTime + 0.04;
  eng.timerId = window.setInterval(() => tickScheduler(eng), 85);
}

function makeFilter(
  ctx: AudioContext,
  type: BiquadFilterType,
  freq: number,
  q: number,
  gain = 0,
): BiquadFilterNode {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  if (gain) f.gain.value = gain;
  return f;
}

function createPandesalEngine(): PandesalEngine | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    const ctx = new Ctor();
    const busIn = ctx.createGain();
    const highpass = makeFilter(ctx, "highpass", 460, 0.85);
    const lowpass = makeFilter(ctx, "lowpass", 3200, 1.05);
    const midPeak = makeFilter(ctx, "peaking", 1520, 1.4, 4.5);
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    const panner = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
    busIn.connect(highpass).connect(lowpass).connect(midPeak).connect(masterGain);
    const dest = getAudioBus(ctx, "ambience");
    if (panner) masterGain.connect(panner).connect(dest);
    else masterGain.connect(dest);
    const nodes: AudioNode[] = panner
      ? [busIn, highpass, lowpass, midPeak, masterGain, panner]
      : [busIn, highpass, lowpass, midPeak, masterGain];
    return {
      ctx,
      busIn,
      lowpass,
      masterGain,
      panner,
      nodes,
      timerId: null,
      nextStepTime: ctx.currentTime + 0.05,
      stepIdx: 0,
      targetGain: 0,
    };
  } catch {
    return null;
  }
}

/**
 * Updates spatial attenuation, distance lowpass & stereo pan (~10Hz).
 * Lazy-inits Web Audio strictly after a user gesture & pauses timers when out of range (0ms idle CPU).
 */
export function updatePandesalSpatialAudio(opts: PandesalSpatialAudioOpts): void {
  ensureGestureUnlockListener();
  const mix =
    opts.active && !opts.isInterior && !opts.isMuted
      ? computePandesalAudioMix(
          opts.listenerX3d,
          opts.listenerZ3d,
          opts.listenerYaw,
          opts.vendorX3d,
          opts.vendorZ3d,
          opts.isInterior,
        )
      : { gain: 0, pan: 0, cutoffHz: 900 };

  if (mix.gain <= 0.0001) {
    if (engine) {
      engine.targetGain = 0;
      pauseScheduler(engine);
      engine.masterGain.gain.setTargetAtTime(0.0001, engine.ctx.currentTime, 0.1);
    }
    return;
  }
  // Never spawn or poke Web Audio before user interaction (prevents Chrome autoplay console spam).
  if (!userGestureUnlocked) return;
  if (!engine || engine.ctx.state === "closed") {
    engine = createPandesalEngine();
    if (!engine) return;
  }
  if (engine.ctx.state === "suspended") void engine.ctx.resume().catch(() => {});
  engine.targetGain = mix.gain;
  ensureSchedulerRunning(engine);
  const now = engine.ctx.currentTime;
  engine.masterGain.gain.setTargetAtTime(mix.gain, now, 0.09);
  engine.lowpass.frequency.setTargetAtTime(mix.cutoffHz, now, 0.12);
  engine.panner?.pan.setTargetAtTime(mix.pan, now, 0.09);
}

/** Stops and tears down the roaming Pandesal megaphone audio engine cleanly. */
export function stopPandesalAudio(): void {
  if (!engine) return;
  const eng = engine;
  engine = null;
  try {
    pauseScheduler(eng);
    for (const node of eng.nodes) node.disconnect();
    void eng.ctx.close().catch(() => {});
  } catch {
    // Ignore already-closed Web Audio state.
  }
}
