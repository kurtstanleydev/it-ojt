import { getAudioBus } from "@/lib/world/audio/audio-mixer";

export type BasketballSfxKind =
  | "dribble"
  | "charge"
  | "crossover"
  | "pump-fake"
  | "ankle-break"
  | "swish"
  | "phantom"
  | "dunk"
  | "clank"
  | "steal"
  | "block"
  | "rebound"
  | "clear-arc"
  | "whistle"
  | "shot-clock-beep"
  | "zone-enter"
  | "buzzer";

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

export function releaseBasketballAudio(): void {
  if (sharedCtx) {
    void sharedCtx.close().catch(() => {});
    sharedCtx = null;
    cachedNoiseBuffer = null;
  }
}

function getSharedNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const len = Math.max(4096, Math.floor(ctx.sampleRate));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

function playNoiseBurst(
  ctx: AudioContext,
  startTime: number,
  duration: number,
  filterFreq: number,
  gainPeak: number,
  type: BiquadFilterType = "bandpass",
) {
  const src = ctx.createBufferSource();
  src.buffer = getSharedNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(filterFreq, startTime);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(getAudioBus(ctx, "sfx"));
  src.start(startTime, 0, Math.min(0.95, duration + 0.02));
  src.stop(startTime + duration + 0.02);
}

function playTone(
  ctx: AudioContext,
  oscType: OscillatorType,
  freqStart: number,
  freqEnd: number,
  startTime: number,
  duration: number,
  gainPeak: number,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = oscType;
  osc.frequency.setValueAtTime(freqStart, startTime);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), startTime + duration);
  }
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  osc.connect(gain);
  gain.connect(getAudioBus(ctx, "sfx"));
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

export function playBasketballSfx(kind: BasketballSfxKind): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  switch (kind) {
    case "dribble":
      playTone(ctx, "sine", 148, 56, now, 0.085, 0.085);
      playNoiseBurst(ctx, now, 0.045, 580, 0.032, "lowpass");
      break;
    case "charge":
      playTone(ctx, "triangle", 320, 460, now, 0.09, 0.045);
      break;
    case "pump-fake":
      playNoiseBurst(ctx, now, 0.08, 1750, 0.065, "bandpass");
      playTone(ctx, "sine", 240, 340, now, 0.075, 0.045);
      break;
    case "crossover":
      playNoiseBurst(ctx, now, 0.11, 2200, 0.085, "bandpass");
      playTone(ctx, "sine", 210, 88, now, 0.1, 0.08);
      break;
    case "ankle-break":
      playNoiseBurst(ctx, now, 0.14, 3400, 0.11, "bandpass");
      playTone(ctx, "sawtooth", 560, 140, now, 0.17, 0.08);
      playTone(ctx, "triangle", 920, 1380, now + 0.05, 0.15, 0.075);
      break;
    case "swish":
      playNoiseBurst(ctx, now, 0.19, 3100, 0.1, "highpass");
      playTone(ctx, "sine", 660, 990, now + 0.04, 0.16, 0.065);
      break;
    case "phantom":
      playNoiseBurst(ctx, now, 0.22, 4100, 0.085, "bandpass");
      playTone(ctx, "sine", 880, 420, now, 0.14, 0.06);
      playTone(ctx, "triangle", 740, 1180, now + 0.1, 0.18, 0.075);
      break;
    case "dunk":
      playTone(ctx, "sine", 132, 34, now, 0.28, 0.19);
      playNoiseBurst(ctx, now, 0.24, 1500, 0.13, "bandpass");
      playTone(ctx, "triangle", 320, 195, now + 0.02, 0.24, 0.08);
      break;
    case "clank":
      playTone(ctx, "square", 340, 210, now, 0.11, 0.06);
      playTone(ctx, "triangle", 520, 360, now + 0.03, 0.09, 0.05);
      break;
    case "steal":
      playNoiseBurst(ctx, now, 0.09, 2600, 0.12, "bandpass");
      playTone(ctx, "triangle", 480, 880, now + 0.02, 0.12, 0.075);
      break;
    case "block":
      playTone(ctx, "sine", 170, 48, now, 0.16, 0.16);
      playNoiseBurst(ctx, now, 0.15, 1900, 0.14, "bandpass");
      playTone(ctx, "sawtooth", 390, 180, now + 0.02, 0.12, 0.06);
      break;
    case "rebound":
      playTone(ctx, "sine", 160, 74, now, 0.1, 0.11);
      playNoiseBurst(ctx, now, 0.06, 950, 0.06, "lowpass");
      break;
    case "clear-arc":
      playTone(ctx, "triangle", 587, 880, now, 0.12, 0.06);
      break;
    case "whistle":
      playTone(ctx, "sine", 2680, 2540, now, 0.24, 0.06);
      playTone(ctx, "sine", 2740, 2620, now + 0.02, 0.2, 0.04);
      break;
    case "shot-clock-beep":
      playTone(ctx, "square", 980, 980, now, 0.07, 0.045);
      break;
    case "zone-enter":
      playTone(ctx, "sawtooth", 190, 760, now, 0.34, 0.09);
      playTone(ctx, "triangle", 440, 1320, now + 0.06, 0.3, 0.08);
      playNoiseBurst(ctx, now, 0.32, 3600, 0.1, "highpass");
      break;
    case "buzzer":
      playTone(ctx, "sawtooth", 145, 138, now, 0.52, 0.11);
      playTone(ctx, "square", 218, 212, now, 0.48, 0.065);
      break;
  }
}
