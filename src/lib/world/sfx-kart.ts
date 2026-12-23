/**
 * Procedural Mario-Kart-style Web Audio SFX for Item Box shatter, decelerating roulette ticks,
 * triumphant item lock-in chime, and cartoon wall/kart crash dizzy spinout whistles.
 */
import { getAudioBus } from "@/lib/world/audio/audio-mixer";
import type { KartCollisionKind } from "@/lib/world/vehicles/kart-items";

let kartAudioCtx: AudioContext | null = null;
let kartNoiseBuf: AudioBuffer | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!kartAudioCtx || kartAudioCtx.state === "closed") {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      kartAudioCtx = new Ctor();
      kartNoiseBuf = null;
    }
    if (kartAudioCtx.state === "suspended") {
      void kartAudioCtx.resume().catch(() => {});
    }
    return kartAudioCtx;
  } catch {
    return null;
  }
}

/** Suspends the Karting SFX AudioContext cleanly on race exit to avoid idle audio-thread drain. */
export function suspendKartSfxAudio(): void {
  if (kartAudioCtx && kartAudioCtx.state === "running") {
    void kartAudioCtx.suspend().catch(() => {});
  }
}

function getNoise(ctx: AudioContext): AudioBuffer {
  if (kartNoiseBuf && kartNoiseBuf.sampleRate === ctx.sampleRate) return kartNoiseBuf;
  const len = Math.max(4096, Math.floor(ctx.sampleRate * 0.45));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  kartNoiseBuf = buf;
  return buf;
}

function tone(
  ctx: AudioContext,
  type: OscillatorType,
  f0: number,
  f1: number | null,
  startAt: number,
  dur: number,
  amp: number,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, startAt);
  if (f1 !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), startAt + dur * 0.85);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(amp, startAt + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  osc.connect(gain);
  gain.connect(getAudioBus(ctx, "sfx"));
  osc.start(startAt);
  osc.stop(startAt + dur + 0.015);
}

/** Sparkling crystalline glass shatter when driving through a `?` Item Box. */
export function playKartBoxShatterSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Bright crystal shimmer burst
  const src = ctx.createBufferSource();
  src.buffer = getNoise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.setValueAtTime(2400, now);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.075, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  src.connect(filter);
  filter.connect(g);
  g.connect(getAudioBus(ctx, "sfx"));
  src.start(now, 0, 0.16);
  src.stop(now + 0.16);

  // Sparkling prism chime triad
  tone(ctx, "triangle", 1174.66, 1567.98, now, 0.11, 0.055);
  tone(ctx, "sine", 1760.0, 2349.32, now + 0.035, 0.14, 0.045);
}

/** Short crisp arcade slot-machine tick while the HUD Item Roulette spins. */
export function playKartRouletteTickSfx(progress01: number): void {
  const ctx = getCtx();
  if (!ctx) return;
  const p = Math.max(0, Math.min(1, progress01));
  const freq = 660 + p * 440;
  tone(ctx, "square", freq, freq * 1.06, ctx.currentTime, 0.036, 0.024);
}

/** Triumphant ascending 3-note chime when the Item Roulette locks onto a power-up. */
export function playKartItemLockSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes: ReadonlyArray<readonly [number, number, number]> = [
    [1046.5, 0.0, 0.11],
    [1318.51, 0.055, 0.12],
    [1567.98, 0.11, 0.24],
  ];
  for (const [f, delay, dur] of notes) {
    tone(ctx, "triangle", f, null, now + delay, dur, 0.062);
  }
}

/** Punchy crash thud + comical cartoon dizzy wobble whistle when bumping a car or hitting a wall. */
export function playKartCrashSpinSfx(kind: KartCollisionKind = "kart"): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Impact body thud
  tone(ctx, "triangle", kind === "wall" ? 155 : 195, 48, now, 0.15, 0.1);
  const src = ctx.createBufferSource();
  src.buffer = getNoise(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(kind === "wall" ? 720 : 1120, now);
  bp.Q.setValueAtTime(1.1, now);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.075, now);
  ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  src.connect(bp);
  bp.connect(ng);
  ng.connect(getAudioBus(ctx, "sfx"));
  src.start(now, 0, 0.16);
  src.stop(now + 0.16);

  // Cartoon spinning dizzy wobble whistle (vibrato sine glide)
  const osc = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(780, now + 0.04);
  osc.frequency.exponentialRampToValueAtTime(340, now + 0.56);
  lfo.type = "sine";
  lfo.frequency.setValueAtTime(16, now + 0.04);
  lfoGain.gain.setValueAtTime(72, now + 0.04);
  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);
  gain.gain.setValueAtTime(0.0001, now + 0.04);
  gain.gain.linearRampToValueAtTime(0.048, now + 0.09);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
  osc.connect(gain);
  gain.connect(getAudioBus(ctx, "sfx"));
  osc.start(now + 0.04);
  lfo.start(now + 0.04);
  osc.stop(now + 0.6);
  lfo.stop(now + 0.6);
}

/** Crisp classic two-tone B5 -> E6 arcade coin pickup chime. */
export function playKartCoinSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  tone(ctx, "triangle", 987.77, null, now, 0.065, 0.055);
  tone(ctx, "triangle", 1318.51, null, now + 0.055, 0.16, 0.062);
}

/** Upward energetic stunt-trick flourish when flipping off a Jump Ramp. */
export function playKartTrickSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  tone(ctx, "triangle", 587.33, 880, now, 0.09, 0.052);
  tone(ctx, "sine", 1174.66, 1760, now + 0.06, 0.16, 0.055);
}

/** Radiant rainbow shimmer chord when activating Super Star Overdrive. */
export function playKartStarSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const freqs = [523.25, 659.25, 783.99, 1046.5, 1318.51] as const;
  for (let i = 0; i < freqs.length; i += 1) {
    tone(ctx, "triangle", freqs[i]!, null, now + i * 0.045, 0.24, 0.055);
  }
}

/** Energetic rising synth chord when triggering a Chassis Signature Superpower (`Q`). */
export function playKartAbilitySfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  tone(ctx, "sawtooth", 440, 880, now, 0.14, 0.055);
  tone(ctx, "triangle", 659.25, 1318.51, now + 0.05, 0.22, 0.06);
}

/** Urgent two-tone Mario Kart incoming threat warning beep (Blue Shell / Firework). */
export function playKartThreatWarningSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  tone(ctx, "square", 1120, 880, now, 0.08, 0.036);
  tone(ctx, "square", 1320, 980, now + 0.095, 0.09, 0.038);
}

/** Releases the Karting GP Web Audio context when leaving `/world`. */
export function releaseKartAudio(): void {
  if (kartAudioCtx && kartAudioCtx.state !== "closed") {
    void kartAudioCtx.close().catch(() => {});
  }
  kartAudioCtx = null;
  kartNoiseBuf = null;
}

export interface KartStepFeedbackInput {
  prevStatus: string;
  status: string;
  prevCountTick: number;
  countdownSec: number;
  prevDrifting: boolean;
  isDrifting: boolean;
  prevBoost: boolean;
  boostTimer: number;
  boostPeakKph: number;
  prevRoulette: number;
  rouletteTimer: number;
  rouletteDuration: number;
  prevNextRoulette?: number;
  nextRouletteTimer?: number;
  prevBoxSmashSeq?: number;
  boxSmashSeq?: number;
  prevPreview: string | null;
  roulettePreview: string | null;
  prevNextPreview?: string | null;
  nextRoulettePreview?: string | null;
  prevHeld: string | null;
  heldItem: string | null;
  prevNextHeld?: string | null;
  nextItem?: string | null;
  prevItemLockSeq?: number;
  itemLockSeq?: number;
  prevNextItemLockSeq?: number;
  nextItemLockSeq?: number;
  prevAir: number;
  airY: number;
  prevSpin: number;
  spinOutTimer: number;
  prevCollisionSeq: number;
  collisionSeq: number;
  lastCollisionKind: KartCollisionKind | null;
  prevLap: number;
  lap: number;
  prevCoinSeq?: number;
  coinSeq?: number;
  prevTrickSeq?: number;
  trickSeq?: number;
  prevStar?: boolean;
  starTimer?: number;
  prevAbilitySeq?: number;
  abilitySeq?: number;
  prevThreat?: string | null;
  incomingThreat?: string | null;
}

export interface KartStepFeedbackOutcome {
  boostBurst: boolean;
  crashShake: number;
  haptic: "tap" | "bump" | "heavy" | null;
}

const _stepOutcomeScratch: KartStepFeedbackOutcome = {
  boostBurst: false,
  crashShake: 0,
  haptic: null,
};

/** Dispatches all Karting GP race audio cues and returns haptic/VFX flags cleanly (zero-GC). */
export function playKartRaceStepCues(
  e: KartStepFeedbackInput,
  playChime: (pitch: number) => void,
): KartStepFeedbackOutcome {
  let boostBurst = false;
  let crashShake = 0;
  let haptic: "tap" | "bump" | "heavy" | null = null;

  if (e.prevStatus === "countdown" && e.status === "countdown" && Math.ceil(e.countdownSec) < e.prevCountTick) {
    playChime(660);
  }
  if (e.prevStatus === "countdown" && e.status === "racing") { playChime(990); haptic = "bump"; }
  if (!e.prevDrifting && e.isDrifting) { playChime(520); haptic = haptic ?? "tap"; }
  if (!e.prevBoost && e.boostTimer > 0) {
    playChime(e.boostPeakKph >= 125 ? 1080 : 920);
    boostBurst = true;
    haptic = "heavy";
  }
  const smashedBox =
    e.boxSmashSeq !== undefined && e.prevBoxSmashSeq !== undefined
      ? e.boxSmashSeq > e.prevBoxSmashSeq
      : e.prevRoulette <= 0 && e.rouletteTimer > 0;
  const primaryTicked = e.rouletteTimer > 0 && Boolean(e.roulettePreview) && e.roulettePreview !== e.prevPreview;
  const reserveTicked =
    (e.nextRouletteTimer ?? 0) > 0 &&
    Boolean(e.nextRoulettePreview) &&
    e.nextRoulettePreview !== (e.prevNextPreview ?? null);
  const safeDur = Math.max(0.05, e.rouletteDuration);
  if (smashedBox) {
    playKartBoxShatterSfx();
    haptic = haptic ?? "bump";
  } else if (primaryTicked) {
    playKartRouletteTickSfx(1 - e.rouletteTimer / safeDur);
  } else if (reserveTicked) {
    playKartRouletteTickSfx(1 - (e.nextRouletteTimer ?? 0) / safeDur);
  }
  const primaryLocked =
    (e.prevRoulette > 0 && e.rouletteTimer <= 0 && e.heldItem !== null) ||
    (e.prevHeld === null && e.heldItem !== null);
  const reserveLocked =
    (e.nextItemLockSeq !== undefined &&
      e.prevNextItemLockSeq !== undefined &&
      e.nextItemLockSeq > e.prevNextItemLockSeq) ||
    ((e.prevNextRoulette ?? 0) > 0 && (e.nextRouletteTimer ?? 0) <= 0 && Boolean(e.nextItem));
  if (primaryLocked || reserveLocked) {
    playKartItemLockSfx();
    haptic = haptic ?? "tap";
  }
  const promotedUse =
    e.prevHeld !== null &&
    e.prevNextHeld != null &&
    e.nextItem === null &&
    (e.itemLockSeq ?? 0) > (e.prevItemLockSeq ?? 0);
  if ((e.prevHeld !== null && e.heldItem === null) || promotedUse) {
    playChime(960);
    haptic = haptic ?? "bump";
  }
  if (e.prevAir <= 0.05 && e.airY > 0.05) { playChime(840); haptic = haptic ?? "bump"; }
  if (e.collisionSeq > e.prevCollisionSeq || (e.prevSpin <= 0 && e.spinOutTimer > 0)) {
    playKartCrashSpinSfx(e.lastCollisionKind ?? "hazard");
    crashShake = e.lastCollisionKind === "wall" ? 0.36 : 0.28;
    haptic = "heavy";
  }
  if (e.lap > e.prevLap) playChime(880);
  if (e.prevStatus !== "finished" && e.status === "finished") playChime(1046);
  if (e.coinSeq !== undefined && e.prevCoinSeq !== undefined && e.coinSeq > e.prevCoinSeq) {
    playKartCoinSfx();
    haptic = haptic ?? "tap";
  }
  if (e.trickSeq !== undefined && e.prevTrickSeq !== undefined && e.trickSeq > e.prevTrickSeq) {
    playKartTrickSfx();
    haptic = haptic ?? "bump";
  }
  if (!e.prevStar && (e.starTimer ?? 0) > 0) {
    playKartStarSfx();
    boostBurst = true;
    haptic = "heavy";
  }
  if (e.abilitySeq !== undefined && e.prevAbilitySeq !== undefined && e.abilitySeq > e.prevAbilitySeq) {
    playKartAbilitySfx();
    boostBurst = true;
    haptic = "heavy";
  }
  if (!e.prevThreat && e.incomingThreat) {
    playKartThreatWarningSfx();
  }

  _stepOutcomeScratch.boostBurst = boostBurst;
  _stepOutcomeScratch.crashShake = crashShake;
  _stepOutcomeScratch.haptic = haptic;
  return _stepOutcomeScratch;
}
