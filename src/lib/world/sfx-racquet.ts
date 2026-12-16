import type { RacquetSport } from "@/lib/world/games/racquet-types";

export type RacquetSfxKind =
  | "serve"
  | "drive"
  | "perfect"
  | "drop"
  | "lob"
  | "smash"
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
): void {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, startAt);
  filter.Q.setValueAtTime(q, startAt);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(gainPeak, startAt + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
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
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(32, f1), startAt + dur);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(gainPeak, startAt + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + dur + 0.02);
}

/** Synthesizes crisp, authentic Badminton string pops & Pickleball composite paddle clacks. */
export function playRacquetSfx(sport: RacquetSport, kind: RacquetSfxKind, tension = 0): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const jitter = 0.96 + Math.random() * 0.08;
  const tBoost = 1 + Math.min(1, Math.max(0, tension) / 100) * 0.24;
  const isBadminton = sport === "badminton";

  switch (kind) {
    case "drive":
    case "serve":
    case "lob": {
      if (isBadminton) {
        // High-tension nylon string twang + crisp cork pop
        const base = (kind === "lob" ? 560 : 690) * tBoost * jitter;
        tone(ctx, "triangle", base, base * 0.44, now, 0.075, 0.09);
        burst(ctx, now, 0.055, 2900 * tBoost, 2.2, 0.075);
      } else {
        // Authentic hollow composite Pickleball paddle CLACK-TOCK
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
        // Soft cushioned Kitchen slice dink tap
        tone(ctx, "triangle", 760 * jitter, 490, now, 0.042, 0.07);
        burst(ctx, now, 0.028, 1650, 2.2, 0.04);
      }
      break;
    }
    case "perfect": {
      playRacquetSfx(sport, "drive", tension);
      tone(ctx, "triangle", 987.77, 1318.5, now + 0.015, 0.14, 0.055);
      break;
    }
    case "smash": {
      if (isBadminton) {
        // Explosive strung-racket CRACK + low punch!
        tone(ctx, "sawtooth", 920 * tBoost * jitter, 220, now, 0.11, 0.09);
        tone(ctx, "sine", 190, 56, now, 0.14, 0.14);
        burst(ctx, now, 0.11, 3600 * tBoost, 1.6, 0.13);
      } else {
        // Heavy overhead put-away SMACK!
        tone(ctx, "triangle", 1180 * jitter, 420, now, 0.09, 0.13);
        tone(ctx, "sine", 175, 58, now, 0.13, 0.13);
        burst(ctx, now, 0.085, 2600, 2.0, 0.11);
      }
      break;
    }
    case "wall": {
      // Crystalline tempered-glass rebound ping
      tone(ctx, "sine", 1420 * jitter, 1180, now, 0.12, 0.075);
      tone(ctx, "triangle", 2140 * jitter, 1820, now, 0.09, 0.04);
      burst(ctx, now, 0.05, 4200, 3.2, 0.05);
      break;
    }
    case "bounce": {
      // Crisp hard-court perforated ball tok
      tone(ctx, "sine", 620 * jitter, 370, now, 0.045, 0.075);
      burst(ctx, now, 0.024, 1800, 2.6, 0.04);
      break;
    }
    case "dash": {
      burst(ctx, now, 0.11, 1450, 1.1, 0.08, "bandpass");
      tone(ctx, "sine", 340, 180, now, 0.08, 0.055);
      break;
    }
    case "spirit": {
      tone(ctx, "triangle", 659.25, 1174.66, now, 0.18, 0.07);
      tone(ctx, "sine", 987.77, 1567.98, now + 0.04, 0.16, 0.055);
      break;
    }
    case "awaken": {
      tone(ctx, "sawtooth", 220, 880, now, 0.28, 0.075);
      tone(ctx, "triangle", 523.25, 1567.98, now + 0.05, 0.28, 0.075);
      burst(ctx, now, 0.24, 3400, 1.4, 0.085, "highpass");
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
