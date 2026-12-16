import { releaseMotoAudioContext } from "@/lib/world/audio/moto-audio-engine";
import { stopPandesalAudio } from "@/lib/world/audio/pandesal-audio";
import {
  applySpatialAmbienceAudio,
  computeSpatialAmbienceMix,
  stopSpatialAmbienceAudio,
  type SpatialAmbienceInput,
} from "@/lib/world/audio/spatial-ambience";
import {
  detectWorldSurface,
  playSurfaceFootstepAudio,
} from "@/lib/world/audio/surface-audio";
import {
  setSoundtrackDuck,
  setSoundtrackSkyPhase,
  startWorldSoundtrack,
  stopWorldSoundtrack,
} from "@/lib/world/audio/world-soundtrack";
import { releaseBasketballAudio } from "@/lib/world/sfx-basketball";
import { releaseDeskAudio } from "@/lib/world/sfx-desk";
import { releaseKartAudio } from "@/lib/world/sfx-kart";
import { releaseRacquetAudio } from "@/lib/world/sfx-racquet";
import type { WorldShopZoneId, WorldSoundscape } from "@/lib/world/types";

export {
  setSoundtrackDuck as setWorldSoundtrackDuck,
  setSoundtrackSkyPhase as setWorldSoundtrackSkyPhase,
};

let audioCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx || audioCtx.state === "closed") {
    audioCtx = new Ctor();
    noiseBuf = null;
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoise(ctx: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) {
    return noiseBuf;
  }
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.04 * white) / 1.04;
    data[i] = last * 3.1;
  }
  noiseBuf = buf;
  return buf;
}

function scheduleTone(
  ctx: AudioContext,
  type: OscillatorType,
  freqStart: number,
  freqEnd: number | null,
  startAt: number,
  dur: number,
  amp: number,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, startAt);
  if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(freqEnd, startAt + dur * 0.72);
  gain.gain.setValueAtTime(amp, startAt);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + dur + 0.015);
}

export function playWorldChime(pitch = 660): void {
  const ctx = getCtx();
  if (!ctx) return;
  scheduleTone(ctx, "triangle", pitch, pitch * 1.26, ctx.currentTime, 0.16, 0.055);
}

/** Brand-tailored shop doorway bell chime (including iconic 7-Eleven 2-tone door chime!). */
export function playShopDoorChime(
  entering = true,
  shopId?: "jabili" | "starsbak" | "seven-evelyn" | "gym",
): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = !entering
    ? [987.77, 783.99]
    : shopId === "seven-evelyn"
      ? [932.33, 698.46, 587.33]
      : shopId === "gym"
        ? [392.0, 523.25, 783.99]
        : shopId === "starsbak"
          ? [659.25, 880.0, 1046.5]
          : [783.99, 987.77, 1174.66];
  const spacing = shopId === "seven-evelyn" ? 0.11 : 0.065;
  notes.forEach((freq, idx) => {
    scheduleTone(ctx, shopId === "seven-evelyn" ? "sine" : "triangle", freq, null, now + idx * spacing, 0.28, 0.06);
  });
}

export function playJumpBoing(): void {
  const ctx = getCtx();
  if (!ctx) return;
  scheduleTone(ctx, "sine", 280, 580, ctx.currentTime, 0.11, 0.05);
}

/** Tactile Wii-Sports-style workout feedback SFX (perfect chime, good pop, punch thump, miss buzz). */
export function playGymCueSfx(
  kind: "perfect" | "good" | "miss" | "punch" | "step" | "fanfare",
): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (kind === "fanfare") {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      const t = now + idx * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.065, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
    return;
  }

  if (kind === "punch") {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.11);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
    return;
  }

  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  if (kind === "perfect") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(783.99, now);
    osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.12);
    g.gain.setValueAtTime(0.065, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  } else if (kind === "good") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.08);
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  } else if (kind === "step") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.045);
    g.gain.setValueAtTime(0.04, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
  } else {
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(130, now + 0.12);
    g.gain.setValueAtTime(0.04, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  }
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.22);
}

export function playCoinSplashSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Sparkling 2-note coin plink + soft water splash
  [987.77, 1318.5].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now + idx * 0.07);
    gain.gain.setValueAtTime(0.06, now + idx * 0.07);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.07);
    osc.stop(now + idx * 0.07 + 0.26);
  });

  const src = ctx.createBufferSource();
  src.buffer = getNoise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(1100, now + 0.06);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.05, now + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now + 0.06);
  src.stop(now + 0.36);
}

export function playCoffeeBrewSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(1400, now);
  filter.Q.setValueAtTime(1.1, now);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.075, now + 0.12);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.62);

  const ding = ctx.createOscillator();
  const dGain = ctx.createGain();
  ding.type = "sine";
  ding.frequency.setValueAtTime(1046.5, now + 0.52);
  dGain.gain.setValueAtTime(0.05, now + 0.52);
  dGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);
  ding.connect(dGain);
  dGain.connect(ctx.destination);
  ding.start(now + 0.52);
  ding.stop(now + 0.9);
}

export function setWorldSoundscape(mode: WorldSoundscape): void {
  if (mode === "off") {
    stopWorldSoundtrack();
    return;
  }
  const ctx = getCtx();
  if (!ctx) return;
  startWorldSoundtrack(mode, ctx, getNoise(ctx));
}

/** Crisp supermarket barcode scanner "BEEP!" for Seven Evelyn checkout. */
export function playBarcodeBeepSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  scheduleTone(ctx, "square", 2420, null, ctx.currentTime, 0.085, 0.04);
}

/** Classic warm metallic microwave "DING!" bell when Busog Meal is piping hot. */
export function playMicrowaveDingSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  scheduleTone(ctx, "sine", 1567.98, null, now, 0.65, 0.07);
  scheduleTone(ctx, "sine", 3135.96, null, now, 0.65, 0.03);
}

/** Cozy 2-tap crunchy munch SFX when eating Chickenjoy, Siopao, or Busog Meals. */
export function playMunchSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const delay of [0, 0.11]) {
    const src = ctx.createBufferSource();
    src.buffer = getNoise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(920, now + delay);
    filter.Q.setValueAtTime(1.4, now + delay);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.07, now + delay);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.075);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now + delay);
    src.stop(now + delay + 0.085);
  }
}

/** Mechanical Polaroid camera shutter click for the Jabili Bee Photo-Op Stage. */
export function playCameraShutterSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.setValueAtTime(1800, now);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.075);
}

/** Iconic Filipino motorcycle beep-beep or Sarao Jeepney musical horn SFX! */
export function playVehicleHornSfx(kind: "moto" | "jeep"): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (kind === "moto") {
    for (const delay of [0, 0.13]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(520, now + delay);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1040, now + delay);
      gain.gain.setValueAtTime(0.045, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.095);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.105);
    }
    return;
  }
  // Classic Sarao Jeepney 4-note airhorn fanfare ("Pot-pot!")
  const notes: ReadonlyArray<[number, number, number]> = [
    [392.0, 0.0, 0.11],
    [493.88, 0.11, 0.11],
    [587.33, 0.22, 0.16],
    [493.88, 0.39, 0.2],
  ];
  for (const [freq, delay, dur] of notes) {
    scheduleTone(ctx, "triangle", freq, null, now + delay, dur, 0.065);
  }
}

/** Crisp LTO / MMDA traffic enforcer trill whistle SFX when catching a Kamote rider! */
export function playEnforcerWhistleSfx(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(2820, now);
  lfo.type = "sine";
  lfo.frequency.setValueAtTime(34, now);
  lfoGain.gain.setValueAtTime(140, now);
  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.042, now + 0.03);
  gain.gain.setValueAtTime(0.042, now + 0.28);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  lfo.start(now);
  osc.stop(now + 0.44);
  lfo.stop(now + 0.44);
}

/** Releases AudioContext, soundtrack & motorcycle synth when leaving /world to reclaim RAM. */
export type WorldWinGameKind = "uno" | "ttt" | "boxing" | "basketball" | "gym";

/** Distinct celebratory Web Audio victory fanfare tailored to each /world mini-game. */
export function playGameWinFanfare(game: WorldWinGameKind): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (game === "uno") {
    // Festive 6-note rising major-9th arpeggio
    const notes: ReadonlyArray<[number, number, number]> = [
      [523.25, 0.0, 0.16],
      [659.25, 0.07, 0.16],
      [783.99, 0.14, 0.16],
      [987.77, 0.21, 0.18],
      [1174.66, 0.29, 0.2],
      [1046.5, 0.38, 0.45],
    ];
    for (const [f, d, dur] of notes) scheduleTone(ctx, "triangle", f, null, now + d, dur, 0.065);
    return;
  }

  if (game === "ttt") {
    // Crisp 3-in-a-row ding-ding-DING + bright finish chord
    const notes: ReadonlyArray<[number, number, number]> = [
      [659.25, 0.0, 0.14],
      [830.61, 0.09, 0.14],
      [987.77, 0.18, 0.16],
      [1318.51, 0.28, 0.42],
    ];
    for (const [f, d, dur] of notes) scheduleTone(ctx, "sine", f, null, now + d, dur, 0.062);
    scheduleTone(ctx, "triangle", 659.25, null, now + 0.28, 0.42, 0.04);
    return;
  }

  if (game === "boxing") {
    // Triple metallic arena ring bell + championship brass chord
    for (const delay of [0, 0.16, 0.32]) {
      scheduleTone(ctx, "sine", 1180, null, now + delay, 0.36, 0.075);
      scheduleTone(ctx, "triangle", 2365, null, now + delay, 0.22, 0.032);
    }
    for (const f of [392.0, 493.88, 587.33, 783.99]) {
      scheduleTone(ctx, "sawtooth", f, null, now + 0.46, 0.48, 0.024);
    }
    return;
  }

  if (game === "basketball") {
    // Rising stadium organ + arena chord
    const notes: ReadonlyArray<[number, number, number]> = [
      [392.0, 0.0, 0.12],
      [523.25, 0.09, 0.12],
      [659.25, 0.18, 0.14],
      [783.99, 0.27, 0.16],
      [1046.5, 0.38, 0.5],
    ];
    for (const [f, d, dur] of notes) scheduleTone(ctx, "triangle", f, null, now + d, dur, 0.068);
    scheduleTone(ctx, "sine", 523.25, null, now + 0.38, 0.5, 0.05);
    return;
  }

  // Gym PR fanfare
  const gymNotes: ReadonlyArray<[number, number, number]> = [
    [587.33, 0.0, 0.14],
    [739.99, 0.08, 0.14],
    [880.0, 0.16, 0.16],
    [1174.66, 0.26, 0.42],
  ];
  for (const [f, d, dur] of gymNotes) scheduleTone(ctx, "triangle", f, null, now + d, dur, 0.064);
}

/** Surface-aware procedural footsteps (silent until Web Audio is unlocked by user gesture). */
export function playWorldFootstep(
  wx: number,
  wy: number,
  activeShopId: WorldShopZoneId | null,
  sprinting: boolean,
  wetness: number,
  stepParity: number,
): void {
  if (!audioCtx || audioCtx.state !== "running") return;
  const surface = detectWorldSurface(wx, wy, activeShopId);
  playSurfaceFootstepAudio(audioCtx, getNoise(audioCtx), surface, sprinting, wetness, stepParity);
}

/** Updates spatial fountain, campfire, coastline surf & passing traffic Doppler audio (~10Hz). */
export function updateWorldSpatialAmbience(input: SpatialAmbienceInput): void {
  if (!audioCtx || audioCtx.state !== "running") return;
  const mix = computeSpatialAmbienceMix(input);
  applySpatialAmbienceAudio(audioCtx, getNoise(audioCtx), mix);
}

export function releaseWorldAudio(): void {
  stopWorldSoundtrack();
  stopSpatialAmbienceAudio();
  stopPandesalAudio();
  releaseMotoAudioContext();
  noiseBuf = null;
  if (audioCtx && audioCtx.state !== "closed") {
    void audioCtx.close().catch(() => {});
  }
  audioCtx = null;
  releaseBasketballAudio(); releaseRacquetAudio(); releaseDeskAudio(); releaseKartAudio();
}
