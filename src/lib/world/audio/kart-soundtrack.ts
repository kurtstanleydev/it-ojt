/**
 * Biome-Adaptive Procedural Mario Kart / Beach Buggy Arcade Racing Soundtrack!
 * - 6 biome-tailored musical motifs (brass/synth lead, driving slap/synth bass, arcade kick/snare/hat)
 * - Automatic Final Lap (Lap 3) fanfare sting + 1.18x tempo speed-up
 * - Routed cleanly through `getAudioBus(ctx, "music")` so the global Volume Mixer & Mute work 1:1
 */
import { getAudioBus } from "@/lib/world/audio/audio-mixer";
import type { KartTrackBiome } from "@/lib/world/vehicles/kart-gp-tracks";

interface BiomeOstSpec {
  readonly bpm: number;
  readonly leadWave: OscillatorType;
  readonly bassWave: OscillatorType;
  readonly leadNotes: readonly number[]; // MIDI notes (0 = rest)
  readonly bassNotes: readonly number[];
}

const BIOME_OST: Record<KartTrackBiome, BiomeOstSpec> = {
  // Upbeat Mario Kart GP Brass Fanfare (C Major)
  meadow: {
    bpm: 136,
    leadWave: "sawtooth",
    bassWave: "triangle",
    leadNotes: [72, 0, 76, 79, 84, 0, 83, 79, 77, 0, 76, 74, 72, 74, 76, 0],
    bassNotes: [48, 48, 55, 48, 53, 53, 55, 53, 50, 50, 55, 50, 48, 55, 52, 48],
  },
  // Sunny Beach Buggy Tropical Funk (F Major / Mixolydian)
  coastal: {
    bpm: 132,
    leadWave: "triangle",
    bassWave: "sawtooth",
    leadNotes: [77, 81, 0, 84, 82, 81, 79, 0, 77, 79, 81, 84, 86, 0, 84, 81],
    bassNotes: [53, 0, 53, 57, 58, 0, 55, 53, 50, 0, 53, 55, 57, 55, 53, 48],
  },
  // High-Energy Touge Eurobeat (D Minor)
  touge: {
    bpm: 146,
    leadWave: "sawtooth",
    bassWave: "sawtooth",
    leadNotes: [74, 77, 81, 0, 82, 81, 77, 76, 74, 0, 79, 81, 84, 82, 81, 79],
    bassNotes: [50, 62, 50, 62, 46, 58, 46, 58, 48, 60, 48, 60, 45, 57, 45, 57],
  },
  // BGC Cyberpunk Synthwave (A Minor)
  neon: {
    bpm: 142,
    leadWave: "square",
    bassWave: "sawtooth",
    leadNotes: [69, 0, 72, 76, 79, 76, 74, 0, 72, 74, 76, 81, 79, 0, 76, 72],
    bassNotes: [45, 45, 57, 45, 41, 41, 53, 41, 43, 43, 55, 43, 48, 48, 55, 43],
  },
  // Mayon / Taal Boss Volcanic Metal-Synth (E Phrygian)
  volcano: {
    bpm: 148,
    leadWave: "sawtooth",
    bassWave: "square",
    leadNotes: [64, 65, 67, 71, 72, 71, 67, 65, 64, 0, 71, 72, 76, 72, 71, 67],
    bassNotes: [40, 40, 41, 40, 43, 43, 41, 40, 40, 40, 47, 45, 43, 41, 40, 40],
  },
  // Intramuros Fiesta Brass & Guitar Bounce (G Major)
  heritage: {
    bpm: 134,
    leadWave: "triangle",
    bassWave: "triangle",
    leadNotes: [79, 0, 83, 86, 84, 83, 79, 76, 74, 76, 79, 83, 81, 0, 79, 74],
    bassNotes: [43, 50, 47, 50, 48, 55, 52, 55, 50, 57, 54, 57, 43, 50, 47, 43],
  },
};

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

let ostCtx: AudioContext | null = null;
let ostTimer: ReturnType<typeof setInterval> | null = null;
let ostBiome: KartTrackBiome = "meadow";
let ostFinalLap = false;
let ostVictoryMode: "none" | "win" | "podium" = "none";
let ostStep = 0;
let ostNextTime = 0;

const VICTORY_WIN_LEAD = [72, 76, 79, 84, 0, 83, 84, 88, 86, 0, 84, 83, 79, 81, 83, 84] as const;
const VICTORY_WIN_BASS = [48, 55, 48, 55, 53, 60, 53, 60, 55, 62, 55, 62, 48, 55, 52, 48] as const;
const VICTORY_PODIUM_LEAD = [69, 0, 72, 76, 79, 0, 76, 74, 72, 0, 74, 76, 72, 0, 69, 0] as const;
const VICTORY_PODIUM_BASS = [45, 52, 45, 52, 41, 48, 41, 48, 43, 50, 43, 50, 45, 52, 48, 45] as const;

function getOstCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ostCtx || ostCtx.state === "closed") {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ostCtx = new Ctor();
    }
    if (ostCtx.state === "suspended") void ostCtx.resume().catch(() => {});
    return ostCtx;
  } catch {
    return null;
  }
}

function scheduleNote(
  ctx: AudioContext,
  wave: OscillatorType,
  freq: number,
  startAt: number,
  dur: number,
  amp: number,
  cutoff = 2400,
): void {
  const osc = ctx.createOscillator();
  const filt = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, startAt);
  filt.type = "lowpass";
  filt.frequency.setValueAtTime(cutoff, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(amp, startAt + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  osc.connect(filt);
  filt.connect(gain);
  gain.connect(getAudioBus(ctx, "music"));
  osc.start(startAt);
  osc.stop(startAt + dur + 0.02);
}

function scheduleKick(ctx: AudioContext, startAt: number): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(135, startAt);
  osc.frequency.exponentialRampToValueAtTime(42, startAt + 0.09);
  gain.gain.setValueAtTime(0.11, startAt);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.11);
  osc.connect(gain);
  gain.connect(getAudioBus(ctx, "music"));
  osc.start(startAt);
  osc.stop(startAt + 0.12);
}

function tickScheduler(): void {
  const ctx = ostCtx;
  if (!ctx || ctx.state !== "running") return;
  if (ostVictoryMode !== "none") {
    const stepSec = 60 / 126 / 2;
    const isWin = ostVictoryMode === "win";
    const leadSeq = isWin ? VICTORY_WIN_LEAD : VICTORY_PODIUM_LEAD;
    const bassSeq = isWin ? VICTORY_WIN_BASS : VICTORY_PODIUM_BASS;
    while (ostNextTime < ctx.currentTime + 0.16) {
      const idx = ostStep % 16;
      const leadMidi = leadSeq[idx]!;
      const bassMidi = bassSeq[idx]!;
      if (leadMidi > 0) {
        scheduleNote(ctx, isWin ? "triangle" : "sine", midiToHz(leadMidi), ostNextTime, stepSec * 0.92, 0.048, 3200);
        if (isWin && idx % 4 === 0) {
          scheduleNote(ctx, "sawtooth", midiToHz(leadMidi - 12), ostNextTime, stepSec * 0.85, 0.022, 1800);
        }
      }
      if (bassMidi > 0) {
        scheduleNote(ctx, "triangle", midiToHz(bassMidi), ostNextTime, stepSec * 0.82, 0.048, 920);
      }
      if (idx % 4 === 0) scheduleKick(ctx, ostNextTime);
      if (idx % 4 === 2) scheduleNote(ctx, "triangle", 1360, ostNextTime, 0.03, 0.018, 3000);
      ostNextTime += stepSec;
      ostStep += 1;
    }
    return;
  }
  const spec = BIOME_OST[ostBiome];
  const bpm = spec.bpm * (ostFinalLap ? 1.18 : 1.0);
  const stepSec = 60 / bpm / 2; // 8th-note arcade groove

  while (ostNextTime < ctx.currentTime + 0.16) {
    const idx = ostStep % 16;
    const leadMidi = spec.leadNotes[idx]!;
    const bassMidi = spec.bassNotes[idx]!;
    if (leadMidi > 0) {
      const pitchShift = ostFinalLap ? 1 : 0; // +1 semitone key lift on Final Lap!
      scheduleNote(ctx, spec.leadWave, midiToHz(leadMidi + pitchShift), ostNextTime, stepSec * 0.88, 0.042, 2600);
    }
    if (bassMidi > 0) {
      const pitchShift = ostFinalLap ? 1 : 0;
      scheduleNote(ctx, spec.bassWave, midiToHz(bassMidi + pitchShift), ostNextTime, stepSec * 0.78, 0.055, 950);
    }
    if (idx % 4 === 0) scheduleKick(ctx, ostNextTime);
    if (idx % 4 === 2) {
      // Crisp arcade off-beat snare/hat tick
      scheduleNote(ctx, "triangle", ostFinalLap ? 1480 : 1220, ostNextTime, 0.032, 0.022, 3200);
    }
    ostNextTime += stepSec;
    ostStep += 1;
  }
}

/** Starts the biome-adaptive Karting GP racing OST. */
export function startKartRaceMusic(biome: KartTrackBiome): void {
  const ctx = getOstCtx();
  if (!ctx) return;
  ostBiome = biome;
  ostFinalLap = false;
  ostVictoryMode = "none";
  ostStep = 0;
  ostNextTime = ctx.currentTime + 0.06;
  if (ostTimer) clearInterval(ostTimer);
  ostTimer = setInterval(tickScheduler, 50);
}

/** Starts the celebratory championship Winner Montage fanfare & podium groove! */
export function startKartVictoryMusic(playerWon: boolean): void {
  const ctx = getOstCtx();
  if (!ctx) return;
  ostFinalLap = false;
  ostVictoryMode = playerWon ? "win" : "podium";
  ostStep = 0;
  const now = ctx.currentTime;
  const fanfare = playerWon
    ? ([523.25, 659.25, 783.99, 1046.5] as const)
    : ([440.0, 523.25, 659.25, 783.99] as const);
  for (let i = 0; i < fanfare.length; i += 1) {
    scheduleNote(ctx, "triangle", fanfare[i]!, now + i * 0.09, 0.24, 0.065, 3400);
  }
  ostNextTime = now + 0.42;
  if (ostTimer) clearInterval(ostTimer);
  ostTimer = setInterval(tickScheduler, 50);
}

/** Triggers the Mario Kart-style Final Lap fanfare sting + 1.18x tempo speed-up! */
export function setKartMusicFinalLap(isFinal: boolean): void {
  if (ostFinalLap === isFinal) return;
  ostFinalLap = isFinal;
  if (isFinal && ostCtx && ostCtx.state === "running") {
    const now = ostCtx.currentTime;
    const sting = [587.33, 659.25, 783.99, 1046.5] as const;
    for (let i = 0; i < sting.length; i += 1) {
      scheduleNote(ostCtx, "sawtooth", sting[i]!, now + i * 0.07, 0.14, 0.065, 3400);
    }
  }
}

/** Stops the Karting GP racing or victory OST cleanly when exiting. */
export function stopKartRaceMusic(): void {
  if (ostTimer) {
    clearInterval(ostTimer);
    ostTimer = null;
  }
  ostFinalLap = false;
  ostVictoryMode = "none";
  if (ostCtx && ostCtx.state === "running") {
    void ostCtx.suspend().catch(() => {});
  }
}
