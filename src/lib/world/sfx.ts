import { releaseBasketballAudio } from "@/lib/world/sfx-basketball";
import type { WorldSoundscape } from "@/lib/world/types";

let audioCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
let activeSoundscape: { mode: WorldSoundscape; stop: () => void } | null = null;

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
  if (activeSoundscape?.mode === mode) return;
  activeSoundscape?.stop();
  activeSoundscape = null;
  if (mode === "off") return;

  const ctx = getCtx();
  if (!ctx) return;

  const src = ctx.createBufferSource();
  src.buffer = getNoise(ctx);
  src.loop = true;

  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  let intervalId = 0;

  if (mode === "rain") {
    filter.type = "lowpass";
    filter.frequency.value = 720;
    gain.gain.value = 0.042;
  } else if (mode === "campfire") {
    filter.type = "bandpass";
    filter.frequency.value = 340;
    filter.Q.value = 0.7;
    gain.gain.value = 0.055;
    // Soft crackle pops & occasional cricket chirp
    intervalId = window.setInterval(() => {
      if (ctx.state !== "running") return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(3800 + Math.random() * 400, now);
      g.gain.setValueAtTime(0.008, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    }, 1800);
  } else {
    // Cozy Lo-Fi ACNH-style gentle chord progression + warm room murmur
    filter.type = "lowpass";
    filter.frequency.value = 360;
    gain.gain.value = 0.022;
    const chords = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
    ];
    let idx = 0;
    const playChord = () => {
      if (ctx.state !== "running") return;
      const now = ctx.currentTime;
      const notes = chords[idx % chords.length]!;
      idx += 1;
      for (const freq of notes) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.014, now + 0.25);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.7);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 2.8);
      }
    };
    playChord();
    intervalId = window.setInterval(playChord, 3000);
  }

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();

  activeSoundscape = {
    mode,
    stop() {
      if (intervalId) window.clearInterval(intervalId);
      try {
        src.stop();
        src.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        // Ignore already-stopped nodes.
      }
    },
  };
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

/** Releases AudioContext & cached noise buffer when leaving /world to reclaim RAM & audio thread. */
export function releaseWorldAudio(): void {
  activeSoundscape?.stop();
  activeSoundscape = null;
  noiseBuf = null;
  if (audioCtx && audioCtx.state !== "closed") {
    void audioCtx.close().catch(() => {});
  }
  audioCtx = null;
  releaseBasketballAudio();
}
