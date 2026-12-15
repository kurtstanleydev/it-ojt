/**
 * Procedural 128 BPM Phonk / Drift-House Montage Edit Beat Engine.
 * Zero network audio fetches, lazy Web Audio synthesis triggered strictly
 * from the Montage button click, with 808 kick, metallic Memphis cowbell riff,
 * 16th-note trap hats, snare clap, sub bass, and beat-cut riser whoosh!
 */

import { MOTO_MONTAGE_BEAT_SEC } from "@/lib/world/vehicles/moto-montage";

interface MontageAudioEngine {
  ctx: AudioContext;
  master: GainNode;
  noiseBuf: AudioBuffer;
  muted: boolean;
  running: boolean;
  stepIndex: number;
  nextStepTime: number;
  timerId: number;
}

const STEP_SEC = MOTO_MONTAGE_BEAT_SEC / 4; // 16th note at 128 BPM (~0.1172s)

// Dark Phonk / Drift minor pentatonic cowbell motif (16 steps = 1 bar, 32 steps = 2-bar hook)
const COWBELL_SEMITONES: readonly (number | null)[] = [
  0, null, 0, null, 3, null, 0, null,
  7, null, 5, null, 3, null, 2, null,
  0, null, 0, null, 3, null, 7, null,
  10, null, 7, null, 5, 3, 2, null,
];
const SUB_BASS_HZ: readonly (number | null)[] = [
  55, null, null, null, null, null, 55, null,
  65.41, null, null, null, 49, null, null, null,
  55, null, null, null, null, null, 55, null,
  73.42, null, null, null, 65.41, null, 49, null,
];

let engine: MontageAudioEngine | null = null;

function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * 1.2);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let seed = 0x51a7c3;
  for (let i = 0; i < len; i += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    data[i] = (seed / 0xffffffff) * 2 - 1;
  }
  return buf;
}

function triggerKick(eng: MontageAudioEngine, t: number, accent: number): void {
  const { ctx, master } = eng;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(142, t);
  osc.frequency.exponentialRampToValueAtTime(42, t + 0.085);
  osc.frequency.exponentialRampToValueAtTime(30, t + 0.24);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.42 * accent, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + 0.28);
}

function triggerClap(eng: MontageAudioEngine, t: number): void {
  const { ctx, master, noiseBuf } = eng;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(1650, t);
  bp.Q.setValueAtTime(1.4, t);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.24, t + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
  src.connect(bp);
  bp.connect(gain);
  gain.connect(master);
  src.start(t, 0.05);
  src.stop(t + 0.15);
}

function triggerHat(eng: MontageAudioEngine, t: number, open: boolean): void {
  const { ctx, master, noiseBuf } = eng;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(6800, t);
  const gain = ctx.createGain();
  const dur = open ? 0.11 : 0.038;
  gain.gain.setValueAtTime(open ? 0.11 : 0.068, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(hp);
  hp.connect(gain);
  gain.connect(master);
  src.start(t, (t * 0.37) % 0.8);
  src.stop(t + dur + 0.01);
}

function triggerPhonkCowbell(eng: MontageAudioEngine, t: number, semitone: number): void {
  const { ctx, master } = eng;
  const ratio = Math.pow(2, semitone / 12);
  const oscA = ctx.createOscillator();
  const oscB = ctx.createOscillator();
  const bp = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  oscA.type = "square";
  oscB.type = "square";
  oscA.frequency.setValueAtTime(440 * ratio, t);
  oscB.frequency.setValueAtTime(655 * ratio, t);
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(980 * ratio, t);
  bp.Q.setValueAtTime(2.6, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.115, t + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  oscA.connect(bp);
  oscB.connect(bp);
  bp.connect(gain);
  gain.connect(master);
  oscA.start(t);
  oscB.start(t);
  oscA.stop(t + 0.19);
  oscB.stop(t + 0.19);
}

function triggerSubBass(eng: MontageAudioEngine, t: number, hz: number): void {
  const { ctx, master } = eng;
  const osc = ctx.createOscillator();
  const lp = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(hz, t);
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(210, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.15, t + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + STEP_SEC * 3.6);
  osc.connect(lp);
  lp.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + STEP_SEC * 3.8);
}

function scheduleAhead(): void {
  if (!engine || !engine.running) return;
  const eng = engine;
  const horizon = eng.ctx.currentTime + 0.14;
  while (eng.nextStepTime < horizon) {
    const s = eng.stepIndex % 32;
    const t = eng.nextStepTime;
    const stepInBar = s % 16;
    if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
      triggerKick(eng, t, stepInBar === 0 ? 1.0 : 0.82);
    }
    if (stepInBar === 4 || stepInBar === 12) {
      triggerClap(eng, t);
    }
    if (stepInBar % 2 === 0 || stepInBar === 15) {
      triggerHat(eng, t, stepInBar === 14);
    }
    const cow = COWBELL_SEMITONES[s];
    if (cow !== null && cow !== undefined) {
      triggerPhonkCowbell(eng, t, cow);
    }
    const sub = SUB_BASS_HZ[s];
    if (sub !== null && sub !== undefined) {
      triggerSubBass(eng, t, sub);
    }
    eng.stepIndex += 1;
    eng.nextStepTime += STEP_SEC;
  }
}

export function startMotoMontageAudio(muted = false): void {
  if (typeof window === "undefined") return;
  stopMotoMontageAudio();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.setValueAtTime(muted ? 0.0001 : 0.36, ctx.currentTime);
    master.connect(ctx.destination);
    const eng: MontageAudioEngine = {
      ctx,
      master,
      noiseBuf: createNoiseBuffer(ctx),
      muted,
      running: true,
      stepIndex: 0,
      nextStepTime: ctx.currentTime + 0.03,
      timerId: 0,
    };
    engine = eng;
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    scheduleAhead();
    eng.timerId = window.setInterval(scheduleAhead, 45);
  } catch {
    // Ignore blocked audio contexts cleanly.
  }
}

export function setMotoMontageAudioMuted(muted: boolean): void {
  if (!engine) return;
  engine.muted = muted;
  const now = engine.ctx.currentTime;
  engine.master.gain.cancelScheduledValues(now);
  engine.master.gain.setTargetAtTime(muted ? 0.0001 : 0.36, now, 0.03);
}

/** Triggers a snappy tape-stop / filtered whip whoosh right on each montage beat cut! */
export function triggerMotoMontageCutWhoosh(): void {
  if (!engine || !engine.running || engine.muted || engine.ctx.state !== "running") return;
  const { ctx, master, noiseBuf } = engine;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(420, now);
  bp.frequency.exponentialRampToValueAtTime(2800, now + 0.09);
  bp.frequency.exponentialRampToValueAtTime(520, now + 0.19);
  bp.Q.setValueAtTime(1.8, now);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.22, now + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
  src.connect(bp);
  bp.connect(gain);
  gain.connect(master);
  src.start(now, 0.1);
  src.stop(now + 0.23);
}

export function stopMotoMontageAudio(): void {
  if (!engine) return;
  const prev = engine;
  engine = null;
  prev.running = false;
  if (prev.timerId !== 0) window.clearInterval(prev.timerId);
  try {
    void prev.ctx.close();
  } catch {
    // Ignore close errors.
  }
}
