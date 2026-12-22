import { getAudioBus } from "@/lib/world/audio/audio-mixer";
import type { RacquetSport } from "@/lib/world/games/racquet-types";

export type RacquetSfxKind =
  | "serve"
  | "drive"
  | "perfect"
  | "drop"
  | "lob"
  | "smash"
  | "jump"
  | "set"
  | "spike"
  | "zephyr"
  | "frost"
  | "thunder"
  | "charge"
  | "wall"
  | "bounce"
  | "dash"
  | "spirit"
  | "awaken"
  | "fault"
  | "point-win"
  | "point-lose";

let sharedCtx: AudioContext | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;
let lastChargeMs = 0;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!sharedCtx || sharedCtx.state === "closed") {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      sharedCtx = new AudioCtor();
      cachedNoiseBuffer = null;
    }
    if (sharedCtx.state === "suspended") {
      void sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function releaseRacquetAudio(): void {
  if (sharedCtx) {
    void sharedCtx.close().catch(() => {});
    sharedCtx = null;
    cachedNoiseBuffer = null;
    lastChargeMs = 0;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const len = Math.max(4096, Math.floor(ctx.sampleRate * 0.5));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  cachedNoiseBuffer = buf;
  return buf;
}

function burst(
  ctx: AudioContext,
  startAt: number,
  dur: number,
  freq: number,
  q: number,
  gainPeak: number,
  type: BiquadFilterType = "bandpass",
  freqEnd?: number,
): void {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, startAt);
  if (freqEnd && freqEnd !== freq) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startAt + dur);
  }
  filter.Q.setValueAtTime(q, startAt);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(gainPeak, startAt + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(getAudioBus(ctx, "sfx"));
  src.start(startAt, 0, Math.min(0.45, dur + 0.02));
  src.stop(startAt + dur + 0.02);
}

function tone(
  ctx: AudioContext,
  oscType: OscillatorType,
  f0: number,
  f1: number,
  startAt: number,
  dur: number,
  gainPeak: number,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = oscType;
  osc.frequency.setValueAtTime(f0, startAt);
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(28, f1), startAt + dur);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(gainPeak, startAt + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  osc.connect(gain);
  gain.connect(getAudioBus(ctx, "sfx"));
  osc.start(startAt);
  osc.stop(startAt + dur + 0.02);
}

/** Synthesizes crisp Racket Rivals anime Badminton impacts, Spirit ultimates & Pickleball paddle clacks. */
export function playRacquetSfx(sport: RacquetSport, kind: RacquetSfxKind, tension = 0): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const jitter = 0.96 + Math.random() * 0.08;
  const tNorm = Math.min(1, Math.max(0, tension) / 100);
  const tBoost = 1 + tNorm * 0.24;
  const isBadminton = sport === "badminton";

  switch (kind) {
    case "drive":
    case "serve":
    case "lob": {
      if (isBadminton) {
        const base = (kind === "lob" ? 560 : 690) * tBoost * jitter;
        tone(ctx, "triangle", base, base * 0.44, now, 0.075, 0.09);
        burst(ctx, now, 0.055, 2900 * tBoost, 2.2, 0.075);
      } else {
        const base = (kind === "lob" ? 820 : 980) * jitter;
        tone(ctx, "triangle", base, base * 0.56, now, 0.055, 0.11);
        tone(ctx, "sine", base * 1.48, base * 0.9, now, 0.04, 0.055);
        burst(ctx, now, 0.035, 2100, 3.0, 0.065);
      }
      break;
    }
    case "drop": {
      if (isBadminton) {
        tone(ctx, "sine", 540 * jitter, 310, now, 0.055, 0.06);
        burst(ctx, now, 0.04, 2200, 1.8, 0.045);
      } else {
        tone(ctx, "triangle", 760 * jitter, 490, now, 0.042, 0.07);
        burst(ctx, now, 0.028, 1650, 2.2, 0.04);
      }
      break;
    }
    case "perfect": {
      playRacquetSfx(sport, "drive", tension);
      tone(ctx, "triangle", 987.77, 1318.5, now + 0.015, 0.14, 0.058);
      break;
    }
    case "jump": {
      // Airy upward leap swoosh + crisp court sneaker squeak!
      burst(ctx, now, 0.11, 620, 1.4, 0.065, "bandpass", 1950);
      tone(ctx, "sine", 2180 * jitter, 2760 * jitter, now + 0.008, 0.048, 0.026);
      tone(ctx, "triangle", 260, 480, now, 0.075, 0.042);
      break;
    }
    case "set": {
      // Buoyant upward string pop + ascending golden harmonic chime!
      tone(ctx, "triangle", 523.25 * jitter, 783.99, now, 0.11, 0.078);
      tone(ctx, "sine", 1046.5 * jitter, 1318.5, now + 0.028, 0.13, 0.052);
      burst(ctx, now, 0.055, 2400, 2.4, 0.048, "bandpass", 3400);
      break;
    }
    case "spike": {
      // Thunderous Racket Rivals Jump-Spike anime boom + whip crack + sub thump!
      tone(ctx, "sine", 165, 38, now, 0.22, 0.17);
      tone(ctx, "sawtooth", 1120 * tBoost * jitter, 185, now, 0.13, 0.095);
      tone(ctx, "triangle", 1567.98 * jitter, 987.77, now + 0.012, 0.12, 0.055);
      burst(ctx, now, 0.13, 4100 * tBoost, 1.5, 0.15, "bandpass", 1450);
      break;
    }
    case "smash": {
      if (isBadminton) {
        tone(ctx, "sawtooth", 920 * tBoost * jitter, 220, now, 0.11, 0.09);
        tone(ctx, "sine", 190, 56, now, 0.14, 0.14);
        burst(ctx, now, 0.11, 3600 * tBoost, 1.6, 0.13);
      } else {
        tone(ctx, "triangle", 1180 * jitter, 420, now, 0.09, 0.13);
        tone(ctx, "sine", 175, 58, now, 0.13, 0.13);
        burst(ctx, now, 0.085, 2600, 2.0, 0.11);
      }
      break;
    }
    case "zephyr": {
      // Sweeping high-velocity wind vortex whoosh!
      burst(ctx, now, 0.28, 520, 1.8, 0.1, "bandpass", 2500);
      burst(ctx, now + 0.07, 0.24, 2100, 2.2, 0.068, "bandpass", 640);
      tone(ctx, "sine", 680 * jitter, 1280, now, 0.15, 0.055);
      tone(ctx, "sine", 1280, 620, now + 0.14, 0.16, 0.042);
      break;
    }
    case "frost": {
      // Glassy crystalline ice-chime shatter!
      tone(ctx, "sine", 2093 * jitter, 2020, now, 0.18, 0.055);
      tone(ctx, "triangle", 2637 * jitter, 2489, now + 0.022, 0.19, 0.048);
      tone(ctx, "sine", 3520 * jitter, 3136, now + 0.046, 0.2, 0.04);
      burst(ctx, now, 0.13, 5200, 2.8, 0.072, "highpass");
      break;
    }
    case "thunder": {
      // Crackling golden thunder bolt + sub rumble!
      tone(ctx, "sine", 132, 34, now, 0.34, 0.17);
      tone(ctx, "sawtooth", 1760 * jitter, 280, now, 0.12, 0.08);
      burst(ctx, now, 0.09, 4600, 1.2, 0.14, "highpass");
      burst(ctx, now + 0.065, 0.18, 1900, 1.1, 0.11, "bandpass", 420);
      break;
    }
    case "charge": {
      // Subtle rate-limited rising tension hum while holding Power Swing
      const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (nowMs - lastChargeMs < 175) return;
      lastChargeMs = nowMs;
      const base = 240 + tNorm * 320;
      tone(ctx, "triangle", base, base * 1.16, now, 0.14, 0.028);
      tone(ctx, "sine", base * 1.5, base * 1.72, now, 0.13, 0.018);
      break;
    }
    case "wall": {
      tone(ctx, "sine", 1420 * jitter, 1180, now, 0.12, 0.075);
      tone(ctx, "triangle", 2140 * jitter, 1820, now, 0.09, 0.04);
      burst(ctx, now, 0.05, 4200, 3.2, 0.05);
      break;
    }
    case "bounce": {
      tone(ctx, "sine", 620 * jitter, 370, now, 0.045, 0.075);
      burst(ctx, now, 0.024, 1800, 2.6, 0.04);
      break;
    }
    case "dash": {
      burst(ctx, now, 0.11, 1450, 1.1, 0.08, "bandpass", 680);
      tone(ctx, "sine", 340, 180, now, 0.08, 0.055);
      break;
    }
    case "spirit": {
      tone(ctx, "triangle", 659.25, 1174.66, now, 0.18, 0.07);
      tone(ctx, "sine", 987.77, 1567.98, now + 0.04, 0.16, 0.055);
      break;
    }
    case "awaken": {
      // Dramatic anime bass drop + ascending golden power chord!
      tone(ctx, "sine", 168, 40, now, 0.36, 0.16);
      tone(ctx, "sawtooth", 261.63, 523.25, now + 0.02, 0.28, 0.065);
      tone(ctx, "triangle", 523.25, 1046.5, now + 0.04, 0.32, 0.072);
      tone(ctx, "triangle", 783.99, 1567.98, now + 0.08, 0.34, 0.062);
      tone(ctx, "sine", 1318.5, 2093, now + 0.12, 0.3, 0.045);
      burst(ctx, now, 0.26, 3200, 1.3, 0.09, "highpass");
      break;
    }
    case "fault": {
      tone(ctx, "sawtooth", 240, 155, now, 0.16, 0.06);
      tone(ctx, "square", 180, 125, now + 0.06, 0.14, 0.045);
      break;
    }
    case "point-win": {
      tone(ctx, "triangle", 587.33, 587.33, now, 0.1, 0.065);
      tone(ctx, "triangle", 880, 1046.5, now + 0.07, 0.18, 0.07);
      break;
    }
    case "point-lose": {
      tone(ctx, "triangle", 392, 293.66, now, 0.18, 0.065);
      break;
    }
  }
}
